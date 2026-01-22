import { NextRequest, NextResponse } from 'next/server';
import { getCategories, createCategory, getMenuItemsByCategory } from '@/lib/db';

export async function GET() {
  try {
    const categories = await getCategories();
    const categoriesWithItems = await Promise.all(
      categories.map(async (category) => ({
        ...category,
        items: await getMenuItemsByCategory(category.id)
      }))
    );
    return NextResponse.json(categoriesWithItems);
  } catch (error) {
    console.error('Categories error:', error);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, description } = await request.json();
    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    const category = await createCategory(name, description);
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Create category error:', error);
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}
