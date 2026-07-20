-- public.users
-- One row per authenticated user. Created automatically via trigger when a
-- row is inserted into auth.users (handles both email/password and OAuth sign-ups).
--
-- id mirrors auth.users.id so JOIN auth.users ON users.id = auth.users.id works.

CREATE TABLE IF NOT EXISTS public.users (
  id              uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username        text        UNIQUE NOT NULL,
  email           text        UNIQUE NOT NULL,
  language        text        NOT NULL DEFAULT 'English',
  age             smallint    CHECK (age IS NULL OR age BETWEEN 13 AND 120),
  elo_rating      integer     NOT NULL DEFAULT 1000 CHECK (elo_rating >= 0),
  debates_won     integer     NOT NULL DEFAULT 0 CHECK (debates_won >= 0),
  debates_total   integer     NOT NULL DEFAULT 0 CHECK (debates_total >= 0),
  avatar_url      text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- ── updated_at trigger ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── auto-create profile on auth.users insert ──────────────────────────────────
-- Runs with SECURITY DEFINER so it can write to public.users even when RLS is on.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.users (id, email, username, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      split_part(NEW.email, '@', 1)
    ),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
