-- public.statements
-- Debate propositions belonging to a category.
-- agree_count / disagree_count track total stance picks (denormalised counter
-- for fast reads — not a source of truth for match outcomes).

CREATE TABLE IF NOT EXISTS public.statements (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id     uuid        NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  text            text        NOT NULL,
  agree_count     integer     NOT NULL DEFAULT 0 CHECK (agree_count >= 0),
  disagree_count  integer     NOT NULL DEFAULT 0 CHECK (disagree_count >= 0),
  is_active       boolean     NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, text)
);

CREATE TRIGGER trg_statements_updated_at
  BEFORE UPDATE ON public.statements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
