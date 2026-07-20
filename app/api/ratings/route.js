import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { submitRating } from '@/lib/db/queries/ratings';

export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { matchId, ratedId, skill, respectfulness } = await request.json();
    if (!matchId || !ratedId || !skill || !respectfulness) {
      return NextResponse.json(
        { error: 'matchId, ratedId, skill, and respectfulness are required' },
        { status: 400 },
      );
    }

    const rating = await submitRating({
      matchId,
      raterId:       user.id,
      ratedId,
      skill:          Number(skill),
      respectfulness: Number(respectfulness),
    });

    return NextResponse.json(rating, { status: 201 });
  } catch (err) {
    console.error('[POST /api/ratings]', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
