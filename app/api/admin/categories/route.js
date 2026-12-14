import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/db/adminAuth';
import { getAllCategoriesAdmin, createCategory } from '@/lib/db/queries/statements';

const MAX_NAME_LENGTH = 40;

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const categories = await getAllCategoriesAdmin();
    return NextResponse.json(categories);
  } catch (err) {
    console.error('[GET /api/admin/categories]', err.message);
    return NextResponse.json({ error: 'Failed to load categories' }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json().catch(() => ({}));
    const name = (body.name || '').trim();
    const icon = (body.icon || '').trim();

    if (!name) return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
    if (name.length > MAX_NAME_LENGTH) {
      return NextResponse.json({ error: `Category name must be ${MAX_NAME_LENGTH} characters or fewer.` }, { status: 400 });
    }

    const category = await createCategory({ name, icon });
    return NextResponse.json(category, { status: 201 });
  } catch (err) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'A category with that name already exists.' }, { status: 409 });
    }
    console.error('[POST /api/admin/categories]', err.message);
    return NextResponse.json({ error: 'Could not create category. Please try again.' }, { status: 500 });
  }
}
