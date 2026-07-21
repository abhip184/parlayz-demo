-- Postgres RLS also filters the row returned by `INSERT ... RETURNING`
-- through the table's SELECT policies. ratings only had a SELECT policy for
-- the *rated* participant (ratings_rated_read), so a rater's own submitted
-- rating always failed to come back — surfacing as "new row violates
-- row-level security policy" on every real rating submission, even though
-- the INSERT itself was permitted by ratings_participant_insert.
CREATE POLICY "ratings_rater_read" ON public.ratings
  FOR SELECT USING (auth.uid() = rater_id);
