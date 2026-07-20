import { createServerSupabaseClient } from '../server.js';
import { getSupabaseAdmin } from '../admin.js';
import { TABLES, COL } from '../schema.js';

export async function submitRating({ matchId, raterId, ratedId, skill, respectfulness }) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.RATINGS)
    .insert({
      [COL.RATINGS.MATCH_ID]:       matchId,
      [COL.RATINGS.RATER_ID]:       raterId,
      [COL.RATINGS.RATED_ID]:       ratedId,
      [COL.RATINGS.SKILL]:          skill,
      [COL.RATINGS.RESPECTFULNESS]: respectfulness,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getRatingsForUser(userId) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.RATINGS)
    .select('*')
    .eq(COL.RATINGS.RATED_ID, userId)
    .order(COL.RATINGS.CREATED_AT, { ascending: false });
  if (error) throw error;
  return data;
}

export async function getAverageRating(userId) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.RATINGS)
    .select(`${COL.RATINGS.SKILL}, ${COL.RATINGS.RESPECTFULNESS}`)
    .eq(COL.RATINGS.RATED_ID, userId);
  if (error) throw error;
  if (!data || data.length === 0) return { skill: 0, respectfulness: 0, count: 0 };

  const count = data.length;
  const avg = (key) => data.reduce((sum, r) => sum + r[key], 0) / count;
  return {
    skill:          parseFloat(avg(COL.RATINGS.SKILL).toFixed(2)),
    respectfulness: parseFloat(avg(COL.RATINGS.RESPECTFULNESS).toFixed(2)),
    count,
  };
}

// Check if a rater already submitted for this match.
export async function hasRated(matchId, raterId) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.RATINGS)
    .select(COL.RATINGS.ID)
    .eq(COL.RATINGS.MATCH_ID, matchId)
    .eq(COL.RATINGS.RATER_ID, raterId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}
