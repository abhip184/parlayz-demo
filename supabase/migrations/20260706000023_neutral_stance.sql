-- Milestone 2 item 12: a "Neutral" stance that can be paired with Agree,
-- Disagree, or another Neutral — not just its exact opposite.

ALTER TYPE public.stance ADD VALUE IF NOT EXISTS 'neutral';

-- find_or_join_match: broaden the opponent search from "exact opposite
-- stance" to "any compatible stance", and return the opponent's real stance
-- (opponent_stance) since it's no longer always inferable by flipping the
-- caller's own stance. Slot assignment (user_agree_id/user_disagree_id) is
-- now purely "who was waiting first" / "who just joined" — it stopped being
-- a semantic agree/disagree label the moment three stances exist; each
-- side's real stance lives in their own matchmaking_queue row instead (same
-- precedent custom/invite-link matches already set for these slots).
-- CREATE OR REPLACE can't change a function's output columns, so drop first.

DROP FUNCTION IF EXISTS public.find_or_join_match(uuid, uuid, public.stance, text);

CREATE OR REPLACE FUNCTION public.find_or_join_match(
  p_user_id      uuid,
  p_statement_id uuid,
  p_stance       public.stance,
  p_language     text
) RETURNS TABLE (
  matched             boolean,
  match_id            uuid,
  opponent_id         uuid,
  opponent_username   text,
  opponent_avatar_url text,
  room_name           text,
  discussion_mode     text,
  opponent_stance     text
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_own_row             public.matchmaking_queue%ROWTYPE;
  v_opponent_row        public.matchmaking_queue%ROWTYPE;
  v_match               public.matches%ROWTYPE;
  v_compatible_stances  public.stance[];
  v_category_id         uuid;
  v_statement_text      text;
  v_match_id            uuid;
  v_room_name           text;
  v_agree_id            uuid;
  v_disagree_id         uuid;
  v_discussion_mode     text := 'structured';
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'user_id does not match authenticated session';
  END IF;

  SELECT category_id, text INTO v_category_id, v_statement_text
  FROM public.statements WHERE id = p_statement_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'unknown statement_id: %', p_statement_id;
  END IF;

  SELECT * INTO v_own_row
  FROM public.matchmaking_queue
  WHERE user_id = p_user_id AND statement_id = p_statement_id AND status <> 'cancelled';

  IF FOUND AND v_own_row.status = 'matched' THEN
    SELECT * INTO v_match FROM public.matches WHERE id = v_own_row.match_id;
    RETURN QUERY
      SELECT true, v_match.id,
        u.id, u.username, u.avatar_url,
        v_match.room_name, v_match.discussion_mode,
        q.stance::text
      FROM public.users u
      JOIN public.matchmaking_queue q ON q.user_id = u.id AND q.match_id = v_match.id
      WHERE u.id = CASE WHEN v_match.user_agree_id = p_user_id THEN v_match.user_disagree_id ELSE v_match.user_agree_id END;
    RETURN;
  END IF;

  IF p_stance = 'neutral' THEN
    v_compatible_stances := ARRAY['agree', 'disagree', 'neutral']::public.stance[];
  ELSE
    v_compatible_stances := ARRAY[
      CASE WHEN p_stance = 'agree' THEN 'disagree' ELSE 'agree' END,
      'neutral'
    ]::public.stance[];
  END IF;

  SELECT * INTO v_opponent_row
  FROM public.matchmaking_queue
  WHERE statement_id = p_statement_id
    AND stance       = ANY(v_compatible_stances)
    AND language      = p_language
    AND status        = 'waiting'
    AND user_id      <> p_user_id
    AND last_seen_at  > now() - interval '90 seconds'
  ORDER BY created_at ASC
  FOR UPDATE SKIP LOCKED
  LIMIT 1;

  IF FOUND THEN
    v_match_id  := gen_random_uuid();
    v_room_name := 'match-' || v_match_id::text;

    -- Arbitrary identity slots now (see comment above) — original waiter
    -- goes in slot A, the new joiner in slot B, regardless of either's
    -- actual stance.
    v_agree_id    := v_opponent_row.user_id;
    v_disagree_id := p_user_id;

    INSERT INTO public.matches
      (id, statement_id, statement_text, category_id, room_name, user_agree_id, user_disagree_id, status, started_at, discussion_mode)
    VALUES
      (v_match_id, p_statement_id, v_statement_text, v_category_id, v_room_name, v_agree_id, v_disagree_id, 'active', now(), v_discussion_mode);

    UPDATE public.matchmaking_queue
    SET status = 'matched', match_id = v_match_id, matched_at = now()
    WHERE id = v_opponent_row.id;

    INSERT INTO public.matchmaking_queue (user_id, statement_id, stance, language, status, match_id, matched_at, last_seen_at)
    VALUES (p_user_id, p_statement_id, p_stance, p_language, 'matched', v_match_id, now(), now())
    ON CONFLICT (user_id, statement_id) DO UPDATE
      SET status = 'matched', match_id = v_match_id, matched_at = now(), last_seen_at = now(),
          stance = EXCLUDED.stance, language = EXCLUDED.language;

    RETURN QUERY
      SELECT true, v_match_id, v_opponent_row.user_id, u.username, u.avatar_url, v_room_name, v_discussion_mode, v_opponent_row.stance::text
      FROM public.users u WHERE u.id = v_opponent_row.user_id;
    RETURN;
  END IF;

  INSERT INTO public.matchmaking_queue (user_id, statement_id, stance, language, status, last_seen_at)
  VALUES (p_user_id, p_statement_id, p_stance, p_language, 'waiting', now())
  ON CONFLICT (user_id, statement_id) DO UPDATE
    SET last_seen_at = now(),
        status   = CASE WHEN public.matchmaking_queue.status = 'cancelled' THEN 'waiting' ELSE public.matchmaking_queue.status END,
        stance   = EXCLUDED.stance,
        language = EXCLUDED.language
    WHERE public.matchmaking_queue.status <> 'matched';

  RETURN QUERY SELECT false, NULL::uuid, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text;
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_or_join_match(uuid, uuid, public.stance, text) TO authenticated;

-- get_user_matches: the "user_role" column used to be derived from which
-- slot (user_agree_id/user_disagree_id) a user occupied, which was a safe
-- stand-in for their real stance back when slots *were* agree/disagree. Now
-- that slots are arbitrary identity containers (see above), that would show
-- the wrong stance — including "Neutral" never showing at all — for any
-- match a neutral participant was in. Pull the user's own stance from their
-- matchmaking_queue row instead; renamed to user_stance since that's what it
-- actually is. NULL for custom/invite-link matches, which never had a
-- queue row or a real stance to begin with.

DROP FUNCTION IF EXISTS public.get_user_matches(uuid, int);
CREATE OR REPLACE FUNCTION public.get_user_matches(p_user_id uuid, p_limit int DEFAULT 20)
RETURNS TABLE(
  id                   uuid,
  statement_text       text,
  category_name        text,
  room_name            text,
  status               text,
  duration_seconds     integer,
  created_at           timestamptz,
  user_stance          text,
  opponent_username    text,
  opponent_avatar_url  text
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id,
    m.statement_text,
    c.name,
    m.room_name,
    m.status::text,
    m.duration_seconds,
    m.created_at,
    q.stance::text,
    CASE WHEN m.user_agree_id = p_user_id THEN u2.username ELSE u1.username END,
    CASE WHEN m.user_agree_id = p_user_id THEN u2.avatar_url ELSE u1.avatar_url END
  FROM public.matches m
  LEFT JOIN public.categories        c  ON c.id = m.category_id
  LEFT JOIN public.users             u1 ON u1.id = m.user_agree_id
  LEFT JOIN public.users             u2 ON u2.id = m.user_disagree_id
  LEFT JOIN public.matchmaking_queue q  ON q.user_id = p_user_id AND q.match_id = m.id
  WHERE m.user_agree_id = p_user_id OR m.user_disagree_id = p_user_id
  ORDER BY m.created_at DESC
  LIMIT p_limit;
END;
$$;
