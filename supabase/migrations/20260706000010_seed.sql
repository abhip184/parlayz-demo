-- Seed: categories and statements
-- Safe to re-run (ON CONFLICT DO NOTHING).
-- All IDs are deterministic UUIDs so foreign keys in future seeds are stable.

-- ── Categories ────────────────────────────────────────────────────────────────
INSERT INTO public.categories (id, slug, name, icon, sort_order) VALUES
  ('11111111-0000-0000-0000-000000000001', 'politics',    'Politics',    '🏛️', 1),
  ('11111111-0000-0000-0000-000000000002', 'economics',   'Economics',   '📈', 2),
  ('11111111-0000-0000-0000-000000000003', 'technology',  'Technology',  '⚙️', 3),
  ('11111111-0000-0000-0000-000000000004', 'philosophy',  'Philosophy',  '🧠', 4),
  ('11111111-0000-0000-0000-000000000005', 'sports',      'Sports',      '⚽', 5),
  ('11111111-0000-0000-0000-000000000006', 'theology',    'Theology',    '✝️', 6)
ON CONFLICT (slug) DO NOTHING;

-- ── Statements ────────────────────────────────────────────────────────────────

-- Politics
INSERT INTO public.statements (category_id, text) VALUES
  ('11111111-0000-0000-0000-000000000001', 'Universal Basic Income is necessary for economic stability'),
  ('11111111-0000-0000-0000-000000000001', 'Electoral college should be abolished in favor of popular vote'),
  ('11111111-0000-0000-0000-000000000001', 'Political parties do more harm than good to democracy'),
  ('11111111-0000-0000-0000-000000000001', 'Lobbying is a form of legalized corruption'),
  ('11111111-0000-0000-0000-000000000001', 'Term limits should be mandatory for all elected officials')
ON CONFLICT (category_id, text) DO NOTHING;

-- Economics
INSERT INTO public.statements (category_id, text) VALUES
  ('11111111-0000-0000-0000-000000000002', 'Carbon taxes are more effective than cap-and-trade systems'),
  ('11111111-0000-0000-0000-000000000002', 'Free trade agreements benefit developing nations more than tariffs'),
  ('11111111-0000-0000-0000-000000000002', 'Central banks should adopt cryptocurrency as reserve assets'),
  ('11111111-0000-0000-0000-000000000002', 'Universal healthcare is economically more efficient'),
  ('11111111-0000-0000-0000-000000000002', 'Automation requires universal basic income as a policy response')
ON CONFLICT (category_id, text) DO NOTHING;

-- Technology
INSERT INTO public.statements (category_id, text) VALUES
  ('11111111-0000-0000-0000-000000000003', 'AI will replace most white-collar jobs within 20 years'),
  ('11111111-0000-0000-0000-000000000003', 'Social media does more harm than good to society'),
  ('11111111-0000-0000-0000-000000000003', 'Big Tech companies should be broken up by regulators'),
  ('11111111-0000-0000-0000-000000000003', 'Nuclear energy is essential for achieving net-zero by 2050'),
  ('11111111-0000-0000-0000-000000000003', 'EVs will not solve emissions without massive grid reform')
ON CONFLICT (category_id, text) DO NOTHING;

-- Philosophy
INSERT INTO public.statements (category_id, text) VALUES
  ('11111111-0000-0000-0000-000000000004', 'Free will is an illusion in a deterministic universe'),
  ('11111111-0000-0000-0000-000000000004', 'Moral relativism undermines the basis of human rights'),
  ('11111111-0000-0000-0000-000000000004', 'Consciousness cannot be explained by materialism alone'),
  ('11111111-0000-0000-0000-000000000004', 'Utilitarianism is the most coherent ethical framework'),
  ('11111111-0000-0000-0000-000000000004', 'Personal identity persists beyond physical continuity')
ON CONFLICT (category_id, text) DO NOTHING;

-- Sports
INSERT INTO public.statements (category_id, text) VALUES
  ('11111111-0000-0000-0000-000000000005', 'Performance-enhancing drugs should be allowed in sports'),
  ('11111111-0000-0000-0000-000000000005', 'Sports betting harms the integrity of athletic competition'),
  ('11111111-0000-0000-0000-000000000005', 'Athletes have a moral obligation to use their platform politically'),
  ('11111111-0000-0000-0000-000000000005', 'Video gaming deserves recognition as an Olympic sport'),
  ('11111111-0000-0000-0000-000000000005', 'Salary caps are essential for competitive balance in leagues')
ON CONFLICT (category_id, text) DO NOTHING;

-- Theology
INSERT INTO public.statements (category_id, text) VALUES
  ('11111111-0000-0000-0000-000000000006', 'Science and religion are fundamentally incompatible'),
  ('11111111-0000-0000-0000-000000000006', 'Secular states produce better outcomes for religious minorities'),
  ('11111111-0000-0000-0000-000000000006', 'Religious institutions should be subject to the same taxes as corporations'),
  ('11111111-0000-0000-0000-000000000006', 'Belief in god is a rational position without empirical evidence'),
  ('11111111-0000-0000-0000-000000000006', 'Religious upbringing limits children''s intellectual development')
ON CONFLICT (category_id, text) DO NOTHING;
