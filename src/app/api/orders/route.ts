import { NextRequest, NextResponse } from 'next/server';
import { getOrders, getActiveOrders, getOrder, getOrderItems, createOrder, updateOrderStatus } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const active = searchParams.get('active');
    const id = searchParams.get('id');

    if (id) {
      const order = await getOrder(Number(id));
      if (!order) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      const items = await getOrderItems(Number(id));
      return NextResponse.json({ ...order, items });
    }

    if (active === 'true') {
      const orders = await getActiveOrders();
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => ({
          ...order,
          items: await getOrderItems(order.id)
        }))
      );
      return NextResponse.json(ordersWithItems);
    }

    const orders = await getOrders(status || undefined);
    return NextResponse.json(orders);
  } catch (error) {
    console.error('Orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { tableId, items, notes } = await request.json();
    if (!tableId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'tableId and items are required' }, { status: 400 });
    }
    const order = await createOrder(tableId, items, notes);
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, status } = await request.json();
    if (!id || !status) {
      return NextResponse.json({ error: 'ID and status are required' }, { status: 400 });
    }
    const validStatuses = ['pending', 'preparing', 'ready', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    const order = await updateOrderStatus(id, status);
    return NextResponse.json(order);
  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}
