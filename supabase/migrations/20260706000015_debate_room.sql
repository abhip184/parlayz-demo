-- Live Debate Room spec-compliance fixes (MVP audit module 4, 2026-07-20):
--   - discussion_mode / current_phase / current_speaker so structured vs open
--     mode and phase progression have somewhere real to live.
--   - per-side speaking-time totals, persisted when the match ends.
--   - a connection_requests table for the Connect button.

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS discussion_mode text NOT NULL DEFAULT 'structured'
    CHECK (discussion_mode IN ('structured', 'open'));

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS current_phase text;

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS current_speaker uuid REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS user_agree_speaking_seconds integer NOT NULL DEFAULT 0
    CHECK (user_agree_speaking_seconds >= 0);

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS user_disagree_speaking_seconds integer NOT NULL DEFAULT 0
    CHECK (user_disagree_speaking_seconds >= 0);

-- ── connection_requests ────────────────────────────────────────────────────────
-- "Connect" button in the debate room control bar. One request per
-- sender/receiver/match triple — clicking it again just re-shows "Request Sent".

CREATE TABLE IF NOT EXISTS public.connection_requests (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id   uuid        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id uuid        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  match_id    uuid        REFERENCES public.matches(id) ON DELETE SET NULL,
  status      text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sender_id, receiver_id, match_id)
);

ALTER TABLE public.connection_requests ENABLE ROW LEVEL SECURITY;

-- Sender and receiver can both see a request they're party to.
CREATE POLICY "connection_requests_participant_read" ON public.connection_requests
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Only the sender can create a request, and only as themselves.
CREATE POLICY "connection_requests_sender_insert" ON public.connection_requests
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE INDEX IF NOT EXISTS idx_connection_requests_receiver ON public.connection_requests(receiver_id);

-- ── find_or_join_match: add discussion_mode to the return row ─────────────────
-- The Debate Room needs to know structured-vs-open without a second round
-- trip, so thread it through the same RPC MatchmakingPage already polls.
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
  discussion_mode     text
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
  v_discussion_mode text := 'structured';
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
        v_match.room_name, v_match.discussion_mode
      FROM public.users u
      WHERE u.id = CASE WHEN v_match.user_agree_id = p_user_id THEN v_match.user_disagree_id ELSE v_match.user_agree_id END;
    RETURN;
  END IF;

  v_opposite_stance := CASE WHEN p_stance = 'agree' THEN 'disagree'::public.stance ELSE 'agree'::public.stance END;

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
      SELECT true, v_match_id, v_opponent_row.user_id, u.username, u.avatar_url, v_room_name, v_discussion_mode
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

  RETURN QUERY SELECT false, NULL::uuid, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text;
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_or_join_match(uuid, uuid, public.stance, text) TO authenticated;
