import { NextResponse } from 'next/server';
import { isUsernameTaken } from '@/lib/db/queries/users';

const USERNAME_RE = /^[a-zA-Z0-9_]+$/;

export async function GET(request) {
  const username = (new URL(request.url).searchParams.get('username') || '').trim();

  if (username.length < 3 || !USERNAME_RE.test(username)) {
    return NextResponse.json({ valid: false, taken: false });
  }

  try {
    const taken = await isUsernameTaken(username);
    return NextResponse.json({ valid: true, taken });
  } catch (err) {
    console.error('[GET /api/auth/check-username]', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
