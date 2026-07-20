import { getSupabaseAdmin } from '../admin.js';
import { createServerSupabaseClient } from '../server.js';
import { TABLES, COL, MATCH_STATUS } from '../schema.js';

// All match writes go through the admin client (service role) because RLS
// blocks client-initiated writes. Only reads use the session client.

export async function createMatch({ statementId, statementText, categoryId, roomName, userAgreeId, userDisagreeId }) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.MATCHES)
    .insert({
      [COL.MATCHES.STATEMENT_ID]:     statementId,
      [COL.MATCHES.STATEMENT_TEXT]:   statementText,
      [COL.MATCHES.CATEGORY_ID]:      categoryId,
      [COL.MATCHES.ROOM_NAME]:        roomName,
      [COL.MATCHES.USER_AGREE_ID]:    userAgreeId,
      [COL.MATCHES.USER_DISAGREE_ID]: userDisagreeId,
      [COL.MATCHES.STATUS]:           MATCH_STATUS.ACTIVE,
      [COL.MATCHES.STARTED_AT]:       new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getMatchByRoom(roomName) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.MATCHES)
    .select('*')
    .eq(COL.MATCHES.ROOM_NAME, roomName)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getMatchById(id) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.MATCHES)
    .select('*')
    .eq(COL.MATCHES.ID, id)
    .single();
  if (error) throw error;
  return data;
}

// Returns all matches for a user (as either side), newest first.
export async function getUserMatches(userId, { limit = 20 } = {}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.MATCHES)
    .select('*')
    .or(`${COL.MATCHES.USER_AGREE_ID}.eq.${userId},${COL.MATCHES.USER_DISAGREE_ID}.eq.${userId}`)
    .order(COL.MATCHES.CREATED_AT, { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

// Idempotent: if the other participant already ended this match (race between
// both sides hanging up around the same time), this just returns the record
// as they left it instead of erroring or overwriting their duration/phase.
export async function endMatch(matchId, { winnerId, currentPhase } = {}) {
  const admin = getSupabaseAdmin();
  const endedAt = new Date().toISOString();

  const existing = await getMatchByIdAdmin(matchId);
  if (!existing) throw new Error('Match not found');
  if (existing.status !== MATCH_STATUS.ACTIVE) return existing;

  const durationSeconds = existing.started_at
    ? Math.floor((Date.now() - new Date(existing.started_at).getTime()) / 1000)
    : null;

  const updates = {
    [COL.MATCHES.STATUS]:           MATCH_STATUS.COMPLETED,
    [COL.MATCHES.ENDED_AT]:         endedAt,
    [COL.MATCHES.DURATION_SECONDS]: durationSeconds,
    [COL.MATCHES.WINNER_ID]:        winnerId ?? null,
  };
  if (currentPhase !== undefined) updates[COL.MATCHES.CURRENT_PHASE] = currentPhase;

  const { data, error } = await admin
    .from(TABLES.MATCHES)
    .update(updates)
    .eq(COL.MATCHES.ID, matchId)
    .eq(COL.MATCHES.STATUS, MATCH_STATUS.ACTIVE) // guards the race at the DB level, not just the read above
    .select();
  if (error) throw error;

  if (!data || data.length === 0) {
    // Someone else's concurrent endMatch() won the race after our read above.
    return await getMatchByIdAdmin(matchId);
  }
  return data[0];
}

// Reports one participant's own speaking time. Deliberately decoupled from
// endMatch's 'active' guard/race — both sides call this independently as
// *they* leave, regardless of who won the race to actually complete the
// match, so neither side's total gets silently dropped.
export async function reportSpeakingSeconds(matchId, userId, seconds) {
  const admin = getSupabaseAdmin();
  const match = await getMatchByIdAdmin(matchId);
  if (!match) return;

  if (match.user_agree_id === userId) {
    await admin.from(TABLES.MATCHES)
      .update({ [COL.MATCHES.USER_AGREE_SPEAKING_SECONDS]: seconds })
      .eq(COL.MATCHES.ID, matchId);
  } else if (match.user_disagree_id === userId) {
    await admin.from(TABLES.MATCHES)
      .update({ [COL.MATCHES.USER_DISAGREE_SPEAKING_SECONDS]: seconds })
      .eq(COL.MATCHES.ID, matchId);
  }
}

export async function cancelMatch(matchId) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.MATCHES)
    .update({ [COL.MATCHES.STATUS]: MATCH_STATUS.CANCELLED })
    .eq(COL.MATCHES.ID, matchId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function getMatchByIdAdmin(id) {
  const admin = getSupabaseAdmin();
  const { data } = await admin.from(TABLES.MATCHES).select('*').eq(COL.MATCHES.ID, id).single();
  return data;
}
