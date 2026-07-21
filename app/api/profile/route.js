import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { getUserById, createUserProfile, updateUserProfile } from '@/lib/db/queries/users';
import { getAverageRating } from '@/lib/db/queries/ratings';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    let profile = null;
    try {
      profile = await getUserById(user.id);
    } catch (_) {}

    // Trigger may not have fired yet — create profile as fallback.
    if (!profile) {
      profile = await createUserProfile({
        id:        user.id,
        email:     user.email,
        username:  user.user_metadata?.username ?? user.email.split('@')[0],
        language:  user.user_metadata?.language ?? 'English',
        age:       user.user_metadata?.age ? parseInt(user.user_metadata.age) : null,
        avatarUrl: user.user_metadata?.avatar_url ?? null,
        termsAccepted: !!user.user_metadata?.terms_accepted,
      });
    }

    const rating = await getAverageRating(user.id).catch(() => ({ skill: 0, respectfulness: 0, count: 0 }));

    return NextResponse.json({ ...profile, rating });
  } catch (err) {
    console.error('[GET /api/profile]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const updates = {};
    if (body.username  !== undefined) updates.username  = body.username;
    if (body.language  !== undefined) updates.language  = body.language;
    if (body.age       !== undefined) updates.age       = body.age ? Number(body.age) : null;
    if (body.avatarUrl !== undefined) updates.avatarUrl = body.avatarUrl;

    const profile = await updateUserProfile(user.id, updates);
    const rating  = await getAverageRating(user.id).catch(() => ({ skill: 0, respectfulness: 0, count: 0 }));
    return NextResponse.json({ ...profile, rating });
  } catch (err) {
    console.error('[PATCH /api/profile]', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
