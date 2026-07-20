-- ── Atomic counters & helpers ─────────────────────────────────────────────────

-- Used by matchmaking: atomically increment agree_count or disagree_count.
CREATE OR REPLACE FUNCTION public.increment_stance(p_statement_id uuid, p_stance text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF p_stance = 'agree' THEN
    UPDATE public.statements SET agree_count = agree_count + 1 WHERE id = p_statement_id;
  ELSIF p_stance = 'disagree' THEN
    UPDATE public.statements SET disagree_count = disagree_count + 1 WHERE id = p_statement_id;
  END IF;
END;
$$;

-- Called at match end to update win/loss counters without read-modify-write race.
CREATE OR REPLACE FUNCTION public.increment_debate_stats(p_user_id uuid, p_won boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.users
  SET
    debates_total = debates_total + 1,
    debates_won   = debates_won + (CASE WHEN p_won THEN 1 ELSE 0 END)
  WHERE id = p_user_id;
END;
$$;

-- ── Profile history query ─────────────────────────────────────────────────────

-- Returns a user's debate history with opponent info and result.
-- SECURITY DEFINER so it can join users table across RLS boundaries.
CREATE OR REPLACE FUNCTION public.get_user_matches(p_user_id uuid, p_limit int DEFAULT 20)
RETURNS TABLE(
  id               uuid,
  statement_text   text,
  category_name    text,
  room_name        text,
  status           text,
  duration_seconds integer,
  created_at       timestamptz,
  user_role        text,
  opponent_username text,
  opponent_avatar_url text,
  user_won         boolean
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id,
    m.statement_text,
    c.name,
    m.room_name,
    m.status::text,
    m.duration_seconds,
    m.created_at,
    CASE WHEN m.user_agree_id = p_user_id THEN 'agree' ELSE 'disagree' END,
    CASE WHEN m.user_agree_id = p_user_id THEN u2.username ELSE u1.username END,
    CASE WHEN m.user_agree_id = p_user_id THEN u2.avatar_url ELSE u1.avatar_url END,
    CASE
      WHEN m.winner_id = p_user_id THEN true
      WHEN m.winner_id IS NOT NULL  THEN false
      ELSE NULL
    END
  FROM public.matches m
  LEFT JOIN public.categories c  ON c.id = m.category_id
  LEFT JOIN public.users      u1 ON u1.id = m.user_agree_id
  LEFT JOIN public.users      u2 ON u2.id = m.user_disagree_id
  WHERE m.user_agree_id = p_user_id OR m.user_disagree_id = p_user_id
  ORDER BY m.created_at DESC
  LIMIT p_limit;
END;
$$;
