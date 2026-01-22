import { NextRequest, NextResponse } from 'next/server';
import { getTables, createTable, deleteTable, updateTableQR } from '@/lib/db';
import QRCode from 'qrcode';

export async function GET() {
  try {
    const tables = await getTables();
    return NextResponse.json(tables);
  } catch (error) {
    console.error('Tables error:', error);
    return NextResponse.json({ error: 'Failed to fetch tables' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, baseUrl } = await request.json();
    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    const table = await createTable(name);

    // Generate QR code
    const url = `${baseUrl || 'https://restaurant-app.vercel.app'}/table/${table.id}`;
    const qrCode = await QRCode.toDataURL(url, { width: 300 });
    await updateTableQR(table.id, qrCode);

    return NextResponse.json({ ...table, qr_code: qrCode }, { status: 201 });
  } catch (error) {
    console.error('Create table error:', error);
    return NextResponse.json({ error: 'Failed to create table' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }
    await deleteTable(Number(id));
    return NextResponse.json({ message: 'Table deleted' });
  } catch (error) {
    console.error('Delete table error:', error);
    return NextResponse.json({ error: 'Failed to delete table' }, { status: 500 });
  }
}
