import { createServerSupabaseClient } from '../server.js';
import { getSupabaseAdmin } from '../admin.js';
import { TABLES, COL } from '../schema.js';

function categorySlug(nameOrSlug) {
  return nameOrSlug.toLowerCase();
}

function slugify(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Resolves a category id from either its slug or its display name (the app's
// client-side flow always passes the category's `name`, lowercased — not a
// real hyphenated slug — so this checks both rather than assuming one form).
export async function getCategoryIdBySlug(nameOrSlug) {
  if (!nameOrSlug) return null;
  const supabase = await createServerSupabaseClient();

  let { data } = await supabase
    .from(TABLES.CATEGORIES)
    .select(COL.CATEGORIES.ID)
    .eq(COL.CATEGORIES.SLUG, categorySlug(nameOrSlug))
    .maybeSingle();

  if (!data) {
    ({ data } = await supabase
      .from(TABLES.CATEGORIES)
      .select(COL.CATEGORIES.ID)
      .ilike(COL.CATEGORIES.NAME, nameOrSlug)
      .maybeSingle());
  }

  return data?.[COL.CATEGORIES.ID] ?? null;
}

// ── Categories (public) ──────────────────────────────────────────────────────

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

// ── Statements (public) ──────────────────────────────────────────────────────

export async function getStatementsByCategory(categoryNameOrSlug) {
  const categoryId = await getCategoryIdBySlug(categoryNameOrSlug);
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
  const categoryId = await getCategoryIdBySlug(categoryNameOrSlug);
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

// ── Admin: categories ─────────────────────────────────────────────────────────
// Writes go through the service-role client (RLS has no admin write policy —
// admin-ness is an application-layer check, see lib/db/adminAuth.js).

export async function getAllCategoriesAdmin() {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.CATEGORIES)
    .select('*')
    .order(COL.CATEGORIES.SORT_ORDER);
  if (error) throw error;
  return data;
}

export async function createCategory({ name, icon }) {
  const admin = getSupabaseAdmin();
  const { data: last } = await admin
    .from(TABLES.CATEGORIES)
    .select(COL.CATEGORIES.SORT_ORDER)
    .order(COL.CATEGORIES.SORT_ORDER, { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextSortOrder = (last?.[COL.CATEGORIES.SORT_ORDER] ?? 0) + 1;

  const { data, error } = await admin
    .from(TABLES.CATEGORIES)
    .insert({
      [COL.CATEGORIES.SLUG]:       slugify(name),
      [COL.CATEGORIES.NAME]:       name,
      [COL.CATEGORIES.ICON]:       icon || '💬',
      [COL.CATEGORIES.SORT_ORDER]: nextSortOrder,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateCategory(id, { name, icon, isActive }) {
  const admin = getSupabaseAdmin();
  const updates = {};
  if (name     !== undefined) { updates[COL.CATEGORIES.NAME] = name; updates[COL.CATEGORIES.SLUG] = slugify(name); }
  if (icon     !== undefined) updates[COL.CATEGORIES.ICON] = icon;
  if (isActive !== undefined) updates[COL.CATEGORIES.IS_ACTIVE] = isActive;

  const { data, error } = await admin
    .from(TABLES.CATEGORIES)
    .update(updates)
    .eq(COL.CATEGORIES.ID, id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Admin: statements ─────────────────────────────────────────────────────────

export async function getAllStatementsAdmin() {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.STATEMENTS)
    .select(`*, category:categories(id, name, slug, icon)`)
    .order(COL.STATEMENTS.CREATED_AT, { ascending: false });
  if (error) throw error;
  return data;
}

export async function createStatementAdmin({ categoryId, text }) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from(TABLES.STATEMENTS)
    .insert({
      [COL.STATEMENTS.CATEGORY_ID]: categoryId,
      [COL.STATEMENTS.TEXT]:        text,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateStatementAdmin(id, { text, categoryId, isActive }) {
  const admin = getSupabaseAdmin();
  const updates = {};
  if (text       !== undefined) updates[COL.STATEMENTS.TEXT]        = text;
  if (categoryId !== undefined) updates[COL.STATEMENTS.CATEGORY_ID] = categoryId;
  if (isActive   !== undefined) updates[COL.STATEMENTS.IS_ACTIVE]   = isActive;

  const { data, error } = await admin
    .from(TABLES.STATEMENTS)
    .update(updates)
    .eq(COL.STATEMENTS.ID, id)
    .select()
    .single();
  if (error) throw error;
  return data;
}
