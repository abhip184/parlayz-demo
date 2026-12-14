-- get_user_matches: add points_earned (NULL = opponent hasn't rated this
-- match yet; 0..20 = points received, mirrors getRatingPoints' +10 per
-- thumbs-up category in lib/db/queries/ratings.js — keep the 10 in sync).
DROP FUNCTION IF EXISTS public.get_user_matches(uuid, int);
CREATE OR REPLACE FUNCTION public.get_user_matches(p_user_id uuid, p_limit int DEFAULT 20)
RETURNS TABLE(
  id                   uuid,
  statement_text       text,
  category_name        text,
  room_name            text,
  status               text,
  duration_seconds     integer,
  created_at           timestamptz,
  user_stance          text,
  opponent_username    text,
  opponent_avatar_url  text,
  points_earned        integer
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
    q.stance::text,
    CASE WHEN m.user_agree_id = p_user_id THEN u2.username ELSE u1.username END,
    CASE WHEN m.user_agree_id = p_user_id THEN u2.avatar_url ELSE u1.avatar_url END,
    r.points_earned
  FROM public.matches m
  LEFT JOIN public.categories        c  ON c.id = m.category_id
  LEFT JOIN public.users             u1 ON u1.id = m.user_agree_id
  LEFT JOIN public.users             u2 ON u2.id = m.user_disagree_id
  LEFT JOIN public.matchmaking_queue q  ON q.user_id = p_user_id AND q.match_id = m.id
  LEFT JOIN LATERAL (
    SELECT (CASE WHEN rt.insightfulness THEN 10 ELSE 0 END +
            CASE WHEN rt.respectfulness THEN 10 ELSE 0 END) AS points_earned
    FROM public.ratings rt
    WHERE rt.match_id = m.id AND rt.rated_id = p_user_id
  ) r ON true
  WHERE m.user_agree_id = p_user_id OR m.user_disagree_id = p_user_id
  ORDER BY m.created_at DESC
  LIMIT p_limit;
END;
$$;
