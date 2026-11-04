-- Lets an invite-link (is_custom) conversation be joined by someone with no
-- Parleyz account at all — host still needs to be logged in to create the
-- link, but whoever opens it just gives a name. guest_name replaces
-- user_disagree_id for these joins (left null); guest_token is a one-time
-- secret handed back to that guest so later requests (ending the call) can
-- be authorized without a Supabase session.
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS guest_name  text,
  ADD COLUMN IF NOT EXISTS guest_token text;
