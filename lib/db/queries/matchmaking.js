import { getSupabaseAdmin } from '../admin.js';
import { createServerSupabaseClient } from '../server.js';
import { TABLES, COL, QUEUE_STATUS, STANCE } from '../schema.js';

// ── Queue management ──────────────────────────────────────────────────────────

export async function joinQueue({ userId, statementId, stance }) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.MATCHMAKING_QUEUE)
    .upsert(
      {
        [COL.MATCHMAKING_QUEUE.USER_ID]:      userId,
        [COL.MATCHMAKING_QUEUE.STATEMENT_ID]: statementId,
        [COL.MATCHMAKING_QUEUE.STANCE]:       stance,
        [COL.MATCHMAKING_QUEUE.STATUS]:       QUEUE_STATUS.WAITING,
        [COL.MATCHMAKING_QUEUE.MATCH_ID]:     null,
        [COL.MATCHMAKING_QUEUE.MATCHED_AT]:   null,
      },
      {
        onConflict: `${COL.MATCHMAKING_QUEUE.USER_ID},${COL.MATCHMAKING_QUEUE.STATEMENT_ID}`,
        ignoreDuplicates: false,
      },
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function leaveQueue(userId, statementId) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from(TABLES.MATCHMAKING_QUEUE)
    .update({ [COL.MATCHMAKING_QUEUE.STATUS]: QUEUE_STATUS.CANCELLED })
    .eq(COL.MATCHMAKING_QUEUE.USER_ID, userId)
    .eq(COL.MATCHMAKING_QUEUE.STATEMENT_ID, statementId)
    .eq(COL.MATCHMAKING_QUEUE.STATUS, QUEUE_STATUS.WAITING);
  if (error) throw error;
}

// Cancels every queue row a user is currently waiting in, regardless of
// statement. Used for logout / tab-close cleanup where we don't necessarily
// know which statement the beacon fired for.
export async function leaveAllQueues(userId) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from(TABLES.MATCHMAKING_QUEUE)
    .update({ [COL.MATCHMAKING_QUEUE.STATUS]: QUEUE_STATUS.CANCELLED })
    .eq(COL.MATCHMAKING_QUEUE.USER_ID, userId)
    .eq(COL.MATCHMAKING_QUEUE.STATUS, QUEUE_STATUS.WAITING);
  if (error) throw error;
}

// Atomically finds a compatible waiting opponent (same statement, opposite
// stance, same language, recently seen) or registers the caller as waiting.
// Runs server-side via the session client so `auth.uid()` inside the
// SECURITY DEFINER function matches the calling user.
export async function findOrJoinMatch({ userId, statementId, stance, language }) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('find_or_join_match', {
    p_user_id:      userId,
    p_statement_id: statementId,
    p_stance:       stance,
    p_language:     language,
  });
  if (error) throw error;
  return data?.[0] ?? { matched: false };
}

// ── Matchmaking logic (server/admin only) ─────────────────────────────────────
//
// Finds a waiting opponent for the given statement with the opposite stance.
// Returns the opponent's queue row, or null if no match available.

export async function findOpponent({ statementId, stance, excludeUserId }) {
  const oppositeStance = stance === STANCE.AGREE ? STANCE.DISAGREE : STANCE.AGREE;
  const admin = getSupabaseAdmin();

  const { data, error } = await admin
    .from(TABLES.MATCHMAKING_QUEUE)
    .select('*')
    .eq(COL.MATCHMAKING_QUEUE.STATEMENT_ID, statementId)
    .eq(COL.MATCHMAKING_QUEUE.STANCE, oppositeStance)
    .eq(COL.MATCHMAKING_QUEUE.STATUS, QUEUE_STATUS.WAITING)
    .neq(COL.MATCHMAKING_QUEUE.USER_ID, excludeUserId)
    .order(COL.MATCHMAKING_QUEUE.CREATED_AT)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

// Marks both queue rows as matched and links them to the new match.
export async function confirmMatch({ queueRowIds, matchId }) {
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from(TABLES.MATCHMAKING_QUEUE)
    .update({
      [COL.MATCHMAKING_QUEUE.STATUS]:     QUEUE_STATUS.MATCHED,
      [COL.MATCHMAKING_QUEUE.MATCH_ID]:   matchId,
      [COL.MATCHMAKING_QUEUE.MATCHED_AT]: new Date().toISOString(),
    })
    .in(COL.MATCHMAKING_QUEUE.ID, queueRowIds);
  if (error) throw error;
}

// Returns the current queue entry for a user/statement pair.
export async function getQueueEntry(userId, statementId) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.MATCHMAKING_QUEUE)
    .select('*')
    .eq(COL.MATCHMAKING_QUEUE.USER_ID, userId)
    .eq(COL.MATCHMAKING_QUEUE.STATEMENT_ID, statementId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
