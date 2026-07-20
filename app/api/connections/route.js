import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { getMatchById } from '@/lib/db/queries/matches';
import { createConnectionRequest, getConnectionRequest } from '@/lib/db/queries/connections';

// "Connect" button in the debate room. Verifies the sender is actually a
// participant of matchId and the receiver is specifically *the other*
// participant — not an arbitrary user id the client could otherwise supply.
export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { matchId } = await request.json();
    if (!matchId) return NextResponse.json({ error: 'matchId is required' }, { status: 400 });

    const match = await getMatchById(matchId);
    if (!match) return NextResponse.json({ error: 'Match not found' }, { status: 404 });

    const receiverId = match.user_agree_id === user.id
      ? match.user_disagree_id
      : match.user_disagree_id === user.id
        ? match.user_agree_id
        : null;
    if (!receiverId) {
      return NextResponse.json({ error: 'You are not a participant in this match' }, { status: 403 });
    }

    const existing = await getConnectionRequest(user.id, receiverId, matchId);
    if (existing) return NextResponse.json(existing);

    const created = await createConnectionRequest({ senderId: user.id, receiverId, matchId });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    // A racing duplicate insert hits the UNIQUE constraint — treat it as
    // "already sent" rather than a failure.
    if (err.code === '23505') {
      return NextResponse.json({ status: 'pending' });
    }
    console.error('[POST /api/connections]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
