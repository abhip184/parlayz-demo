import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { getMatchById } from '@/lib/db/queries/matches';
import { getUserById } from '@/lib/db/queries/users';

// Polled by the invite-link host (~every 2s) while waiting for their friend
// to click the link. RLS (matches_participant_read) means only the host or
// guest can read this row at all, so no extra ownership check needed here.
export async function GET(request, { params }) {
  try {
    const { id: matchId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const match = await getMatchById(matchId);
    if (!match) return NextResponse.json({ error: 'Match not found' }, { status: 404 });

    const guest = match.user_disagree_id
      ? await getUserById(match.user_disagree_id).catch(() => null)
      : null;

    return NextResponse.json({
      matchId:  match.id,
      status:   match.status,
      roomName: match.room_name,
      guestId:  match.user_disagree_id,
      // Account-holding guest (legacy path) takes priority; otherwise fall
      // back to the no-account guest's typed-in name.
      guestName: guest?.username ?? match.guest_name ?? null,
    });
  } catch (err) {
    console.error('[GET /api/matches/:id]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
