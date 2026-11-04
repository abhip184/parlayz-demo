import { createServerSupabaseClient } from '../server.js';
import { getSupabaseAdmin } from '../admin.js';
import { TABLES, COL, CATEGORY_IDS } from '../schema.js';

// Map display category names to their seed UUIDs.
const SLUG_TO_ID = {
  politics:    CATEGORY_IDS.POLITICS,
  economics:   CATEGORY_IDS.ECONOMICS,
  technology:  CATEGORY_IDS.TECHNOLOGY,
  philosophy:  CATEGORY_IDS.PHILOSOPHY,
  sports:      CATEGORY_IDS.SPORTS,
  theology:    CATEGORY_IDS.THEOLOGY,
};

function categorySlug(nameOrSlug) {
  return nameOrSlug.toLowerCase();
}

export function getCategoryIdBySlug(nameOrSlug) {
  return SLUG_TO_ID[categorySlug(nameOrSlug)] ?? null;
}

// ── Categories ────────────────────────────────────────────────────────────────

export async function getActiveCategories() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.CATEGORIES)
    .select('*')
    .eq(COL.CATEGORIES.IS_ACTIVE, true)
    .order(COL.CATEGORIES.SORT_ORDER);
  if (error) throw error;
  return data;
}

// ── Statements ────────────────────────────────────────────────────────────────

export async function getStatementsByCategory(categoryNameOrSlug) {
  const slug = categorySlug(categoryNameOrSlug);
  const categoryId = SLUG_TO_ID[slug];
  if (!categoryId) throw new Error(`Unknown category: ${categoryNameOrSlug}`);

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.STATEMENTS)
    .select('*')
    .eq(COL.STATEMENTS.CATEGORY_ID, categoryId)
    .eq(COL.STATEMENTS.IS_ACTIVE, true)
    .order(COL.STATEMENTS.CREATED_AT);
  if (error) throw error;
  return data;
}

export async function getStatementById(id) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLES.STATEMENTS)
    .select('*')
    .eq(COL.STATEMENTS.ID, id)
    .single();
  if (error) throw error;
  return data;
}

// Upsert by (category, text) — idempotent, safe to call on every request.
export async function upsertStatement({ categoryNameOrSlug, text }) {
  const slug = categorySlug(categoryNameOrSlug);
  const categoryId = SLUG_TO_ID[slug];
  if (!categoryId) throw new Error(`Unknown category: ${categoryNameOrSlug}`);

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.STATEMENTS)
    .upsert(
      {
        [COL.STATEMENTS.CATEGORY_ID]: categoryId,
        [COL.STATEMENTS.TEXT]:        text,
      },
      { onConflict: `${COL.STATEMENTS.CATEGORY_ID},${COL.STATEMENTS.TEXT}`, ignoreDuplicates: false },
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

// A user-written custom topic (invite-link flow) — never upserted, always a
// fresh row, and hidden from the public statement-selection grid (is_active:
// false) since it's a one-off, not meant for browsing or the stance queue.
export async function createCustomStatement({ categoryId, text }) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.STATEMENTS)
    .insert({
      [COL.STATEMENTS.CATEGORY_ID]: categoryId,
      [COL.STATEMENTS.TEXT]:        text,
      [COL.STATEMENTS.IS_ACTIVE]:   false,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Atomic increment of agree_count or disagree_count via DB function to avoid
// read-modify-write races. Requires migration 20260706000011_functions.sql.
export async function incrementStance(statementId, stance) {
  const admin = getSupabaseAdmin();
  const { error } = await admin.rpc('increment_stance', {
    p_statement_id: statementId,
    p_stance:       stance,
  });
  if (error) throw error;
}
