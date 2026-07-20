// Browser-side Supabase client — safe to import in Client Components.
// Uses the anon/publishable key; RLS enforces what a user can access.
// Singleton pattern: one client per browser tab.

import { createBrowserClient } from '@supabase/ssr';

let client;

export function getSupabaseClient() {
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    );
  }
  return client;
}
