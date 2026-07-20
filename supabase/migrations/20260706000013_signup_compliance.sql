-- Signup spec-compliance fixes (MVP audit, 2026-07-20):
--   1. Persist Terms & Conditions acceptance (previously validated client-side only, never saved).
--   2. Raise minimum age from 13 to 16 per written spec ("For MVP, use 16+").

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS terms_accepted boolean NOT NULL DEFAULT false;

ALTER TABLE public.users
  DROP CONSTRAINT IF EXISTS users_age_check;

ALTER TABLE public.users
  ADD CONSTRAINT users_age_check CHECK (age IS NULL OR age BETWEEN 16 AND 120);

-- Re-create the auto-profile trigger so it also copies terms_accepted from the
-- auth.users signup metadata (SignupPage sends it via supabase.auth.signUp options.data).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.users (id, email, username, avatar_url, terms_accepted)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      split_part(NEW.email, '@', 1)
    ),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
