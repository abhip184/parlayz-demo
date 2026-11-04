import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getMatchByIdAdmin, joinGuestMatch } from '@/lib/db/queries/matches';
import { getUserById } from '@/lib/db/queries/users';
import { mintLiveKitToken } from '@/lib/livekit';

const MAX_NAME_LENGTH = 60;

// Claims the open guest slot on an invite-link match. Deliberately no login
// required — per the client's influencer-rollout ask, whoever opens the
// shared link just gives a name and joins, the same way a guest joins a
// Teams/Zoom call without an account. Only the host needs an account (to
// have created the link in the first place via POST /api/matches/custom).
export async function POST(request, { params }) {
  try {
    const { id: matchId } = await params;
    const body = await request.json().catch(() => ({}));
    const name = (body.name || '').trim();

    if (!name) return NextResponse.json({ error: 'Please tell us your name.' }, { status: 400 });
    if (name.length > MAX_NAME_LENGTH) {
      return NextResponse.json({ error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` }, { status: 400 });
    }

    const match = await getMatchByIdAdmin(matchId);
    if (!match || !match.is_custom) {
      return NextResponse.json({ error: "This invite link isn't valid." }, { status: 404 });
    }
    if (match.status !== 'waiting' || match.user_disagree_id || match.guest_name) {
      return NextResponse.json({ error: 'This conversation is already in progress or has ended.' }, { status: 409 });
    }

    const joined = await joinGuestMatch({ matchId, guestName: name });
    if (!joined) {
      return NextResponse.json({ error: 'This conversation is already in progress or has ended.' }, { status: 409 });
    }

    const host = await getUserById(joined.user_agree_id).catch(() => null);

    const identity = `guest-${randomUUID().slice(0, 8)}`;
    const token = await mintLiveKitToken({ identity, name, room: joined.room_name });

    return NextResponse.json({
      matchId:    joined.id,
      roomName:   joined.room_name,
      statement:  joined.statement_text,
      hostId:     joined.user_agree_id,
      hostName:   host?.username ?? 'Your host',
      guestToken: joined.guest_token,
      token,
    });
  } catch (err) {
    console.error('[POST /api/matches/:id/join]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
