-- Defense in depth: block self-ratings at the database level even if the
-- API's opponent-derivation check is ever bypassed or has a bug.
ALTER TABLE public.ratings
  ADD CONSTRAINT ratings_no_self_rating CHECK (rater_id <> rated_id);
