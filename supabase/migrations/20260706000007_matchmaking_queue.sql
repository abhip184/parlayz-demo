-- public.matchmaking_queue
-- Holds users waiting to be paired for a debate.
-- The server queries this table to match two users on the same statement
-- with opposite stances (one 'agree', one 'disagree').
-- UNIQUE (user_id, statement_id) prevents a user from queuing twice for
-- the same statement simultaneously.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'queue_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.queue_status AS ENUM (
      'waiting',   -- user is waiting for an opponent
      'matched',   -- opponent found; match_id is set
      'cancelled'  -- user left the queue
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'stance' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.stance AS ENUM ('agree', 'disagree');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS public.matchmaking_queue (
  id            uuid                 PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid                 NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  statement_id  uuid                 NOT NULL REFERENCES public.statements(id) ON DELETE CASCADE,
  stance        public.stance        NOT NULL,
  status        public.queue_status  NOT NULL DEFAULT 'waiting',
  match_id      uuid                 REFERENCES public.matches(id) ON DELETE SET NULL,
  created_at    timestamptz          NOT NULL DEFAULT now(),
  matched_at    timestamptz,
  UNIQUE (user_id, statement_id)
);
