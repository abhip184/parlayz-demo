-- Row Level Security (RLS)
-- Every table has RLS enabled. Service-role requests bypass RLS entirely.
-- Authenticated users can only read/write rows they are permitted to access.
-- Anon users get read access to public content (categories, statements).

-- ── Enable RLS ────────────────────────────────────────────────────────────────
ALTER TABLE public.users              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statements         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matchmaking_queue  ENABLE ROW LEVEL SECURITY;

-- ── users ─────────────────────────────────────────────────────────────────────
-- Anyone can read public profile fields (username, elo, win stats, avatar).
CREATE POLICY "users_public_read" ON public.users
  FOR SELECT USING (true);

-- Users can only update their own row.
CREATE POLICY "users_own_update" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Inserts are handled exclusively by the handle_new_user() trigger (SECURITY DEFINER).
-- Direct inserts from clients are blocked.
CREATE POLICY "users_no_direct_insert" ON public.users
  FOR INSERT WITH CHECK (false);

-- ── categories ────────────────────────────────────────────────────────────────
-- Public read-only reference data.
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = true);

-- ── statements ────────────────────────────────────────────────────────────────
CREATE POLICY "statements_public_read" ON public.statements
  FOR SELECT USING (is_active = true);

-- ── matches ───────────────────────────────────────────────────────────────────
-- A user may read any match they participated in.
CREATE POLICY "matches_participant_read" ON public.matches
  FOR SELECT USING (
    auth.uid() = user_agree_id OR
    auth.uid() = user_disagree_id
  );

-- Server-side operations (create/update match) use the service role which bypasses RLS.

-- ── ratings ───────────────────────────────────────────────────────────────────
-- Users can read ratings where they were the subject.
CREATE POLICY "ratings_rated_read" ON public.ratings
  FOR SELECT USING (auth.uid() = rated_id);

-- Users can submit a rating only for a match they participated in.
CREATE POLICY "ratings_participant_insert" ON public.ratings
  FOR INSERT WITH CHECK (
    auth.uid() = rater_id AND
    EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = match_id
        AND (m.user_agree_id = auth.uid() OR m.user_disagree_id = auth.uid())
    )
  );

-- ── matchmaking_queue ─────────────────────────────────────────────────────────
CREATE POLICY "queue_own_read" ON public.matchmaking_queue
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "queue_own_insert" ON public.matchmaking_queue
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "queue_own_update" ON public.matchmaking_queue
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "queue_own_delete" ON public.matchmaking_queue
  FOR DELETE USING (auth.uid() = user_id);
