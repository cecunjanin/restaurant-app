import { createClient } from '@libsql/client';

const db = createClient({
  url: process.env.TURSO_DATABASE_URL || 'file:local.db',
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// Initialize database schema
export async function initDatabase() {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image_url TEXT,
      available INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      qr_code TEXT,
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      total REAL NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (table_id) REFERENCES tables(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      menu_item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      notes TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'kitchen',
      name TEXT NOT NULL,
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS login_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      session_token TEXT NOT NULL UNIQUE,
      logged_in_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      logged_out_at DATETIME,
      is_active INTEGER DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);
}

// Types
export interface Category {
  id: number;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface MenuItem {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  available: number;
}

export interface Table {
  id: number;
  name: string;
  qr_code: string | null;
  active: number;
}

export interface Order {
  id: number;
  table_id: number;
  status: string;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  quantity: number;
  price: number;
  notes: string | null;
}

export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: 'admin' | 'kitchen';
  name: string;
  active: number;
  created_at: string;
}

export interface LoginSession {
  id: number;
  user_id: number;
  session_token: string;
  logged_in_at: string;
  logged_out_at: string | null;
  is_active: number;
}

// Category functions
export async function getCategories(): Promise<Category[]> {
  const result = await db.execute('SELECT * FROM categories ORDER BY sort_order');
  return result.rows as unknown as Category[];
}

export async function createCategory(name: string, description?: string): Promise<Category> {
  const result = await db.execute({
    sql: 'INSERT INTO categories (name, description) VALUES (?, ?)',
    args: [name, description || null]
  });
  const category = await db.execute({
    sql: 'SELECT * FROM categories WHERE id = ?',
    args: [Number(result.lastInsertRowid)]
  });
  return category.rows[0] as unknown as Category;
}

export async function updateCategory(id: number, name: string, description?: string): Promise<Category> {
  await db.execute({
    sql: 'UPDATE categories SET name = ?, description = ? WHERE id = ?',
    args: [name, description || null, id]
  });
  const result = await db.execute({
    sql: 'SELECT * FROM categories WHERE id = ?',
    args: [id]
  });
  return result.rows[0] as unknown as Category;
}

export async function deleteCategory(id: number): Promise<void> {
  await db.execute({
    sql: 'DELETE FROM categories WHERE id = ?',
    args: [id]
  });
}

// Menu item functions
export async function getMenuItems(): Promise<MenuItem[]> {
  const result = await db.execute('SELECT * FROM menu_items ORDER BY category_id, name');
  return result.rows as unknown as MenuItem[];
}

export async function getMenuItemsByCategory(categoryId: number): Promise<MenuItem[]> {
  const result = await db.execute({
    sql: 'SELECT * FROM menu_items WHERE category_id = ? AND available = 1 ORDER BY name',
    args: [categoryId]
  });
  return result.rows as unknown as MenuItem[];
}

export async function getMenuItem(id: number): Promise<MenuItem | undefined> {
  const result = await db.execute({
    sql: 'SELECT * FROM menu_items WHERE id = ?',
    args: [id]
  });
  return result.rows[0] as unknown as MenuItem | undefined;
}

export async function createMenuItem(item: Omit<MenuItem, 'id' | 'available'>): Promise<MenuItem> {
  const result = await db.execute({
    sql: 'INSERT INTO menu_items (category_id, name, description, price, image_url) VALUES (?, ?, ?, ?, ?)',
    args: [item.category_id, item.name, item.description, item.price, item.image_url]
  });
  const menuItem = await db.execute({
    sql: 'SELECT * FROM menu_items WHERE id = ?',
    args: [Number(result.lastInsertRowid)]
  });
  return menuItem.rows[0] as unknown as MenuItem;
}

export async function updateMenuItem(id: number, item: Partial<MenuItem>): Promise<MenuItem> {
  const current = await getMenuItem(id);
  if (!current) throw new Error('Menu item not found');

  await db.execute({
    sql: 'UPDATE menu_items SET category_id = ?, name = ?, description = ?, price = ?, image_url = ?, available = ? WHERE id = ?',
    args: [
      item.category_id ?? current.category_id,
      item.name ?? current.name,
      item.description ?? current.description,
      item.price ?? current.price,
      item.image_url ?? current.image_url,
      item.available ?? current.available,
      id
    ]
  });
  const result = await db.execute({
    sql: 'SELECT * FROM menu_items WHERE id = ?',
    args: [id]
  });
  return result.rows[0] as unknown as MenuItem;
}

export async function deleteMenuItem(id: number): Promise<void> {
  await db.execute({
    sql: 'DELETE FROM menu_items WHERE id = ?',
    args: [id]
  });
}

// Table functions
export async function getTables(): Promise<Table[]> {
  const result = await db.execute('SELECT * FROM tables ORDER BY name');
  return result.rows as unknown as Table[];
}

export async function getTable(id: number): Promise<Table | undefined> {
  const result = await db.execute({
    sql: 'SELECT * FROM tables WHERE id = ?',
    args: [id]
  });
  return result.rows[0] as unknown as Table | undefined;
}

export async function getTableByName(name: string): Promise<Table | undefined> {
  const result = await db.execute({
    sql: 'SELECT * FROM tables WHERE name = ?',
    args: [name]
  });
  return result.rows[0] as unknown as Table | undefined;
}

export async function createTable(name: string): Promise<Table> {
  const result = await db.execute({
    sql: 'INSERT INTO tables (name) VALUES (?)',
    args: [name]
  });
  const table = await db.execute({
    sql: 'SELECT * FROM tables WHERE id = ?',
    args: [Number(result.lastInsertRowid)]
  });
  return table.rows[0] as unknown as Table;
}

export async function updateTableQR(id: number, qrCode: string): Promise<void> {
  await db.execute({
    sql: 'UPDATE tables SET qr_code = ? WHERE id = ?',
    args: [qrCode, id]
  });
}

export async function deleteTable(id: number): Promise<void> {
  // First delete order_items for orders associated with this table
  await db.execute({
    sql: 'DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE table_id = ?)',
    args: [id]
  });
  // Then delete orders associated with this table
  await db.execute({
    sql: 'DELETE FROM orders WHERE table_id = ?',
    args: [id]
  });
  // Finally delete the table
  await db.execute({
    sql: 'DELETE FROM tables WHERE id = ?',
    args: [id]
  });
}

// Order functions
export async function getOrders(status?: string): Promise<(Order & { table_name: string })[]> {
  if (status) {
    const result = await db.execute({
      sql: `
        SELECT orders.*, tables.name as table_name
        FROM orders
        JOIN tables ON orders.table_id = tables.id
        WHERE orders.status = ?
        ORDER BY orders.created_at DESC
      `,
      args: [status]
    });
    return result.rows as unknown as (Order & { table_name: string })[];
  }
  const result = await db.execute(`
    SELECT orders.*, tables.name as table_name
    FROM orders
    JOIN tables ON orders.table_id = tables.id
    ORDER BY orders.created_at DESC
  `);
  return result.rows as unknown as (Order & { table_name: string })[];
}

export async function getActiveOrders(): Promise<(Order & { table_name: string })[]> {
  const result = await db.execute(`
    SELECT orders.*, tables.name as table_name
    FROM orders
    JOIN tables ON orders.table_id = tables.id
    WHERE orders.status IN ('pending', 'preparing')
    ORDER BY orders.created_at ASC
  `);
  return result.rows as unknown as (Order & { table_name: string })[];
}

export async function getOrder(id: number): Promise<(Order & { table_name: string }) | undefined> {
  const result = await db.execute({
    sql: `
      SELECT orders.*, tables.name as table_name
      FROM orders
      JOIN tables ON orders.table_id = tables.id
      WHERE orders.id = ?
    `,
    args: [id]
  });
  return result.rows[0] as unknown as (Order & { table_name: string }) | undefined;
}

export async function getOrderItems(orderId: number): Promise<(OrderItem & { item_name: string })[]> {
  const result = await db.execute({
    sql: `
      SELECT order_items.*, menu_items.name as item_name
      FROM order_items
      JOIN menu_items ON order_items.menu_item_id = menu_items.id
      WHERE order_items.order_id = ?
    `,
    args: [orderId]
  });
  return result.rows as unknown as (OrderItem & { item_name: string })[];
}

export async function createOrder(
  tableId: number,
  items: { menuItemId: number; quantity: number; notes?: string }[],
  notes?: string
): Promise<Order> {
  const menuItems = await Promise.all(
    items.map(async (item) => {
      const menuItem = await getMenuItem(item.menuItemId);
      if (!menuItem) throw new Error(`Menu item ${item.menuItemId} not found`);
      return { ...item, price: menuItem.price };
    })
  );

  const total = menuItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const orderResult = await db.execute({
    sql: 'INSERT INTO orders (table_id, total, notes) VALUES (?, ?, ?)',
    args: [tableId, total, notes || null]
  });

  const orderId = Number(orderResult.lastInsertRowid);

  for (const item of menuItems) {
    await db.execute({
      sql: 'INSERT INTO order_items (order_id, menu_item_id, quantity, price, notes) VALUES (?, ?, ?, ?, ?)',
      args: [orderId, item.menuItemId, item.quantity, item.price, item.notes || null]
    });
  }

  const result = await db.execute({
    sql: 'SELECT * FROM orders WHERE id = ?',
    args: [orderId]
  });
  return result.rows[0] as unknown as Order;
}

export async function updateOrderStatus(id: number, status: string): Promise<Order> {
  await db.execute({
    sql: 'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    args: [status, id]
  });
  const result = await db.execute({
    sql: 'SELECT * FROM orders WHERE id = ?',
    args: [id]
  });
  return result.rows[0] as unknown as Order;
}

// Seed data function
export async function seedDatabase(): Promise<void> {
  await initDatabase();

  const existingCategories = await getCategories();
  if (existingCategories.length > 0) return;

  const starters = await createCategory('Predjela', 'Ukusna predjela za početak obroka');
  const mains = await createCategory('Glavna jela', 'Izdašna glavna jela');
  const desserts = await createCategory('Deserti', 'Slatki deserti za kraj');
  const drinks = await createCategory('Pića', 'Osvježavajuća pića');

  const items = [
    { category_id: starters.id, name: 'Bruschetta', description: 'Tostani hljeb sa paradajzom i bosiljkom', price: 5.99, image_url: null },
    { category_id: starters.id, name: 'Pršut i sir', description: 'Domaći pršut sa sirom', price: 8.99, image_url: null },
    { category_id: starters.id, name: 'Čorba dana', description: 'Pitajte konobara za današnju ponudu', price: 4.99, image_url: null },
    { category_id: mains.id, name: 'Grilovani losos', description: 'Svježi losos sa sezonskim povrćem', price: 22.99, image_url: null },
    { category_id: mains.id, name: 'Bečka šnicla', description: 'Klasična pohana šnicla sa prilogom', price: 18.99, image_url: null },
    { category_id: mains.id, name: 'Margherita pizza', description: 'Klasična pizza sa paradajzom, mocarelom i bosiljkom', price: 14.99, image_url: null },
    { category_id: mains.id, name: 'Ćevapi', description: '10 komada ćevapa sa lukom i kajmakom', price: 12.99, image_url: null },
    { category_id: desserts.id, name: 'Tiramisu', description: 'Klasični italijanski desert', price: 6.99, image_url: null },
    { category_id: desserts.id, name: 'Palačinke', description: 'Sa nutellom i voćem', price: 5.99, image_url: null },
    { category_id: drinks.id, name: 'Coca-Cola', description: 'Klasična kola 0.33l', price: 2.50, image_url: null },
    { category_id: drinks.id, name: 'Domaća limunada', description: 'Svježe cijeđena limunada', price: 3.50, image_url: null },
    { category_id: drinks.id, name: 'Espresso', description: 'Dupli espresso', price: 2.99, image_url: null },
  ];

  for (const item of items) {
    await createMenuItem(item);
  }
}

// Analytics functions
export async function getAnalyticsData(startDate?: string, endDate?: string): Promise<{
  orders: (Order & { table_name: string })[];
  orderItems: { item_name: string; quantity: number; revenue: number }[];
  dailyStats: { date: string; orders: number; revenue: number }[];
}> {
  let dateFilter = '';
  const args: (string | number)[] = [];

  if (startDate && endDate) {
    dateFilter = 'WHERE DATE(orders.created_at) >= ? AND DATE(orders.created_at) <= ?';
    args.push(startDate, endDate);
  }

  // Get all orders in date range
  const ordersResult = await db.execute({
    sql: `
      SELECT orders.*, tables.name as table_name
      FROM orders
      JOIN tables ON orders.table_id = tables.id
      ${dateFilter}
      ORDER BY orders.created_at DESC
    `,
    args
  });
  const orders = ordersResult.rows as unknown as (Order & { table_name: string })[];

  // Get item statistics
  const itemsResult = await db.execute({
    sql: `
      SELECT
        menu_items.name as item_name,
        SUM(order_items.quantity) as quantity,
        SUM(order_items.quantity * order_items.price) as revenue
      FROM order_items
      JOIN orders ON order_items.order_id = orders.id
      JOIN menu_items ON order_items.menu_item_id = menu_items.id
      ${dateFilter.replace('orders.created_at', 'orders.created_at')}
      GROUP BY menu_items.id, menu_items.name
      ORDER BY quantity DESC
    `,
    args
  });
  const orderItems = itemsResult.rows as unknown as { item_name: string; quantity: number; revenue: number }[];

  // Get daily statistics
  const dailyResult = await db.execute({
    sql: `
      SELECT
        DATE(created_at) as date,
        COUNT(*) as orders,
        SUM(total) as revenue
      FROM orders
      ${dateFilter.replace('orders.created_at', 'created_at')}
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `,
    args
  });
  const dailyStats = dailyResult.rows as unknown as { date: string; orders: number; revenue: number }[];

  return { orders, orderItems, dailyStats };
}

// User functions
export async function getUsers(): Promise<Omit<User, 'password_hash'>[]> {
  const result = await db.execute('SELECT id, username, role, name, active, created_at FROM users ORDER BY created_at DESC');
  return result.rows as unknown as Omit<User, 'password_hash'>[];
}

export async function getUserById(id: number): Promise<User | undefined> {
  const result = await db.execute({
    sql: 'SELECT * FROM users WHERE id = ?',
    args: [id]
  });
  return result.rows[0] as unknown as User | undefined;
}

export async function getUserByUsername(username: string): Promise<User | undefined> {
  const result = await db.execute({
    sql: 'SELECT * FROM users WHERE username = ?',
    args: [username]
  });
  return result.rows[0] as unknown as User | undefined;
}

export async function createUser(username: string, passwordHash: string, role: 'admin' | 'kitchen', name: string): Promise<User> {
  const result = await db.execute({
    sql: 'INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)',
    args: [username, passwordHash, role, name]
  });
  const user = await db.execute({
    sql: 'SELECT * FROM users WHERE id = ?',
    args: [Number(result.lastInsertRowid)]
  });
  return user.rows[0] as unknown as User;
}

export async function updateUser(id: number, data: { name?: string; role?: 'admin' | 'kitchen'; active?: number; password_hash?: string }): Promise<void> {
  const updates: string[] = [];
  const args: (string | number)[] = [];

  if (data.name !== undefined) {
    updates.push('name = ?');
    args.push(data.name);
  }
  if (data.role !== undefined) {
    updates.push('role = ?');
    args.push(data.role);
  }
  if (data.active !== undefined) {
    updates.push('active = ?');
    args.push(data.active);
  }
  if (data.password_hash !== undefined) {
    updates.push('password_hash = ?');
    args.push(data.password_hash);
  }

  if (updates.length > 0) {
    args.push(id);
    await db.execute({
      sql: `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      args
    });
  }
}

export async function deleteUser(id: number): Promise<void> {
  // First invalidate all sessions
  await db.execute({
    sql: 'UPDATE login_sessions SET is_active = 0, logged_out_at = CURRENT_TIMESTAMP WHERE user_id = ?',
    args: [id]
  });
  // Then delete the user
  await db.execute({
    sql: 'DELETE FROM users WHERE id = ?',
    args: [id]
  });
}

// Session functions
export async function createSession(userId: number, sessionToken: string): Promise<LoginSession> {
  const result = await db.execute({
    sql: 'INSERT INTO login_sessions (user_id, session_token) VALUES (?, ?)',
    args: [userId, sessionToken]
  });
  const session = await db.execute({
    sql: 'SELECT * FROM login_sessions WHERE id = ?',
    args: [Number(result.lastInsertRowid)]
  });
  return session.rows[0] as unknown as LoginSession;
}

export async function getSessionByToken(token: string): Promise<(LoginSession & { username: string; role: string; name: string }) | undefined> {
  const result = await db.execute({
    sql: `
      SELECT login_sessions.*, users.username, users.role, users.name
      FROM login_sessions
      JOIN users ON login_sessions.user_id = users.id
      WHERE login_sessions.session_token = ? AND login_sessions.is_active = 1 AND users.active = 1
    `,
    args: [token]
  });
  return result.rows[0] as unknown as (LoginSession & { username: string; role: string; name: string }) | undefined;
}

export async function invalidateSession(token: string): Promise<void> {
  await db.execute({
    sql: 'UPDATE login_sessions SET is_active = 0, logged_out_at = CURRENT_TIMESTAMP WHERE session_token = ?',
    args: [token]
  });
}

export async function invalidateUserSessions(userId: number): Promise<void> {
  await db.execute({
    sql: 'UPDATE login_sessions SET is_active = 0, logged_out_at = CURRENT_TIMESTAMP WHERE user_id = ? AND is_active = 1',
    args: [userId]
  });
}

export async function getActiveSessions(): Promise<(LoginSession & { username: string; name: string; role: string })[]> {
  const result = await db.execute(`
    SELECT login_sessions.*, users.username, users.name, users.role
    FROM login_sessions
    JOIN users ON login_sessions.user_id = users.id
    WHERE login_sessions.is_active = 1
    ORDER BY login_sessions.logged_in_at DESC
  `);
  return result.rows as unknown as (LoginSession & { username: string; name: string; role: string })[];
}

export async function getLoginHistory(startDate?: string, endDate?: string): Promise<(LoginSession & { username: string; name: string; role: string })[]> {
  let dateFilter = '';
  const args: string[] = [];

  if (startDate && endDate) {
    dateFilter = 'WHERE DATE(login_sessions.logged_in_at) >= ? AND DATE(login_sessions.logged_in_at) <= ?';
    args.push(startDate, endDate);
  }

  const result = await db.execute({
    sql: `
      SELECT login_sessions.*, users.username, users.name, users.role
      FROM login_sessions
      JOIN users ON login_sessions.user_id = users.id
      ${dateFilter}
      ORDER BY login_sessions.logged_in_at DESC
    `,
    args
  });
  return result.rows as unknown as (LoginSession & { username: string; name: string; role: string })[];
}

// Seed admin user
export async function seedAdminUser(): Promise<void> {
  const existingAdmin = await getUserByUsername('admin');
  if (!existingAdmin) {
    // Simple hash for demo - in production use bcrypt
    const simpleHash = Buffer.from('admin123').toString('base64');
    await createUser('admin', simpleHash, 'admin', 'Administrator');
  }
}

export default db;
