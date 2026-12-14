-- Milestone 2: admin panel. A single boolean flag is enough for an MVP with
-- one or two admins — grant it by hand via SQL once the admin has an account:
--   UPDATE public.users SET is_admin = true WHERE email = '...';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;
