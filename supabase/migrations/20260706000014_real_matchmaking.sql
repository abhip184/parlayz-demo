-- Real matchmaking (MVP audit module 3, 2026-07-20).
--
-- Previously the queue/match tables existed but nothing ever called them —
-- two browsers just happened to join the same LiveKit room (keyed on
-- statement text alone, no stance/language check, no capacity limit).
--
-- This migration adds the missing piece: a single atomic RPC that either
-- claims a compatible waiting opponent (same statement, opposite stance,
-- same language, seen recently) or registers the caller as waiting.
-- SECURITY DEFINER + FOR UPDATE SKIP LOCKED means two concurrent callers can
-- never both claim the same opponent.

ALTER TABLE public.matchmaking_queue
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'English';

-- Heartbeat column: bumped on every poll so a stale/abandoned tab (crashed,
-- closed without cleanup firing) stops being matchable after ~90s instead of
-- remaining "available" forever.
ALTER TABLE public.matchmaking_queue
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now();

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
  room_name           text
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_own_row         public.matchmaking_queue%ROWTYPE;
  v_opponent_row    public.matchmaking_queue%ROWTYPE;
  v_match           public.matches%ROWTYPE;
  v_opposite_stance public.stance;
  v_category_id     uuid;
  v_statement_text  text;
  v_match_id        uuid;
  v_room_name       text;
  v_agree_id        uuid;
  v_disagree_id     uuid;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'user_id does not match authenticated session';
  END IF;

  SELECT category_id, text INTO v_category_id, v_statement_text
  FROM public.statements WHERE id = p_statement_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'unknown statement_id: %', p_statement_id;
  END IF;

  -- Idempotency: if the caller already has a live row for this statement,
  -- resolve from it instead of matching again (makes repeated polling safe).
  SELECT * INTO v_own_row
  FROM public.matchmaking_queue
  WHERE user_id = p_user_id AND statement_id = p_statement_id AND status <> 'cancelled';

  IF FOUND AND v_own_row.status = 'matched' THEN
    SELECT * INTO v_match FROM public.matches WHERE id = v_own_row.match_id;
    RETURN QUERY
      SELECT true, v_match.id,
        u.id, u.username, u.avatar_url,
        v_match.room_name
      FROM public.users u
      WHERE u.id = CASE WHEN v_match.user_agree_id = p_user_id THEN v_match.user_disagree_id ELSE v_match.user_agree_id END;
    RETURN;
  END IF;

  v_opposite_stance := CASE WHEN p_stance = 'agree' THEN 'disagree'::public.stance ELSE 'agree'::public.stance END;

  -- Try to atomically claim a compatible waiting opponent. SKIP LOCKED means
  -- a concurrent caller racing for the same row simply moves on / finds none,
  -- instead of double-booking the same opponent.
  SELECT * INTO v_opponent_row
  FROM public.matchmaking_queue
  WHERE statement_id = p_statement_id
    AND stance       = v_opposite_stance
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

    IF p_stance = 'agree' THEN
      v_agree_id := p_user_id; v_disagree_id := v_opponent_row.user_id;
    ELSE
      v_agree_id := v_opponent_row.user_id; v_disagree_id := p_user_id;
    END IF;

    INSERT INTO public.matches
      (id, statement_id, statement_text, category_id, room_name, user_agree_id, user_disagree_id, status, started_at)
    VALUES
      (v_match_id, p_statement_id, v_statement_text, v_category_id, v_room_name, v_agree_id, v_disagree_id, 'active', now());

    UPDATE public.matchmaking_queue
    SET status = 'matched', match_id = v_match_id, matched_at = now()
    WHERE id = v_opponent_row.id;

    INSERT INTO public.matchmaking_queue (user_id, statement_id, stance, language, status, match_id, matched_at, last_seen_at)
    VALUES (p_user_id, p_statement_id, p_stance, p_language, 'matched', v_match_id, now(), now())
    ON CONFLICT (user_id, statement_id) DO UPDATE
      SET status = 'matched', match_id = v_match_id, matched_at = now(), last_seen_at = now(),
          stance = EXCLUDED.stance, language = EXCLUDED.language;

    RETURN QUERY
      SELECT true, v_match_id, v_opponent_row.user_id, u.username, u.avatar_url, v_room_name
      FROM public.users u WHERE u.id = v_opponent_row.user_id;
    RETURN;
  END IF;

  -- No opponent yet — register (or refresh) the caller as waiting.
  INSERT INTO public.matchmaking_queue (user_id, statement_id, stance, language, status, last_seen_at)
  VALUES (p_user_id, p_statement_id, p_stance, p_language, 'waiting', now())
  ON CONFLICT (user_id, statement_id) DO UPDATE
    SET last_seen_at = now(),
        status   = CASE WHEN public.matchmaking_queue.status = 'cancelled' THEN 'waiting' ELSE public.matchmaking_queue.status END,
        stance   = EXCLUDED.stance,
        language = EXCLUDED.language
    WHERE public.matchmaking_queue.status <> 'matched';

  RETURN QUERY SELECT false, NULL::uuid, NULL::uuid, NULL::text, NULL::text, NULL::text;
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_or_join_match(uuid, uuid, public.stance, text) TO authenticated;
