// Service-role Supabase client — bypasses RLS entirely.
// ONLY use server-side in trusted API routes (never import in Client Components).
// Requires SUPABASE_SERVICE_ROLE_KEY which must never be exposed to the browser.

import { createClient } from '@supabase/supabase-js';

let adminClient;

export function getSupabaseAdmin() {
  if (!adminClient) {
    adminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
  }
  return adminClient;
}
