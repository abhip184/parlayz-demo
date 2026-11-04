import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { getMatchByIdAdmin, cancelMatch } from '@/lib/db/queries/matches';

// Lets the host of an invite-link conversation cancel it before anyone joins
// (the "Cancel" button on the waiting-for-guest screen). Only the host, and
// only while still 'waiting' — once a guest has joined, End Call/Leave in
// the room itself is the right exit path.
export async function POST(request, { params }) {
  try {
    const { id: matchId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const match = await getMatchByIdAdmin(matchId);
    if (!match || match.user_agree_id !== user.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (match.status !== 'waiting') {
      return NextResponse.json({ ok: true }); // already joined/ended — nothing to cancel
    }

    await cancelMatch(matchId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[POST /api/matches/:id/cancel]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
