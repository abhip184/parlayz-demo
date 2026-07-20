import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { getMatchById, endMatch, reportSpeakingSeconds } from '@/lib/db/queries/matches';
import { deleteLiveKitRoom } from '@/lib/livekit';

// Called by whichever participant leaves/ends first (End Call, Leave, or the
// opponent-disconnected auto-leave all funnel through this). Idempotent —
// if the other side already ended it, endMatch() just returns their result
// instead of erroring, so both clients get a consistent duration to route on.
export async function PATCH(request, { params }) {
  try {
    const { id: matchId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const match = await getMatchById(matchId);
    if (!match || (match.user_agree_id !== user.id && match.user_disagree_id !== user.id)) {
      return NextResponse.json({ error: 'You are not a participant in this match' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const { currentPhase, mySpeakingSeconds } = body;

    const updated = await endMatch(matchId, { currentPhase });

    if (Number.isFinite(mySpeakingSeconds)) {
      await reportSpeakingSeconds(matchId, user.id, Math.max(0, Math.floor(mySpeakingSeconds)));
    }

    await deleteLiveKitRoom(match.room_name);

    return NextResponse.json({
      matchId,
      durationSeconds: updated.duration_seconds,
      status: updated.status,
    });
  } catch (err) {
    console.error('[PATCH /api/matches/:id/end]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
