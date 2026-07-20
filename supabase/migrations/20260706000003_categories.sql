-- public.categories
-- Debate topic categories (Politics, Economics, …).
-- Seeded in migration 20260706000010_seed.sql.

CREATE TABLE IF NOT EXISTS public.categories (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text        UNIQUE NOT NULL,   -- URL-safe, e.g. "politics"
  name        text        NOT NULL,          -- Display name, e.g. "Politics"
  icon        text,                          -- Emoji or icon identifier
  sort_order  smallint    NOT NULL DEFAULT 0,
  is_active   boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);
