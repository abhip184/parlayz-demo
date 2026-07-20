import { NextResponse } from 'next/server';
import { getActiveCategories } from '@/lib/db/queries/statements';

export async function GET() {
  try {
    const categories = await getActiveCategories();
    return NextResponse.json(categories);
  } catch (err) {
    console.error('[GET /api/categories]', err);
    return NextResponse.json({ error: 'Failed to load categories' }, { status: 500 });
  }
}
