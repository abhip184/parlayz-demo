import { NextResponse } from 'next/server';
import { getStatementsByCategory } from '@/lib/db/queries/statements';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const statements = await getStatementsByCategory(slug);
    return NextResponse.json(statements);
  } catch (err) {
    console.error('[GET /api/statements/:slug]', err);
    return NextResponse.json({ error: 'Failed to load statements' }, { status: 500 });
  }
}
