'use client';

import { useLanguage } from '@/lib/LanguageContext';

interface Props {
  variant?: 'light' | 'dark';
}

export default function LanguageSwitcher({ variant = 'light' }: Props) {
  const { language, setLanguage } = useLanguage();

  const baseClasses = 'px-3 py-1 rounded-full text-sm font-medium transition';
  const activeLight = 'bg-white text-orange-500';
  const inactiveLight = 'text-white/80 hover:text-white';
  const activeDark = 'bg-orange-500 text-white';
  const inactiveDark = 'text-gray-400 hover:text-white';

  return (
    <div className={`flex gap-1 p-1 rounded-full ${variant === 'light' ? 'bg-white/20' : 'bg-gray-700'}`}>
      <button
        onClick={() => setLanguage('me')}
        className={`${baseClasses} ${
          language === 'me'
            ? variant === 'light' ? activeLight : activeDark
            : variant === 'light' ? inactiveLight : inactiveDark
        }`}
      >
        MNE
      </button>
      <button
        onClick={() => setLanguage('en')}
        className={`${baseClasses} ${
          language === 'en'
            ? variant === 'light' ? activeLight : activeDark
            : variant === 'light' ? inactiveLight : inactiveDark
        }`}
      >
        ENG
      </button>
    </div>
  );
}
