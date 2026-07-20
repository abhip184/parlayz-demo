-- public.ratings
-- Post-match peer ratings. Each participant rates the other once per match.
-- UNIQUE (match_id, rater_id) prevents duplicate submissions.

CREATE TABLE IF NOT EXISTS public.ratings (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id         uuid        NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  rater_id         uuid        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rated_id         uuid        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill            smallint    NOT NULL CHECK (skill BETWEEN 1 AND 5),
  respectfulness   smallint    NOT NULL CHECK (respectfulness BETWEEN 1 AND 5),
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (match_id, rater_id)
);
