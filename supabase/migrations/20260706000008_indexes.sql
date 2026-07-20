-- Indexes
-- All non-primary-key indexes live here for a single place to audit query performance.
-- Partial indexes (WHERE …) keep the index small by covering only the rows that
-- matter for that query pattern.

-- ── users ─────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_email    ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users (username);

-- ── statements ────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_statements_category_id
  ON public.statements (category_id);

-- Only active statements appear in the lobby; partial index keeps it tight.
CREATE INDEX IF NOT EXISTS idx_statements_active
  ON public.statements (category_id)
  WHERE is_active = true;

-- ── matches ───────────────────────────────────────────────────────────────────
-- room_name is the join key between LiveKit and the DB.
CREATE UNIQUE INDEX IF NOT EXISTS idx_matches_room_name
  ON public.matches (room_name);

CREATE INDEX IF NOT EXISTS idx_matches_user_agree_id
  ON public.matches (user_agree_id);

CREATE INDEX IF NOT EXISTS idx_matches_user_disagree_id
  ON public.matches (user_disagree_id);

CREATE INDEX IF NOT EXISTS idx_matches_statement_id
  ON public.matches (statement_id);

-- Lightweight partial index used by active-session lookups.
CREATE INDEX IF NOT EXISTS idx_matches_status_active
  ON public.matches (status)
  WHERE status IN ('waiting', 'active');

-- ── ratings ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_ratings_match_id ON public.ratings (match_id);
CREATE INDEX IF NOT EXISTS idx_ratings_rater_id ON public.ratings (rater_id);
CREATE INDEX IF NOT EXISTS idx_ratings_rated_id ON public.ratings (rated_id);

-- ── matchmaking_queue ─────────────────────────────────────────────────────────
-- The matchmaking query filters on (statement_id, stance) for 'waiting' rows.
CREATE INDEX IF NOT EXISTS idx_queue_match_lookup
  ON public.matchmaking_queue (statement_id, stance)
  WHERE status = 'waiting';

CREATE INDEX IF NOT EXISTS idx_queue_user_id
  ON public.matchmaking_queue (user_id);
