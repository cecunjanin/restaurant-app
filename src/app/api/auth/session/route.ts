import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken, initDatabase, seedAdminUser } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    await initDatabase();
    await seedAdminUser();

    const sessionToken = request.cookies.get('session_token')?.value;

    if (!sessionToken) {
      return NextResponse.json({ authenticated: false });
    }

    const session = await getSessionByToken(sessionToken);

    if (!session) {
      const response = NextResponse.json({ authenticated: false });
      response.cookies.delete('session_token');
      return response;
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: session.user_id,
        username: session.username,
        name: session.name,
        role: session.role
      }
    });
  } catch (error) {
    console.error('Session check error:', error);
    return NextResponse.json({ authenticated: false });
  }
}
