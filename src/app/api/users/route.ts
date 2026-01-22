import { NextRequest, NextResponse } from 'next/server';
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getUserByUsername,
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

    const users = await getUsers();
    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await initDatabase();

    if (!await isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { username, password, role, name } = await request.json();

    if (!username || !password || !role || !name) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    if (role !== 'admin' && role !== 'kitchen') {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    // Check if username already exists
    const existingUser = await getUserByUsername(username);
    if (existingUser) {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 });
    }

    // Simple hash for demo - in production use bcrypt
    const passwordHash = Buffer.from(password).toString('base64');
    const user = await createUser(username, passwordHash, role, name);

    return NextResponse.json({
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      active: user.active,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await initDatabase();

    if (!await isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id, name, role, active, password } = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const updateData: { name?: string; role?: 'admin' | 'kitchen'; active?: number; password_hash?: string } = {};

    if (name !== undefined) updateData.name = name;
    if (role !== undefined) updateData.role = role;
    if (active !== undefined) updateData.active = active;
    if (password) {
      updateData.password_hash = Buffer.from(password).toString('base64');
    }

    await updateUser(id, updateData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await initDatabase();

    if (!await isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    await deleteUser(parseInt(id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}
