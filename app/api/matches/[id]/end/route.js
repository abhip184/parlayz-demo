import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { getMatchByIdAdmin, endMatch, reportSpeakingSeconds } from '@/lib/db/queries/matches';
import { deleteLiveKitRoom } from '@/lib/livekit';

// Called by whichever participant leaves/ends first (End Call, Leave, or the
// opponent-disconnected auto-leave all funnel through this). Idempotent —
// if the other side already ended it, endMatch() just returns their result
// instead of erroring, so both clients get a consistent duration to route on.
//
// An account-holding participant authorizes normally via their session; a
// no-account guest (joined via the public invite-link flow) has no session
// at all, so they instead prove they're the match's guest with the
// one-time guest_token they were handed on join. Admin read here (not RLS'd
// getMatchById) because that guest path can't pass matches_participant_read.
export async function PATCH(request, { params }) {
  try {
    const { id: matchId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const match = await getMatchByIdAdmin(matchId);
    if (!match) return NextResponse.json({ error: 'Match not found' }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const { currentPhase, mySpeakingSeconds, guestToken } = body;

    const isParticipant = user && (match.user_agree_id === user.id || match.user_disagree_id === user.id);
    const isGuest = !user && guestToken && match.guest_token && guestToken === match.guest_token;
    if (!isParticipant && !isGuest) {
      return NextResponse.json({ error: 'You are not a participant in this match' }, { status: 403 });
    }

    const updated = await endMatch(matchId, { currentPhase });

    if (user && Number.isFinite(mySpeakingSeconds)) {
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
