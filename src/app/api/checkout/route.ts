import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getMenuItem, createOrder } from '@/lib/db';

// Initialize Stripe lazily to avoid build-time errors
function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY || '', {
    apiVersion: '2025-12-15.clover',
  });
}

export async function POST(request: NextRequest) {
  try {
    const { tableId, items, baseUrl } = await request.json();

    if (!tableId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'tableId and items are required' }, { status: 400 });
    }

    const stripe = getStripe();

    // Get menu item details and create line items for Stripe
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    const orderItems: { menuItemId: number; quantity: number }[] = [];

    for (const item of items) {
      const menuItem = await getMenuItem(item.menuItemId);
      if (!menuItem) {
        return NextResponse.json({ error: `Menu item ${item.menuItemId} not found` }, { status: 400 });
      }

      lineItems.push({
        price_data: {
          currency: 'eur',
          product_data: {
            name: menuItem.name,
            description: menuItem.description || undefined,
          },
          unit_amount: Math.round(menuItem.price * 100), // Stripe uses cents
        },
        quantity: item.quantity,
      });

      orderItems.push({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
      });
    }

    // Create the order first (with pending payment status)
    const order = await createOrder(tableId, orderItems);

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${baseUrl}/table/${tableId}?success=true&order=${order.id}`,
      cancel_url: `${baseUrl}/table/${tableId}?canceled=true`,
      metadata: {
        orderId: order.id.toString(),
        tableId: tableId.toString(),
      },
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      orderId: order.id
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 });
  }
}
