-- Milestone 2: replace the 1-5 star Skill/Respectfulness rating with a
-- thumbs up/down "Insightfulness" + "Respectfulness" system. Only a
-- thumbs-up earns points for the rated participant: +10 per category,
-- up to +20 per conversation. Points are computed on read from these
-- booleans (see getRatingPoints) rather than stored as a running total.

ALTER TABLE public.ratings DROP CONSTRAINT IF EXISTS ratings_skill_check;
ALTER TABLE public.ratings DROP CONSTRAINT IF EXISTS ratings_respectfulness_check;

ALTER TABLE public.ratings RENAME COLUMN skill TO insightfulness;

-- One-time conversion of existing 1-5 data: treat a 4-5 star rating as the
-- closest prior signal to a thumbs-up.
ALTER TABLE public.ratings
  ALTER COLUMN insightfulness  TYPE boolean USING (insightfulness >= 4),
  ALTER COLUMN respectfulness  TYPE boolean USING (respectfulness >= 4);
