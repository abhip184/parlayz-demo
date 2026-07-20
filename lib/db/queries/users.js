import { createServerSupabaseClient } from '../server.js';
import { getSupabaseAdmin } from '../admin.js';
import { TABLES, COL } from '../schema.js';

// ── Read ──────────────────────────────────────────────────────────────────────

export async function getUserById(id) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.USERS)
    .select('*')
    .eq(COL.USERS.ID, id)
    .single();
  if (error) throw error;
  return data;
}

export async function getUserByEmail(email) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.USERS)
    .select('*')
    .eq(COL.USERS.EMAIL, email)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getUserByUsername(username) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.USERS)
    .select('*')
    .eq(COL.USERS.USERNAME, username)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Public leaderboard — returns only non-sensitive columns.
export async function getLeaderboard({ limit = 20 } = {}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.USERS)
    .select(`${COL.USERS.ID}, ${COL.USERS.USERNAME}, ${COL.USERS.AVATAR_URL}, ${COL.USERS.ELO_RATING}, ${COL.USERS.DEBATES_WON}, ${COL.USERS.DEBATES_TOTAL}`)
    .order(COL.USERS.ELO_RATING, { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

// ── Write ─────────────────────────────────────────────────────────────────────

// Called after a successful auth sign-up if the trigger didn't fire
// (e.g., during email-verified flow before the user hits the callback).
export async function createUserProfile({ id, email, username, language = 'English', age, avatarUrl, termsAccepted = false }) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.USERS)
    .insert({
      [COL.USERS.ID]:             id,
      [COL.USERS.EMAIL]:          email,
      [COL.USERS.USERNAME]:       username,
      [COL.USERS.LANGUAGE]:       language,
      [COL.USERS.AGE]:            age ?? null,
      [COL.USERS.AVATAR_URL]:     avatarUrl ?? null,
      [COL.USERS.TERMS_ACCEPTED]: termsAccepted,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Public availability check used by the signup form before submitting.
export async function isUsernameTaken(username) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.USERS)
    .select(COL.USERS.ID)
    .eq(COL.USERS.USERNAME, username)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function updateUserProfile(id, { username, language, age, avatarUrl }) {
  const supabase = await createServerSupabaseClient();
  const updates = {};
  if (username  !== undefined) updates[COL.USERS.USERNAME]   = username;
  if (language  !== undefined) updates[COL.USERS.LANGUAGE]   = language;
  if (age       !== undefined) updates[COL.USERS.AGE]        = age;
  if (avatarUrl !== undefined) updates[COL.USERS.AVATAR_URL] = avatarUrl;

  const { data, error } = await supabase
    .from(TABLES.USERS)
    .update(updates)
    .eq(COL.USERS.ID, id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Called by match-end logic (server-side, bypasses RLS).
export async function incrementDebateStats(userId, { won }) {
  const admin = getSupabaseAdmin();
  const { error } = await admin.rpc('increment_debate_stats', {
    p_user_id: userId,
    p_won:     won,
  });
  if (error) throw error;
}
