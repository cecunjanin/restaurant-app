'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/lib/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';

interface OrderItem {
  id: number;
  item_name: string;
  quantity: number;
  price: number;
  notes: string | null;
}

interface Order {
  id: number;
  table_name: string;
  status: string;
  total: number;
  notes: string | null;
  created_at: string;
  items: OrderItem[];
}

export default function KitchenDashboard() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      fetchOrders();
      const interval = setInterval(fetchOrders, 5000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders?active=true');
      const data = await res.json();
      setOrders(data);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStatus = async (orderId: number, status: string) => {
    try {
      await fetch('/api/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status })
      });
      fetchOrders();
    } catch (error) {
      console.error('Failed to update order:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'preparing':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'ready':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const getTimeSince = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000 / 60);
    if (diff < 1) return t('justNow');
    if (diff === 1) return `1 ${t('minAgo')}`;
    return `${diff} ${t('minsAgo')}`;
  };

  // Show loading spinner while checking auth or if not authorized (redirect will happen)
  if (authLoading || !user || isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 p-4 flex justify-between items-center sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold">{t('kitchenTitle')}</h1>
          <p className="text-gray-400 text-sm">{orders.length} {t('activeOrders')}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400">
            {user.name}
          </span>
          <LanguageSwitcher variant="dark" />
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-400">{t('live')}</span>
          </div>
          {user.role === 'admin' && (
            <a
              href="/admin"
              className="bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 transition text-sm"
            >
              {t('adminPanel')}
            </a>
          )}
          <button
            onClick={logout}
            className="bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 transition text-sm"
          >
            {t('logout')}
          </button>
        </div>
      </div>

      {/* Orders Grid */}
      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400">
          <svg className="w-24 h-24 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-xl">{t('noActiveOrders')}</p>
          <p className="text-sm mt-2">{t('newOrdersAppear')}</p>
        </div>
      ) : (
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {orders.map(order => (
            <div
              key={order.id}
              className={`rounded-xl border-2 overflow-hidden ${getStatusColor(order.status)}`}
            >
              {/* Order Header */}
              <div className="bg-black/10 p-3 flex justify-between items-center">
                <div>
                  <span className="font-bold text-lg">#{order.id}</span>
                  <span className="ml-2 text-sm opacity-75">{order.table_name}</span>
                </div>
                <div className="text-right">
                  <div className="text-xs opacity-75">{formatTime(order.created_at)}</div>
                  <div className="text-xs font-semibold">{getTimeSince(order.created_at)}</div>
                </div>
              </div>

              {/* Order Items */}
              <div className="p-3 bg-white/50">
                <ul className="space-y-2">
                  {order.items.map(item => (
                    <li key={item.id} className="flex justify-between text-gray-900">
                      <span>
                        <span className="font-bold">{item.quantity}x</span> {item.item_name}
                      </span>
                    </li>
                  ))}
                </ul>
                {order.notes && (
                  <div className="mt-3 pt-3 border-t border-black/10">
                    <p className="text-sm text-gray-700 italic">{t('note')}: {order.notes}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-3 bg-black/5 flex gap-2">
                {order.status === 'pending' && (
                  <button
                    onClick={() => updateStatus(order.id, 'preparing')}
                    className="flex-1 bg-blue-500 text-white py-2 rounded-lg font-semibold hover:bg-blue-600 transition"
                  >
                    {t('startPreparing')}
                  </button>
                )}
                {order.status === 'preparing' && (
                  <button
                    onClick={() => updateStatus(order.id, 'ready')}
                    className="flex-1 bg-green-500 text-white py-2 rounded-lg font-semibold hover:bg-green-600 transition"
                  >
                    {t('markReady')}
                  </button>
                )}
                {order.status === 'ready' && (
                  <button
                    onClick={() => updateStatus(order.id, 'delivered')}
                    className="flex-1 bg-gray-700 text-white py-2 rounded-lg font-semibold hover:bg-gray-600 transition"
                  >
                    {t('delivered')}
                  </button>
                )}
                <button
                  onClick={() => updateStatus(order.id, 'cancelled')}
                  className="px-4 py-2 bg-red-500/20 text-red-700 rounded-lg hover:bg-red-500/30 transition"
                >
                  {t('cancel')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
