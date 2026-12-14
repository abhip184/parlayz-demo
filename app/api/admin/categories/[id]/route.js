import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/db/adminAuth';
import { updateCategory } from '@/lib/db/queries/statements';

const MAX_NAME_LENGTH = 40;

export async function PATCH(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const updates = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
      if (name.length > MAX_NAME_LENGTH) {
        return NextResponse.json({ error: `Category name must be ${MAX_NAME_LENGTH} characters or fewer.` }, { status: 400 });
      }
      updates.name = name;
    }
    if (body.icon     !== undefined) updates.icon = String(body.icon).trim();
    if (body.isActive !== undefined) updates.isActive = !!body.isActive;

    const category = await updateCategory(id, updates);
    return NextResponse.json(category);
  } catch (err) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'A category with that name already exists.' }, { status: 409 });
    }
    console.error('[PATCH /api/admin/categories/:id]', err.message);
    return NextResponse.json({ error: 'Could not update category. Please try again.' }, { status: 500 });
  }
}
