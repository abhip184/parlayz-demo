import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { leaveQueue, leaveAllQueues } from '@/lib/db/queries/matchmaking';

// Cancel Search, unmount cleanup, logout, and sendBeacon (tab close) all hit
// this route. With a statementId it cancels just that queue entry; without
// one (logout, beacon fallback) it cancels every row the user is waiting in.
export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    let statementId = null;
    try {
      const body = await request.json();
      statementId = body?.statementId ?? null;
    } catch (_) {
      // sendBeacon bodies / empty bodies — fall back to cancelling everything.
    }

    if (statementId) {
      await leaveQueue(user.id, statementId);
    } else {
      await leaveAllQueues(user.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[POST /api/matches/leave-queue]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
