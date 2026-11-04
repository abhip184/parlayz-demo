-- Custom / invite-link conversations (Milestone 1 follow-up, 2026-10-12):
--   A user can write their own title instead of picking a pre-set statement,
--   get a shareable link, and have a specific friend join directly instead
--   of going through the stance-matching queue. These matches have no
--   agree/disagree stance — user_agree_id/user_disagree_id are reused
--   structurally as "host"/"guest" slots, but the UI never shows a stance
--   for them.

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS is_custom boolean NOT NULL DEFAULT false;
