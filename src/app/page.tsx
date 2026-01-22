'use client';

import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function Home() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-4xl mx-auto px-4 py-16">
        {/* Language Switcher */}
        <div className="flex justify-end mb-8">
          <LanguageSwitcher variant="dark" />
        </div>

        {/* Header with Logo */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <Image
              src="/logo.jpeg"
              alt="ELAN Lounge Bar"
              width={150}
              height={150}
              className="rounded-2xl border-2 border-amber-500/30"
            />
          </div>
          <h1 className="text-4xl font-bold text-amber-500 mb-2">ELAN</h1>
          <p className="text-amber-500/60 text-lg tracking-widest mb-4">LOUNGE BAR</p>
          <p className="text-gray-400">
            {t('homeSubtitle')}
          </p>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Customer Demo */}
          <Link
            href="/table/1"
            className="bg-zinc-900 border border-amber-500/20 rounded-2xl p-8 hover:border-amber-500/50 transition transform hover:-translate-y-1"
          >
            <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mb-6">
              <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">{t('customerView')}</h2>
            <p className="text-gray-400">
              {t('customerViewDesc')}
            </p>
            <div className="mt-4 text-amber-500 font-semibold">
              {t('tryTable')} →
            </div>
          </Link>

          {/* Kitchen Dashboard */}
          <Link
            href="/kitchen"
            className="bg-zinc-900 border border-amber-500/20 rounded-2xl p-8 hover:border-amber-500/50 transition transform hover:-translate-y-1"
          >
            <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mb-6">
              <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">{t('kitchenDashboard')}</h2>
            <p className="text-gray-400">
              {t('kitchenDashboardDesc')}
            </p>
            <div className="mt-4 text-blue-400 font-semibold">
              {t('openDashboard')} →
            </div>
          </Link>

          {/* Admin Panel */}
          <Link
            href="/admin"
            className="bg-zinc-900 border border-amber-500/20 rounded-2xl p-8 hover:border-amber-500/50 transition transform hover:-translate-y-1"
          >
            <div className="w-16 h-16 bg-gray-500/10 rounded-full flex items-center justify-center mb-6">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">{t('adminPanel')}</h2>
            <p className="text-gray-400">
              {t('adminPanelDesc')}
            </p>
            <div className="mt-4 text-gray-400 font-semibold">
              {t('manageRestaurant')} →
            </div>
          </Link>
        </div>

        {/* How it works */}
        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold text-amber-500 mb-8">{t('howItWorks')}</h3>
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-amber-500">1</span>
              </div>
              <p className="text-gray-400">{t('step1')}</p>
            </div>
            <div>
              <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-amber-500">2</span>
              </div>
              <p className="text-gray-400">{t('step2')}</p>
            </div>
            <div>
              <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-amber-500">3</span>
              </div>
              <p className="text-gray-400">{t('step3')}</p>
            </div>
            <div>
              <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-amber-500">4</span>
              </div>
              <p className="text-gray-400">{t('step4')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
