import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { getSupabaseAdmin } from '@/lib/db/admin';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = getSupabaseAdmin();
    const { data, error } = await admin.rpc('get_user_matches', {
      p_user_id: user.id,
      p_limit:   20,
    });
    if (error) throw error;

    return NextResponse.json(data ?? []);
  } catch (err) {
    console.error('[GET /api/matches]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
