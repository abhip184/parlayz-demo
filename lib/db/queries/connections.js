import { createServerSupabaseClient } from '../server.js';
import { TABLES, COL } from '../schema.js';

// Idempotent from the caller's point of view: a second click just hits the
// UNIQUE (sender_id, receiver_id, match_id) constraint, which we treat as
// "already sent" rather than an error (see route handler).
export async function createConnectionRequest({ senderId, receiverId, matchId }) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.CONNECTION_REQUESTS)
    .insert({
      [COL.CONNECTION_REQUESTS.SENDER_ID]:   senderId,
      [COL.CONNECTION_REQUESTS.RECEIVER_ID]: receiverId,
      [COL.CONNECTION_REQUESTS.MATCH_ID]:    matchId,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getConnectionRequest(senderId, receiverId, matchId) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.CONNECTION_REQUESTS)
    .select('*')
    .eq(COL.CONNECTION_REQUESTS.SENDER_ID, senderId)
    .eq(COL.CONNECTION_REQUESTS.RECEIVER_ID, receiverId)
    .eq(COL.CONNECTION_REQUESTS.MATCH_ID, matchId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
