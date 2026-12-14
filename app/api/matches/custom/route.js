import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/db/server';
import { createCustomStatement, getCategoryIdBySlug } from '@/lib/db/queries/statements';
import { createCustomMatch } from '@/lib/db/queries/matches';
import { randomId } from '@/lib/constants';

const MAX_TITLE_LENGTH = 200;

// Creates a user-written custom topic + an invite-link match with an open
// guest slot ('waiting', no stance). The host shares the returned matchId
// as a link; whoever clicks it joins via POST /api/matches/[id]/join.
export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const title = (body.title || '').trim();
    const category = (body.category || '').trim();

    if (!title) return NextResponse.json({ error: 'Please write a title for your conversation.' }, { status: 400 });
    if (title.length > MAX_TITLE_LENGTH) {
      return NextResponse.json({ error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.` }, { status: 400 });
    }
    const categoryId = await getCategoryIdBySlug(category);
    if (!categoryId) return NextResponse.json({ error: 'Please choose a category.' }, { status: 400 });

    let statement;
    try {
      statement = await createCustomStatement({ categoryId, text: title });
    } catch (err) {
      if (err.code === '23505') {
        return NextResponse.json({ error: 'That title is already in use in this category — try rephrasing it slightly.' }, { status: 409 });
      }
      throw err;
    }

    const roomName = `custom-${randomId()}-${Date.now()}`;
    const match = await createCustomMatch({
      statementId:   statement.id,
      statementText: title,
      categoryId,
      roomName,
      hostId:        user.id,
    });

    return NextResponse.json({ matchId: match.id, roomName: match.room_name, title, category });
  } catch (err) {
    console.error('[POST /api/matches/custom]', err.message);
    return NextResponse.json({ error: 'Could not create your conversation. Please try again.' }, { status: 500 });
  }
}
