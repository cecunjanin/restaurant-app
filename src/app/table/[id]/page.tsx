'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useLanguage } from '@/lib/LanguageContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import Image from 'next/image';

interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
}

interface Category {
  id: number;
  name: string;
  description: string | null;
  items: MenuItem[];
}

interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export default function TableMenu() {
  const params = useParams();
  const tableId = params.id as string;
  const { t } = useLanguage();

  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState<number | null>(null);

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    try {
      await fetch('/api/seed', { method: 'POST' });
      const res = await fetch('/api/categories');
      const data = await res.json();
      setCategories(data);
    } catch (error) {
      console.error('Failed to fetch menu:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(ci => ci.menuItem.id === item.id);
      if (existing) {
        return prev.map(ci =>
          ci.menuItem.id === item.id
            ? { ...ci, quantity: ci.quantity + 1 }
            : ci
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId: number) => {
    setCart(prev => {
      const existing = prev.find(ci => ci.menuItem.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(ci =>
          ci.menuItem.id === itemId
            ? { ...ci, quantity: ci.quantity - 1 }
            : ci
        );
      }
      return prev.filter(ci => ci.menuItem.id !== itemId);
    });
  };

  const getCartTotal = () => {
    return cart.reduce((sum, ci) => sum + ci.menuItem.price * ci.quantity, 0);
  };

  const getCartCount = () => {
    return cart.reduce((sum, ci) => sum + ci.quantity, 0);
  };

  const placeOrder = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: Number(tableId),
          items: cart.map(ci => ({
            menuItemId: ci.menuItem.id,
            quantity: ci.quantity
          }))
        })
      });

      if (res.ok) {
        const data = await res.json();
        setOrderNumber(data.id);
        setOrderSuccess(true);
        setCart([]);
        setIsCartOpen(false);
      } else {
        console.error('Order failed');
      }
    } catch (error) {
      console.error('Failed to create order:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  if (orderSuccess) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-zinc-900 border border-amber-500/30 rounded-2xl p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-amber-500 mb-2">{t('orderPlaced')}</h1>
          <p className="text-gray-300 mb-4">
            {t('orderSentToKitchen').replace('{id}', String(orderNumber))}
          </p>
          <p className="text-gray-500 text-sm mb-6">{t('bringToTable')}</p>
          <button
            onClick={() => {
              setOrderSuccess(false);
            }}
            className="bg-amber-500 text-black px-6 py-3 rounded-full font-semibold hover:bg-amber-400 transition"
          >
            {t('orderMore')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black pb-24">
      {/* Header */}
      <div className="bg-gradient-to-b from-zinc-900 to-black text-white p-6 sticky top-0 z-40 border-b border-amber-500/20">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.jpeg"
              alt="ELAN Lounge Bar"
              width={50}
              height={50}
              className="rounded-lg"
            />
            <div>
              <h1 className="text-xl font-bold text-amber-500">ELAN</h1>
              <p className="text-amber-500/60 text-xs">LOUNGE BAR</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-amber-500/80 text-sm">{t('table')} {tableId}</span>
            <LanguageSwitcher variant="dark" />
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="p-4 space-y-6">
        {categories.map(category => (
          <div key={category.id}>
            <h2 className="text-xl font-bold text-amber-500 mb-3">{category.name}</h2>
            {category.description && (
              <p className="text-gray-500 text-sm mb-3">{category.description}</p>
            )}
            <div className="space-y-3">
              {category.items.map(item => (
                <div
                  key={item.id}
                  className="bg-zinc-900 border border-amber-500/10 rounded-xl p-4 flex justify-between items-center"
                >
                  <div className="flex-1">
                    <h3 className="font-semibold text-white">{item.name}</h3>
                    {item.description && (
                      <p className="text-gray-500 text-sm mt-1">{item.description}</p>
                    )}
                    <p className="text-amber-500 font-bold mt-2">€{item.price.toFixed(2)}</p>
                  </div>
                  <button
                    onClick={() => addToCart(item)}
                    className="ml-4 bg-amber-500 text-black w-10 h-10 rounded-full flex items-center justify-center hover:bg-amber-400 transition font-bold"
                  >
                    +
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Cart Button */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-black border-t border-amber-500/20">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-amber-500 text-black py-4 rounded-full font-semibold flex items-center justify-center gap-3 hover:bg-amber-400 transition"
          >
            <span className="bg-black text-amber-500 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">
              {getCartCount()}
            </span>
            <span>{t('viewCart')}</span>
            <span>€{getCartTotal().toFixed(2)}</span>
          </button>
        </div>
      )}

      {/* Cart Modal */}
      {isCartOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end">
          <div className="bg-zinc-900 w-full rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto border-t border-amber-500/30">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-amber-500">{t('yourOrder')}</h2>
              <button
                onClick={() => setIsCartOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 mb-6">
              {cart.map(ci => (
                <div key={ci.menuItem.id} className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-white">{ci.menuItem.name}</h3>
                    <p className="text-gray-500 text-sm">€{ci.menuItem.price.toFixed(2)} {t('each')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => removeFromCart(ci.menuItem.id)}
                      className="w-8 h-8 rounded-full bg-zinc-800 text-white flex items-center justify-center hover:bg-zinc-700"
                    >
                      -
                    </button>
                    <span className="font-semibold w-6 text-center text-white">{ci.quantity}</span>
                    <button
                      onClick={() => addToCart(ci.menuItem)}
                      className="w-8 h-8 rounded-full bg-amber-500 text-black flex items-center justify-center hover:bg-amber-400"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-amber-500/20 pt-4 mb-6">
              <div className="flex justify-between text-lg font-bold">
                <span className="text-white">{t('total')}</span>
                <span className="text-amber-500">€{getCartTotal().toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={placeOrder}
              disabled={isProcessing}
              className="w-full bg-amber-500 text-black py-4 rounded-full font-semibold hover:bg-amber-400 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black"></div>
                  {t('processing')}
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {t('placeOrder')} - €{getCartTotal().toFixed(2)}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
