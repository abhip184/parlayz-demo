import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/db/adminAuth';
import { getAllStatementsAdmin, createStatementAdmin } from '@/lib/db/queries/statements';

const MIN_TEXT_LENGTH = 10;
const MAX_TEXT_LENGTH = 200;

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const statements = await getAllStatementsAdmin();
    return NextResponse.json(statements);
  } catch (err) {
    console.error('[GET /api/admin/statements]', err.message);
    return NextResponse.json({ error: 'Failed to load statements' }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json().catch(() => ({}));
    const categoryId = (body.categoryId || '').trim();
    const text = (body.text || '').trim();

    if (!categoryId) return NextResponse.json({ error: 'Please choose a category.' }, { status: 400 });
    if (text.length < MIN_TEXT_LENGTH) {
      return NextResponse.json({ error: `Statement must be at least ${MIN_TEXT_LENGTH} characters.` }, { status: 400 });
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json({ error: `Statement must be ${MAX_TEXT_LENGTH} characters or fewer.` }, { status: 400 });
    }

    const statement = await createStatementAdmin({ categoryId, text });
    return NextResponse.json(statement, { status: 201 });
  } catch (err) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'This statement already exists in that category.' }, { status: 409 });
    }
    if (err.code === '23503') {
      return NextResponse.json({ error: 'That category no longer exists.' }, { status: 400 });
    }
    console.error('[POST /api/admin/statements]', err.message);
    return NextResponse.json({ error: 'Could not create statement. Please try again.' }, { status: 500 });
  }
}
