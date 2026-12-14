import { randomUUID } from 'crypto';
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

// Invite-link flow: host creates the match with no guest yet ('waiting'),
// then shares the link. No stance, no started_at until someone joins.
export async function createCustomMatch({ statementId, statementText, categoryId, roomName, hostId }) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.MATCHES)
    .insert({
      [COL.MATCHES.STATEMENT_ID]:   statementId,
      [COL.MATCHES.STATEMENT_TEXT]: statementText,
      [COL.MATCHES.CATEGORY_ID]:    categoryId,
      [COL.MATCHES.ROOM_NAME]:      roomName,
      [COL.MATCHES.USER_AGREE_ID]:  hostId,
      [COL.MATCHES.STATUS]:         MATCH_STATUS.WAITING,
      [COL.MATCHES.IS_CUSTOM]:      true,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Claims the open guest slot on an invite-link match. The .eq(status,
// 'waiting') + .is(user_disagree_id, null) guard makes this atomic at the DB
// level — if two people click the link at nearly the same moment, only one
// UPDATE actually matches a row; the loser gets back an empty array and the
// route reports the link as already taken instead of double-booking it.
export async function joinCustomMatch({ matchId, guestId }) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.MATCHES)
    .update({
      [COL.MATCHES.USER_DISAGREE_ID]: guestId,
      [COL.MATCHES.STATUS]:           MATCH_STATUS.ACTIVE,
      [COL.MATCHES.STARTED_AT]:       new Date().toISOString(),
    })
    .eq(COL.MATCHES.ID, matchId)
    .eq(COL.MATCHES.STATUS, MATCH_STATUS.WAITING)
    .is(COL.MATCHES.USER_DISAGREE_ID, null)
    .select()
    .single();
  if (error) return null; // no row matched the guard — already taken or not found
  return data;
}

// Public, pre-join preview for the unauthenticated invite-link landing page —
// only ever called for is_custom matches, and only returns non-sensitive
// fields (no emails, no ids beyond the match's own). Admin client because an
// anonymous visitor can't pass matches_participant_read RLS.
export async function getMatchPreview(matchId) {
  const admin = getSupabaseAdmin();
  const { data: match } = await admin
    .from(TABLES.MATCHES)
    .select('id, status, statement_text, is_custom, user_agree_id, category_id')
    .eq(COL.MATCHES.ID, matchId)
    .maybeSingle();
  if (!match || !match.is_custom) return null;

  const [{ data: host }, { data: category }] = await Promise.all([
    admin.from(TABLES.USERS).select(COL.USERS.USERNAME).eq(COL.USERS.ID, match.user_agree_id).maybeSingle(),
    admin.from(TABLES.CATEGORIES).select(COL.CATEGORIES.NAME).eq(COL.CATEGORIES.ID, match.category_id).maybeSingle(),
  ]);

  return {
    matchId:  match.id,
    status:   match.status,
    title:    match.statement_text,
    category: category?.name ?? null,
    hostName: host?.username ?? 'Someone',
  };
}

// Claims the open guest slot with just a name — no account. Same atomic
// guard shape as joinCustomMatch, plus .is(guest_name, null) so two
// simultaneous anonymous joiners can't both win. guest_token is handed back
// to that guest so they can later authorize ending the call without a
// Supabase session (see app/api/matches/[id]/end).
export async function joinGuestMatch({ matchId, guestName }) {
  const admin = getSupabaseAdmin();
  const guestToken = randomUUID();
  const { data, error } = await admin
    .from(TABLES.MATCHES)
    .update({
      [COL.MATCHES.GUEST_NAME]:  guestName,
      [COL.MATCHES.GUEST_TOKEN]: guestToken,
      [COL.MATCHES.STATUS]:      MATCH_STATUS.ACTIVE,
      [COL.MATCHES.STARTED_AT]:  new Date().toISOString(),
    })
    .eq(COL.MATCHES.ID, matchId)
    .eq(COL.MATCHES.STATUS, MATCH_STATUS.WAITING)
    .is(COL.MATCHES.USER_DISAGREE_ID, null)
    .is(COL.MATCHES.GUEST_NAME, null)
    .select()
    .single();
  if (error) return null; // no row matched the guard — already taken or not found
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

// Computed live from the matches table rather than a stored counter on
// users — a stored debates_total column existed before but nothing ever
// incremented it, so this avoids repeating that exact bug.
export async function getConversationCount(userId) {
  const admin = getSupabaseAdmin();
  const { count, error } = await admin
    .from(TABLES.MATCHES)
    .select('id', { count: 'exact', head: true })
    .eq(COL.MATCHES.STATUS, MATCH_STATUS.COMPLETED)
    .or(`${COL.MATCHES.USER_AGREE_ID}.eq.${userId},${COL.MATCHES.USER_DISAGREE_ID}.eq.${userId}`);
  if (error) throw error;
  return count ?? 0;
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

// Admin-bypass read — also used by the invite-link flow, where a guest isn't
// yet a participant and so can't pass the matches_participant_read RLS policy.
export async function getMatchByIdAdmin(id) {
  const admin = getSupabaseAdmin();
  const { data } = await admin.from(TABLES.MATCHES).select('*').eq(COL.MATCHES.ID, id).maybeSingle();
  return data;
}
