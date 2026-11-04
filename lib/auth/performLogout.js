import { getSupabaseClient } from '@/lib/db/client';

// Shared by Sidebar (desktop) and MobileBottomNav (mobile) logout buttons.
export async function performLogout() {
  // Best-effort: don't leave a "waiting" queue row behind if the user logs
  // out mid-search. Fire-and-forget — logout shouldn't wait on this.
  fetch('/api/matches/leave-queue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  }).catch(() => {});

  const supabase = getSupabaseClient();
  await supabase.auth.signOut();
  // App's onAuthStateChange listener handles the redirect to 'landing'
}
