import { NextResponse } from 'next/server';
import { getMatchPreview } from '@/lib/db/queries/matches';

// Public (no auth) — powers the "You're Invited to a Conversation" screen
// an anonymous guest sees before joining. Only exposes non-sensitive fields.
export async function GET(request, { params }) {
  try {
    const { id: matchId } = await params;
    const preview = await getMatchPreview(matchId);
    if (!preview) return NextResponse.json({ error: "This invite link isn't valid." }, { status: 404 });
    return NextResponse.json(preview);
  } catch (err) {
    console.error('[GET /api/matches/:id/preview]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
