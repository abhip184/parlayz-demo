import { createServerSupabaseClient } from '../server.js';
import { getSupabaseAdmin } from '../admin.js';
import { TABLES, COL } from '../schema.js';

const POINTS_PER_THUMBS_UP = 10;

export async function submitRating({ matchId, raterId, ratedId, insightfulness, respectfulness }) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.RATINGS)
    .insert({
      [COL.RATINGS.MATCH_ID]:       matchId,
      [COL.RATINGS.RATER_ID]:       raterId,
      [COL.RATINGS.RATED_ID]:       ratedId,
      [COL.RATINGS.INSIGHTFULNESS]: insightfulness,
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

// Only a thumbs-up earns points, +10 per category (up to +20/conversation).
// Computed fresh from the ratings a user has received rather than stored as
// a running total, same pattern as the averages this replaced.
export async function getRatingPoints(userId) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.RATINGS)
    .select(`${COL.RATINGS.INSIGHTFULNESS}, ${COL.RATINGS.RESPECTFULNESS}`)
    .eq(COL.RATINGS.RATED_ID, userId);
  if (error) throw error;
  if (!data || data.length === 0) {
    return { insightfulnessPoints: 0, respectfulnessPoints: 0, totalPoints: 0, count: 0 };
  }

  const insightfulnessPoints = data.filter(r => r[COL.RATINGS.INSIGHTFULNESS]).length * POINTS_PER_THUMBS_UP;
  const respectfulnessPoints = data.filter(r => r[COL.RATINGS.RESPECTFULNESS]).length * POINTS_PER_THUMBS_UP;
  return {
    insightfulnessPoints,
    respectfulnessPoints,
    totalPoints: insightfulnessPoints + respectfulnessPoints,
    count: data.length,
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
