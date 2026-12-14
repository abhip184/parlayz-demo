import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/db/adminAuth';
import { updateStatementAdmin } from '@/lib/db/queries/statements';

const MIN_TEXT_LENGTH = 10;
const MAX_TEXT_LENGTH = 200;

export async function PATCH(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const updates = {};

    if (body.text !== undefined) {
      const text = String(body.text).trim();
      if (text.length < MIN_TEXT_LENGTH) {
        return NextResponse.json({ error: `Statement must be at least ${MIN_TEXT_LENGTH} characters.` }, { status: 400 });
      }
      if (text.length > MAX_TEXT_LENGTH) {
        return NextResponse.json({ error: `Statement must be ${MAX_TEXT_LENGTH} characters or fewer.` }, { status: 400 });
      }
      updates.text = text;
    }
    if (body.categoryId !== undefined) updates.categoryId = body.categoryId;
    if (body.isActive   !== undefined) updates.isActive = !!body.isActive;

    const statement = await updateStatementAdmin(id, updates);
    return NextResponse.json(statement);
  } catch (err) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'This statement already exists in that category.' }, { status: 409 });
    }
    console.error('[PATCH /api/admin/statements/:id]', err.message);
    return NextResponse.json({ error: 'Could not update statement. Please try again.' }, { status: 500 });
  }
}
