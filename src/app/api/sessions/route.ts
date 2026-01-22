import { NextRequest, NextResponse } from 'next/server';
import {
  getActiveSessions,
  getLoginHistory,
  invalidateSession,
  getSessionByToken,
  initDatabase
} from '@/lib/db';

// Check if user is admin
async function isAdmin(request: NextRequest): Promise<boolean> {
  const sessionToken = request.cookies.get('session_token')?.value;
  if (!sessionToken) return false;

  const session = await getSessionByToken(sessionToken);
  return session?.role === 'admin';
}

export async function GET(request: NextRequest) {
  try {
    await initDatabase();

    if (!await isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'active';
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    if (type === 'active') {
      const sessions = await getActiveSessions();
      return NextResponse.json(sessions);
    } else {
      const sessions = await getLoginHistory(startDate, endDate);
      return NextResponse.json(sessions);
    }
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 });
  }
}

// Invalidate a specific session (kick out user)
export async function DELETE(request: NextRequest) {
  try {
    await initDatabase();

    if (!await isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Session token is required' }, { status: 400 });
    }

    await invalidateSession(token);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error invalidating session:', error);
    return NextResponse.json({ error: 'Failed to invalidate session' }, { status: 500 });
  }
}
