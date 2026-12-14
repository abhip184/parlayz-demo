-- Milestone 2 item 5: remove Elo/Win tracking. Both were already dead code —
-- increment_debate_stats() was defined but never called from the app, so
-- winner_id/debates_won/elo_rating have been permanently null/default on
-- every row since launch (and the match-history "Draw" badge this fed has
-- been showing on every completed conversation as a result).
--
-- "Conversations participated" replaces debates_total as a live COUNT query
-- (see getConversationCount) instead of a stored counter — the stored
-- version above is exactly the kind of bug a computed value avoids.

DROP FUNCTION IF EXISTS public.increment_debate_stats(uuid, boolean);

-- Recreate without the winner_id-derived user_won column.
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
  user_role            text,
  opponent_username    text,
  opponent_avatar_url  text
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
    CASE WHEN m.user_agree_id = p_user_id THEN u2.avatar_url ELSE u1.avatar_url END
  FROM public.matches m
  LEFT JOIN public.categories c  ON c.id = m.category_id
  LEFT JOIN public.users      u1 ON u1.id = m.user_agree_id
  LEFT JOIN public.users      u2 ON u2.id = m.user_disagree_id
  WHERE m.user_agree_id = p_user_id OR m.user_disagree_id = p_user_id
  ORDER BY m.created_at DESC
  LIMIT p_limit;
END;
$$;

ALTER TABLE public.matches DROP COLUMN IF EXISTS winner_id;
ALTER TABLE public.users   DROP COLUMN IF EXISTS elo_rating;
ALTER TABLE public.users   DROP COLUMN IF EXISTS debates_won;
ALTER TABLE public.users   DROP COLUMN IF EXISTS debates_total;
