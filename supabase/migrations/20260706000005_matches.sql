-- public.matches
-- One row per completed or in-progress debate session.
-- statement_text is denormalised so historical records survive statement edits.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'match_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.match_status AS ENUM (
      'waiting',    -- one participant joined, waiting for opponent
      'active',     -- both participants connected
      'completed',  -- debate finished normally
      'cancelled'   -- one side left before debate started
    );
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS public.matches (
  id                uuid                PRIMARY KEY DEFAULT gen_random_uuid(),
  statement_id      uuid                NOT NULL REFERENCES public.statements(id),
  statement_text    text                NOT NULL,
  category_id       uuid                NOT NULL REFERENCES public.categories(id),
  room_name         text                UNIQUE NOT NULL,
  user_agree_id     uuid                REFERENCES public.users(id) ON DELETE SET NULL,
  user_disagree_id  uuid                REFERENCES public.users(id) ON DELETE SET NULL,
  status            public.match_status NOT NULL DEFAULT 'waiting',
  winner_id         uuid                REFERENCES public.users(id) ON DELETE SET NULL,
  started_at        timestamptz,
  ended_at          timestamptz,
  duration_seconds  integer             CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  created_at        timestamptz         NOT NULL DEFAULT now()
);
