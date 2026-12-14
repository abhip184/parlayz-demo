import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { submitRating, hasRated } from '@/lib/db/queries/ratings';
import { getMatchById } from '@/lib/db/queries/matches';

export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { matchId, ratedId, insightfulness, respectfulness } = await request.json();
    if (!matchId || !ratedId || typeof insightfulness !== 'boolean' || typeof respectfulness !== 'boolean') {
      return NextResponse.json(
        { error: 'matchId, ratedId, insightfulness, and respectfulness are required' },
        { status: 400 },
      );
    }

    // getMatchById is RLS-scoped to the two participants, so a missing row
    // covers both "no such match" and "you weren't in this match".
    let match = null;
    try {
      match = await getMatchById(matchId);
    } catch (_) {}
    if (!match) {
      return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
    }

    // ratedId must be the *other* participant — this also rejects self-rating,
    // since the caller can never be their own opponent in a valid match.
    const opponentId = match.user_agree_id === user.id ? match.user_disagree_id : match.user_agree_id;
    if (ratedId !== opponentId) {
      return NextResponse.json({ error: 'Rating could not be saved. Please try again.' }, { status: 400 });
    }

    if (await hasRated(matchId, user.id)) {
      return NextResponse.json({ error: 'You have already rated this participant.' }, { status: 409 });
    }

    try {
      const rating = await submitRating({
        matchId,
        raterId:       user.id,
        ratedId,
        insightfulness,
        respectfulness,
      });
      return NextResponse.json(rating, { status: 201 });
    } catch (err) {
      if (err.code === '23505') {
        return NextResponse.json({ error: 'You have already rated this participant.' }, { status: 409 });
      }
      throw err;
    }
  } catch (err) {
    console.error('[POST /api/ratings]', err.message);
    return NextResponse.json({ error: 'Rating could not be saved. Please try again.' }, { status: 500 });
  }
}
