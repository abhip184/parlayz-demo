import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from './server.js';
import { isUserAdmin } from './queries/users.js';

// Shared guard for every /api/admin/* route. Returns { user } on success, or
// { error: NextResponse } to return immediately — the UI also hides admin
// nav/pages for non-admins, but this is the real enforcement boundary.
export async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  const admin = await isUserAdmin(user.id).catch(() => false);
  if (!admin) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { user };
}
