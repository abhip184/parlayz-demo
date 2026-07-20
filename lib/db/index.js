// Central re-export — import everything DB-related from here.
// Provides a drop-in replacement surface for the old lib/mockDb.js.

export * from './queries/users.js';
export * from './queries/statements.js';
export * from './queries/matches.js';
export * from './queries/ratings.js';
export * from './queries/matchmaking.js';

export { getSupabaseClient } from './client.js';
export { createServerSupabaseClient } from './server.js';
export { getSupabaseAdmin } from './admin.js';
