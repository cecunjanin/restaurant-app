'use client';

import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { useRouter } from 'next/navigation';
import LanguageSwitcher from '@/components/LanguageSwitcher';

interface MenuItem {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  available: number;
}

interface Category {
  id: number;
  name: string;
  description: string | null;
  items: MenuItem[];
}

interface Table {
  id: number;
  name: string;
  qr_code: string | null;
  active: number;
}

interface AnalyticsData {
  orders: { id: number; total: number; created_at: string; status: string; table_name: string }[];
  orderItems: { item_name: string; quantity: number; revenue: number }[];
  dailyStats: { date: string; orders: number; revenue: number }[];
}

interface User {
  id: number;
  username: string;
  name: string;
  role: 'admin' | 'kitchen';
  active: number;
  created_at: string;
}

interface Session {
  id: number;
  user_id: number;
  session_token: string;
  logged_in_at: string;
  logged_out_at: string | null;
  is_active: number;
  username: string;
  name: string;
  role: string;
}

type Tab = 'menu' | 'tables' | 'analytics' | 'users' | 'sessions';
type DateRange = 'today' | 'week' | 'month' | 'year' | 'all' | 'custom';

export default function AdminPanel() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('menu');
  const [categories, setCategories] = useState<Category[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);
  const [showTableForm, setShowTableForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const [categoryName, setCategoryName] = useState('');
  const [categoryDesc, setCategoryDesc] = useState('');

  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState('');

  const [tableName, setTableName] = useState('');

  // Analytics state
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>('month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Users state
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'kitchen'>('kitchen');

  // Sessions state
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [loginHistory, setLoginHistory] = useState<Session[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionDateRange, setSessionDateRange] = useState<DateRange>('week');
  const [sessionStartDate, setSessionStartDate] = useState('');
  const [sessionEndDate, setSessionEndDate] = useState('');

  // Redirect if not authenticated or not admin
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace('/login');
      } else if (user.role !== 'admin') {
        router.replace('/kitchen');
      }
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') {
      fetchData();
    }
  }, [authLoading, user]);

  useEffect(() => {
    if (activeTab === 'analytics' && user?.role === 'admin') {
      fetchAnalytics();
    }
  }, [activeTab, dateRange, user]);

  useEffect(() => {
    if (activeTab === 'users' && user?.role === 'admin') {
      fetchUsers();
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (activeTab === 'sessions' && user?.role === 'admin') {
      fetchSessions();
    }
  }, [activeTab, sessionDateRange, user]);

  // Refresh active sessions every 30 seconds
  useEffect(() => {
    if (activeTab === 'sessions' && user?.role === 'admin') {
      const interval = setInterval(fetchSessions, 30000);
      return () => clearInterval(interval);
    }
  }, [activeTab, user]);

  const getDateRange = (): { startDate: string; endDate: string } | null => {
    const today = new Date();
    const endDate = today.toISOString().split('T')[0];
    let startDate = '';

    switch (dateRange) {
      case 'today':
        startDate = endDate;
        break;
      case 'week':
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);
        startDate = weekAgo.toISOString().split('T')[0];
        break;
      case 'month':
        const monthAgo = new Date(today);
        monthAgo.setMonth(today.getMonth() - 1);
        startDate = monthAgo.toISOString().split('T')[0];
        break;
      case 'year':
        const yearAgo = new Date(today);
        yearAgo.setFullYear(today.getFullYear() - 1);
        startDate = yearAgo.toISOString().split('T')[0];
        break;
      case 'all':
        return null;
      case 'custom':
        if (customStartDate && customEndDate) {
          return { startDate: customStartDate, endDate: customEndDate };
        }
        return null;
    }
    return { startDate, endDate };
  };

  const getSessionDateRange = (): { startDate: string; endDate: string } | null => {
    const today = new Date();
    const endDate = today.toISOString().split('T')[0];
    let startDate = '';

    switch (sessionDateRange) {
      case 'today':
        startDate = endDate;
        break;
      case 'week':
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);
        startDate = weekAgo.toISOString().split('T')[0];
        break;
      case 'month':
        const monthAgo = new Date(today);
        monthAgo.setMonth(today.getMonth() - 1);
        startDate = monthAgo.toISOString().split('T')[0];
        break;
      case 'all':
        return null;
      default:
        return null;
    }
    return { startDate, endDate };
  };

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const range = getDateRange();
      let url = '/api/analytics';
      if (range) {
        url += `?startDate=${range.startDate}&endDate=${range.endDate}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      setAnalyticsData(data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchSessions = async () => {
    setSessionsLoading(true);
    try {
      // Fetch active sessions
      const activeRes = await fetch('/api/sessions?type=active');
      if (activeRes.ok) {
        const activeData = await activeRes.json();
        setActiveSessions(activeData);
      }

      // Fetch login history
      const range = getSessionDateRange();
      let historyUrl = '/api/sessions?type=history';
      if (range) {
        historyUrl += `&startDate=${range.startDate}&endDate=${range.endDate}`;
      }
      const historyRes = await fetch(historyUrl);
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        setLoginHistory(historyData);
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
    } finally {
      setSessionsLoading(false);
    }
  };

  const stats = useMemo(() => {
    if (!analyticsData) return { totalOrders: 0, totalRevenue: 0, avgOrderValue: 0 };
    const totalOrders = analyticsData.orders.length;
    const totalRevenue = analyticsData.orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    return { totalOrders, totalRevenue, avgOrderValue };
  }, [analyticsData]);

  const fetchData = async () => {
    try {
      await fetch('/api/seed', { method: 'POST' });

      const [categoriesRes, tablesRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/tables')
      ]);
      const categoriesData = await categoriesRes.json();
      const tablesData = await tablesRes.json();
      setCategories(categoriesData);
      setTables(tablesData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addCategory = async () => {
    if (!categoryName) return;
    await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: categoryName, description: categoryDesc })
    });
    setCategoryName('');
    setCategoryDesc('');
    setShowCategoryForm(false);
    fetchData();
  };

  const addOrUpdateItem = async () => {
    if (!itemName || !itemPrice || !itemCategoryId) return;

    if (editingItem) {
      await fetch('/api/menu', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem.id,
          name: itemName,
          description: itemDesc,
          price: parseFloat(itemPrice),
          category_id: parseInt(itemCategoryId)
        })
      });
    } else {
      await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: itemName,
          description: itemDesc,
          price: parseFloat(itemPrice),
          category_id: parseInt(itemCategoryId)
        })
      });
    }

    resetItemForm();
    fetchData();
  };

  const editItem = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemDesc(item.description || '');
    setItemPrice(item.price.toString());
    setItemCategoryId(item.category_id.toString());
    setShowItemForm(true);
  };

  const deleteItem = async (id: number) => {
    if (!confirm(t('confirmDelete'))) return;
    await fetch(`/api/menu?id=${id}`, { method: 'DELETE' });
    fetchData();
  };

  const resetItemForm = () => {
    setItemName('');
    setItemDesc('');
    setItemPrice('');
    setItemCategoryId('');
    setEditingItem(null);
    setShowItemForm(false);
  };

  const addTable = async () => {
    if (!tableName) return;
    const baseUrl = window.location.origin;
    await fetch('/api/tables', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: tableName, baseUrl })
    });
    setTableName('');
    setShowTableForm(false);
    fetchData();
  };

  const deleteTable = async (id: number) => {
    if (!confirm(t('confirmDelete'))) return;
    await fetch(`/api/tables?id=${id}`, { method: 'DELETE' });
    fetchData();
  };

  const downloadQR = (table: Table) => {
    if (!table.qr_code) return;
    const link = document.createElement('a');
    link.download = `${table.name.replace(/\s+/g, '-')}-qr.png`;
    link.href = table.qr_code;
    link.click();
  };

  // User management functions
  const addOrUpdateUser = async () => {
    if (!newName || (!editingUser && (!newUsername || !newPassword))) return;

    if (editingUser) {
      await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingUser.id,
          name: newName,
          role: newRole,
          password: newPassword || undefined
        })
      });
    } else {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newUsername,
          password: newPassword,
          name: newName,
          role: newRole
        })
      });
    }

    resetUserForm();
    fetchUsers();
  };

  const editUser = (user: User) => {
    setEditingUser(user);
    setNewUsername(user.username);
    setNewName(user.name);
    setNewRole(user.role);
    setNewPassword('');
    setShowUserForm(true);
  };

  const toggleUserActive = async (user: User) => {
    await fetch('/api/users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: user.id,
        active: user.active === 1 ? 0 : 1
      })
    });
    fetchUsers();
  };

  const deleteUser = async (id: number) => {
    if (!confirm(t('confirmDelete'))) return;
    await fetch(`/api/users?id=${id}`, { method: 'DELETE' });
    fetchUsers();
  };

  const resetUserForm = () => {
    setNewUsername('');
    setNewPassword('');
    setNewName('');
    setNewRole('kitchen');
    setEditingUser(null);
    setShowUserForm(false);
  };

  const kickSession = async (token: string) => {
    if (!confirm('Are you sure you want to end this session?')) return;
    await fetch(`/api/sessions?token=${encodeURIComponent(token)}`, { method: 'DELETE' });
    fetchSessions();
  };

  // Show loading spinner while checking auth or if not authorized (redirect will happen)
  if (authLoading || !user || user.role !== 'admin' || isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">{t('adminTitle')}</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                {user.name} ({user.role})
              </span>
              <LanguageSwitcher variant="dark" />
              <a
                href="/kitchen"
                className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition"
              >
                {t('kitchenDashboard')}
              </a>
              <button
                onClick={logout}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition"
              >
                {t('logout')}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-4 flex gap-4 border-b overflow-x-auto">
            <button
              onClick={() => setActiveTab('menu')}
              className={`pb-2 px-2 font-semibold transition whitespace-nowrap ${
                activeTab === 'menu'
                  ? 'border-b-2 border-orange-500 text-orange-500'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('menuManagement')}
            </button>
            <button
              onClick={() => setActiveTab('tables')}
              className={`pb-2 px-2 font-semibold transition whitespace-nowrap ${
                activeTab === 'tables'
                  ? 'border-b-2 border-orange-500 text-orange-500'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('tablesAndQR')}
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`pb-2 px-2 font-semibold transition whitespace-nowrap ${
                activeTab === 'analytics'
                  ? 'border-b-2 border-orange-500 text-orange-500'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('analytics')}
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`pb-2 px-2 font-semibold transition whitespace-nowrap ${
                activeTab === 'users'
                  ? 'border-b-2 border-orange-500 text-orange-500'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('userManagement')}
            </button>
            <button
              onClick={() => setActiveTab('sessions')}
              className={`pb-2 px-2 font-semibold transition whitespace-nowrap ${
                activeTab === 'sessions'
                  ? 'border-b-2 border-orange-500 text-orange-500'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('sessions')}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Menu Tab */}
        {activeTab === 'menu' && (
          <div>
            <div className="flex gap-4 mb-6">
              <button
                onClick={() => setShowCategoryForm(true)}
                className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition"
              >
                {t('addCategory')}
              </button>
              <button
                onClick={() => setShowItemForm(true)}
                className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition"
              >
                {t('addMenuItem')}
              </button>
            </div>

            {/* Categories & Items */}
            <div className="space-y-6">
              {categories.map(category => (
                <div key={category.id} className="bg-white rounded-xl shadow overflow-hidden">
                  <div className="bg-gray-800 text-white p-4">
                    <h2 className="text-lg font-bold">{category.name}</h2>
                    {category.description && (
                      <p className="text-gray-300 text-sm">{category.description}</p>
                    )}
                  </div>
                  <div className="divide-y">
                    {category.items.length === 0 ? (
                      <div className="p-4 text-gray-500 text-center">{t('noItemsInCategory')}</div>
                    ) : (
                      category.items.map(item => (
                        <div key={item.id} className="p-4 flex justify-between items-center">
                          <div>
                            <h3 className="font-semibold text-gray-900">{item.name}</h3>
                            {item.description && (
                              <p className="text-gray-500 text-sm">{item.description}</p>
                            )}
                            <p className="text-orange-500 font-bold mt-1">€{item.price.toFixed(2)}</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => editItem(item)}
                              className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
                            >
                              {t('edit')}
                            </button>
                            <button
                              onClick={() => deleteItem(item.id)}
                              className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition"
                            >
                              {t('delete')}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tables Tab */}
        {activeTab === 'tables' && (
          <div>
            <button
              onClick={() => setShowTableForm(true)}
              className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition mb-6"
            >
              {t('addTable')}
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {tables.map(table => (
                <div key={table.id} className="bg-white rounded-xl shadow overflow-hidden">
                  <div className="p-4 bg-gray-800 text-white">
                    <h3 className="font-bold text-lg">{table.name}</h3>
                    <p className="text-gray-400 text-sm">ID: {table.id}</p>
                  </div>
                  <div className="p-4">
                    {table.qr_code ? (
                      <img
                        src={table.qr_code}
                        alt={`QR Code for ${table.name}`}
                        className="w-full aspect-square object-contain mb-4"
                      />
                    ) : (
                      <div className="w-full aspect-square bg-gray-100 flex items-center justify-center mb-4">
                        <span className="text-gray-400">No QR Code</span>
                      </div>
                    )}
                    <p className="text-sm text-gray-500 mb-4 text-center break-all">
                      {window.location.origin}/table/{table.id}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => downloadQR(table)}
                        className="flex-1 px-3 py-2 bg-green-100 text-green-700 rounded hover:bg-green-200 transition text-sm"
                      >
                        {t('download')}
                      </button>
                      <button
                        onClick={() => deleteTable(table.id)}
                        className="px-3 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 transition text-sm"
                      >
                        {t('delete')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div>
            {/* Date Range Filters */}
            <div className="bg-white rounded-xl shadow p-4 mb-6">
              <div className="flex flex-wrap gap-2 items-center">
                <span className="font-semibold text-gray-700 mr-2">{t('date')}:</span>
                {(['today', 'week', 'month', 'year', 'all'] as DateRange[]).map((range) => (
                  <button
                    key={range}
                    onClick={() => setDateRange(range)}
                    className={`px-4 py-2 rounded-lg transition ${
                      dateRange === range
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {range === 'today' && t('today')}
                    {range === 'week' && t('thisWeek')}
                    {range === 'month' && t('thisMonth')}
                    {range === 'year' && t('thisYear')}
                    {range === 'all' && t('allTime')}
                  </button>
                ))}
                <button
                  onClick={() => setDateRange('custom')}
                  className={`px-4 py-2 rounded-lg transition ${
                    dateRange === 'custom'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {t('customRange')}
                </button>
              </div>
              {dateRange === 'custom' && (
                <div className="flex flex-wrap gap-4 mt-4 items-end">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">{t('from')}</label>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="border rounded-lg p-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">{t('to')}</label>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="border rounded-lg p-2"
                    />
                  </div>
                  <button
                    onClick={fetchAnalytics}
                    className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
                  >
                    {t('apply')}
                  </button>
                </div>
              )}
            </div>

            {analyticsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
              </div>
            ) : (
              <>
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="bg-white rounded-xl shadow p-6">
                    <div className="text-gray-500 text-sm mb-1">{t('totalOrders')}</div>
                    <div className="text-3xl font-bold text-gray-900">{stats.totalOrders}</div>
                  </div>
                  <div className="bg-white rounded-xl shadow p-6">
                    <div className="text-gray-500 text-sm mb-1">{t('totalRevenue')}</div>
                    <div className="text-3xl font-bold text-green-600">€{stats.totalRevenue.toFixed(2)}</div>
                  </div>
                  <div className="bg-white rounded-xl shadow p-6">
                    <div className="text-gray-500 text-sm mb-1">{t('avgOrderValue')}</div>
                    <div className="text-3xl font-bold text-blue-600">€{stats.avgOrderValue.toFixed(2)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top Selling Items */}
                  <div className="bg-white rounded-xl shadow overflow-hidden">
                    <div className="bg-gray-800 text-white p-4">
                      <h2 className="text-lg font-bold">{t('topItems')}</h2>
                    </div>
                    <div className="p-4">
                      {analyticsData?.orderItems && analyticsData.orderItems.length > 0 ? (
                        <div className="space-y-3 mb-4">
                          {analyticsData.orderItems.slice(0, 10).map((item, index) => {
                            const maxQty = Math.max(...analyticsData.orderItems.map(i => Number(i.quantity)));
                            const percentage = (Number(item.quantity) / maxQty) * 100;
                            return (
                              <div key={index}>
                                <div className="flex justify-between text-sm mb-1">
                                  <span className="font-medium text-gray-900">{item.item_name}</span>
                                  <span className="text-gray-600">{item.quantity}x · €{Number(item.revenue).toFixed(2)}</span>
                                </div>
                                <div className="h-6 bg-gray-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-orange-400 to-orange-600 rounded-full transition-all duration-500"
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center text-gray-500 py-8">{t('noData')}</div>
                      )}
                    </div>
                  </div>

                  {/* Revenue Over Time */}
                  <div className="bg-white rounded-xl shadow overflow-hidden">
                    <div className="bg-gray-800 text-white p-4">
                      <h2 className="text-lg font-bold">{t('revenueOverTime')}</h2>
                    </div>
                    <div className="p-4">
                      {analyticsData?.dailyStats && analyticsData.dailyStats.length > 0 ? (
                        <>
                          <div className="relative h-48 mb-4">
                            <svg viewBox="0 0 400 150" className="w-full h-full">
                              {(() => {
                                const data = [...analyticsData.dailyStats].reverse().slice(-14);
                                if (data.length === 0) return null;
                                const maxRevenue = Math.max(...data.map(d => Number(d.revenue)));
                                const points = data.map((d, i) => {
                                  const x = (i / (data.length - 1 || 1)) * 380 + 10;
                                  const y = 140 - (Number(d.revenue) / (maxRevenue || 1)) * 120;
                                  return `${x},${y}`;
                                }).join(' ');
                                const areaPoints = `10,140 ${points} ${10 + (data.length - 1) * (380 / (data.length - 1 || 1))},140`;
                                return (
                                  <>
                                    <defs>
                                      <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor="#f97316" stopOpacity="0.3" />
                                        <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                                      </linearGradient>
                                    </defs>
                                    <polygon points={areaPoints} fill="url(#gradient)" />
                                    <polyline
                                      points={points}
                                      fill="none"
                                      stroke="#f97316"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                    {data.map((d, i) => {
                                      const x = (i / (data.length - 1 || 1)) * 380 + 10;
                                      const y = 140 - (Number(d.revenue) / (maxRevenue || 1)) * 120;
                                      return (
                                        <circle
                                          key={i}
                                          cx={x}
                                          cy={y}
                                          r="4"
                                          fill="#fff"
                                          stroke="#f97316"
                                          strokeWidth="2"
                                        />
                                      );
                                    })}
                                  </>
                                );
                              })()}
                            </svg>
                          </div>
                          <div className="max-h-40 overflow-y-auto">
                            <table className="w-full text-sm">
                              <thead className="sticky top-0 bg-gray-50">
                                <tr>
                                  <th className="text-left p-2 font-semibold text-gray-600">{t('date')}</th>
                                  <th className="text-right p-2 font-semibold text-gray-600">{t('orders')}</th>
                                  <th className="text-right p-2 font-semibold text-gray-600">{t('revenue')}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {analyticsData.dailyStats.slice(0, 14).map((day, index) => (
                                  <tr key={index} className="border-t">
                                    <td className="p-2 text-gray-900">{day.date}</td>
                                    <td className="p-2 text-right text-gray-600">{day.orders}</td>
                                    <td className="p-2 text-right text-green-600 font-medium">€{Number(day.revenue).toFixed(2)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-gray-500 py-8">{t('noData')}</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Orders Table */}
                <div className="bg-white rounded-xl shadow overflow-hidden mt-6">
                  <div className="bg-gray-800 text-white p-4">
                    <h2 className="text-lg font-bold">{t('orders')} ({analyticsData?.orders?.length || 0})</h2>
                  </div>
                  <div className="overflow-x-auto">
                    {analyticsData?.orders && analyticsData.orders.length > 0 ? (
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="text-left p-3 font-semibold text-gray-600">ID</th>
                            <th className="text-left p-3 font-semibold text-gray-600">{t('table')}</th>
                            <th className="text-left p-3 font-semibold text-gray-600">{t('date')}</th>
                            <th className="text-right p-3 font-semibold text-gray-600">{t('total')}</th>
                            <th className="text-center p-3 font-semibold text-gray-600">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analyticsData.orders.slice(0, 50).map((order) => (
                            <tr key={order.id} className="border-t hover:bg-gray-50">
                              <td className="p-3 text-gray-900">#{order.id}</td>
                              <td className="p-3 text-gray-600">{order.table_name}</td>
                              <td className="p-3 text-gray-600">{new Date(order.created_at).toLocaleString()}</td>
                              <td className="p-3 text-right text-green-600 font-medium">€{(order.total || 0).toFixed(2)}</td>
                              <td className="p-3 text-center">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                                  order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                                  order.status === 'preparing' ? 'bg-blue-100 text-blue-700' :
                                  'bg-yellow-100 text-yellow-700'
                                }`}>
                                  {t(order.status as 'pending' | 'preparing' | 'ready' | 'cancelled')}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="text-center text-gray-500 py-8">{t('noData')}</div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div>
            <button
              onClick={() => setShowUserForm(true)}
              className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition mb-6"
            >
              {t('addUser')}
            </button>

            {usersLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('username')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('name')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('role')}</th>
                        <th className="text-center p-3 font-semibold text-gray-600">{t('status')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('createdAt')}</th>
                        <th className="text-right p-3 font-semibold text-gray-600"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((userItem) => (
                        <tr key={userItem.id} className="border-t hover:bg-gray-50">
                          <td className="p-3 text-gray-900 font-medium">{userItem.username}</td>
                          <td className="p-3 text-gray-600">{userItem.name}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              userItem.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {t(userItem.role)}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              userItem.active === 1 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {userItem.active === 1 ? t('active') : t('inactive')}
                            </span>
                          </td>
                          <td className="p-3 text-gray-600">{new Date(userItem.created_at).toLocaleDateString()}</td>
                          <td className="p-3 text-right">
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => editUser(userItem)}
                                className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
                              >
                                {t('edit')}
                              </button>
                              <button
                                onClick={() => toggleUserActive(userItem)}
                                className={`px-3 py-1 rounded transition ${
                                  userItem.active === 1
                                    ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                                }`}
                              >
                                {userItem.active === 1 ? t('deactivate') : t('activate')}
                              </button>
                              {userItem.username !== 'admin' && (
                                <button
                                  onClick={() => deleteUser(userItem.id)}
                                  className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition"
                                >
                                  {t('delete')}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Sessions Tab */}
        {activeTab === 'sessions' && (
          <div className="space-y-6">
            {/* Active Sessions */}
            <div className="bg-white rounded-xl shadow overflow-hidden">
              <div className="bg-green-600 text-white p-4 flex justify-between items-center">
                <h2 className="text-lg font-bold">{t('activeSessions')} ({activeSessions.length})</h2>
                <span className="flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                  </span>
                  {t('live')}
                </span>
              </div>
              <div className="overflow-x-auto">
                {activeSessions.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('username')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('name')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('role')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('loggedInAt')}</th>
                        <th className="text-right p-3 font-semibold text-gray-600"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeSessions.map((session) => (
                        <tr key={session.id} className="border-t hover:bg-gray-50">
                          <td className="p-3 text-gray-900 font-medium">{session.username}</td>
                          <td className="p-3 text-gray-600">{session.name}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              session.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {session.role}
                            </span>
                          </td>
                          <td className="p-3 text-gray-600">{new Date(session.logged_in_at).toLocaleString()}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => kickSession(session.session_token)}
                              className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition"
                            >
                              {t('kickUser')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center text-gray-500 py-8">{t('noActiveSessions')}</div>
                )}
              </div>
            </div>

            {/* Login History */}
            <div className="bg-white rounded-xl shadow overflow-hidden">
              <div className="bg-gray-800 text-white p-4">
                <h2 className="text-lg font-bold">{t('loginHistory')}</h2>
              </div>
              <div className="p-4 border-b">
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="font-semibold text-gray-700 mr-2">{t('date')}:</span>
                  {(['today', 'week', 'month', 'all'] as DateRange[]).map((range) => (
                    <button
                      key={range}
                      onClick={() => setSessionDateRange(range)}
                      className={`px-4 py-2 rounded-lg transition ${
                        sessionDateRange === range
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {range === 'today' && t('today')}
                      {range === 'week' && t('thisWeek')}
                      {range === 'month' && t('thisMonth')}
                      {range === 'all' && t('allTime')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                {sessionsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
                  </div>
                ) : loginHistory.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('username')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('name')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('role')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('loggedInAt')}</th>
                        <th className="text-left p-3 font-semibold text-gray-600">{t('loggedOutAt')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loginHistory.map((session) => (
                        <tr key={session.id} className="border-t hover:bg-gray-50">
                          <td className="p-3 text-gray-900 font-medium">{session.username}</td>
                          <td className="p-3 text-gray-600">{session.name}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              session.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {session.role}
                            </span>
                          </td>
                          <td className="p-3 text-gray-600">{new Date(session.logged_in_at).toLocaleString()}</td>
                          <td className="p-3 text-gray-600">
                            {session.logged_out_at
                              ? new Date(session.logged_out_at).toLocaleString()
                              : <span className="text-green-600 font-medium">{t('stillLoggedIn')}</span>
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center text-gray-500 py-8">{t('noLoginHistory')}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Category Form Modal */}
      {showCategoryForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">{t('addCategory')}</h2>
            <input
              type="text"
              placeholder={t('categoryName')}
              value={categoryName}
              onChange={e => setCategoryName(e.target.value)}
              className="w-full border rounded-lg p-3 mb-3"
            />
            <input
              type="text"
              placeholder={t('description')}
              value={categoryDesc}
              onChange={e => setCategoryDesc(e.target.value)}
              className="w-full border rounded-lg p-3 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowCategoryForm(false)}
                className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
              >
                {t('cancel')}
              </button>
              <button
                onClick={addCategory}
                className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
              >
                {t('add')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Menu Item Form Modal */}
      {showItemForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">
              {editingItem ? t('editMenuItem') : t('addMenuItemTitle')}
            </h2>
            <input
              type="text"
              placeholder={t('itemName')}
              value={itemName}
              onChange={e => setItemName(e.target.value)}
              className="w-full border rounded-lg p-3 mb-3"
            />
            <input
              type="text"
              placeholder={t('description')}
              value={itemDesc}
              onChange={e => setItemDesc(e.target.value)}
              className="w-full border rounded-lg p-3 mb-3"
            />
            <input
              type="number"
              placeholder={t('price')}
              value={itemPrice}
              onChange={e => setItemPrice(e.target.value)}
              className="w-full border rounded-lg p-3 mb-3"
              step="0.01"
            />
            <select
              value={itemCategoryId}
              onChange={e => setItemCategoryId(e.target.value)}
              className="w-full border rounded-lg p-3 mb-4"
            >
              <option value="">{t('selectCategory')}</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <div className="flex gap-3">
              <button
                onClick={resetItemForm}
                className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
              >
                {t('cancel')}
              </button>
              <button
                onClick={addOrUpdateItem}
                className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
              >
                {editingItem ? t('update') : t('add')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table Form Modal */}
      {showTableForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">{t('addTable')}</h2>
            <input
              type="text"
              placeholder={t('tableName')}
              value={tableName}
              onChange={e => setTableName(e.target.value)}
              className="w-full border rounded-lg p-3 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowTableForm(false)}
                className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
              >
                {t('cancel')}
              </button>
              <button
                onClick={addTable}
                className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
              >
                {t('addAndGenerateQR')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Form Modal */}
      {showUserForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">
              {editingUser ? t('editUser') : t('addUser')}
            </h2>
            {!editingUser && (
              <input
                type="text"
                placeholder={t('username')}
                value={newUsername}
                onChange={e => setNewUsername(e.target.value)}
                className="w-full border rounded-lg p-3 mb-3"
              />
            )}
            <input
              type="text"
              placeholder={t('name')}
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="w-full border rounded-lg p-3 mb-3"
            />
            <input
              type="password"
              placeholder={editingUser ? (t('newPassword') || 'New password (optional)') : (t('password') || 'Password')}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              className="w-full border rounded-lg p-3 mb-3"
            />
            <select
              value={newRole}
              onChange={e => setNewRole(e.target.value as 'admin' | 'kitchen')}
              className="w-full border rounded-lg p-3 mb-4"
            >
              <option value="kitchen">{t('kitchen')}</option>
              <option value="admin">{t('admin')}</option>
            </select>
            <div className="flex gap-3">
              <button
                onClick={resetUserForm}
                className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
              >
                {t('cancel')}
              </button>
              <button
                onClick={addOrUpdateUser}
                className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
              >
                {editingUser ? t('update') : t('add')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
