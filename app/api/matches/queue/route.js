import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { findOrJoinMatch } from '@/lib/db/queries/matchmaking';

// Called once on mount and then polled (~every 2s) by MatchmakingPage until
// it reports matched:true. Idempotent — repeated calls with the same
// statementId just refresh the caller's queue heartbeat until a compatible
// opponent (same statement, opposite stance, same language) shows up.
export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { statementId, stance, language } = body;
    if (!statementId || !stance || !language) {
      return NextResponse.json({ error: 'statementId, stance, and language are required' }, { status: 400 });
    }

    const result = await findOrJoinMatch({
      userId:      user.id,
      statementId,
      stance:      String(stance).toLowerCase(),
      language,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('[POST /api/matches/queue]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
