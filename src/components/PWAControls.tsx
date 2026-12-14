import React, { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { LanguageCode } from '../data/homepageContent';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const PWA_COPY: Record<
  LanguageCode,
  {
    installBtn: string;
    iosModalTitle: string;
    iosModalDesc: string;
    iosStep1: string;
    iosStep2: string;
    iosStep3: string;
    closeBtn: string;
    offlineTitle: string;
    offlineDesc: string;
  }
> = {
  uz: {
    installBtn: 'Ilova sifatida o‘rnatish',
    iosModalTitle: 'iPhone / iPad ga o‘rnatish',
    iosModalDesc: '131-IDUM platformasini telefon bosh ekraniga mobil ilovadek qo‘shing:',
    iosStep1: 'Safari brauzeri pastidagi «Ulashish» (Share) tugmasini bosing',
    iosStep2: 'Ro‘yxatdan «Bosh ekranga qo‘shish» (Add to Home Screen) ni tanlang',
    iosStep3: 'Yuqori burchakdagi «Qo‘shish» (Add) tugmasini bosing',
    closeBtn: 'Tushunarli',
    offlineTitle: 'Internet aloqasi uzildi',
    offlineDesc: 'Oflayn rejim: saqlangan sahifalar ko‘rinadi, tarmoq tiklangach ma’lumotlar yangilanadi.',
  },
  ru: {
    installBtn: 'Установить приложение',
    iosModalTitle: 'Установка на iPhone / iPad',
    iosModalDesc: 'Добавьте 131-IDUM на главный экран как мобильное приложение:',
    iosStep1: 'Нажмите кнопку «Поделиться» (Share) в нижней панели Safari',
    iosStep2: 'Выберите пункт «На экран Домой» (Add to Home Screen)',
    iosStep3: 'Нажмите «Добавить» (Add) в правом верхнем углу',
    closeBtn: 'Понятно',
    offlineTitle: 'Нет подключения к интернету',
    offlineDesc: 'Офлайн-режим: данные синхронизируются автоматически после восстановления сети.',
  },
  en: {
    installBtn: 'Install App',
    iosModalTitle: 'Install on iPhone / iPad',
    iosModalDesc: 'Add 131-IDUM to your Home Screen like a native mobile app:',
    iosStep1: 'Tap the Share icon in the Safari toolbar',
    iosStep2: 'Select “Add to Home Screen” from the sheet',
    iosStep3: 'Tap “Add” in the top right corner',
    closeBtn: 'Got it',
    offlineTitle: 'You are offline',
    offlineDesc: 'Cached pages remain available; live data will sync once your connection returns.',
  },
};

export const PWAInstallButton: React.FC<{
  lang: LanguageCode;
  variant?: 'compact' | 'pill';
}> = ({ lang, variant = 'compact' }) => {
  const { canInstall, isInstallPromptReady, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = PWA_COPY[lang];

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [showIOSGuide]);

  if (!canInstall) return null;

  const handleClick = async () => {
    if (isInstallPromptReady) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={t.installBtn}
        aria-label={t.installBtn}
        className={
          variant === 'pill'
            ? 'whitespace-nowrap shrink-0 w-full justify-center inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-[var(--surface-2)] hover:bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] text-xs font-bold transition-colors'
            : 'whitespace-nowrap shrink-0 h-9 px-3 rounded-[8px] bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] inline-flex items-center gap-1.5 text-xs font-semibold transition-colors'
        }
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
        <span className={variant === 'compact' ? 'hidden xl:inline' : ''}>{t.installBtn}</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-pwa-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSGuide(false);
          }}
          className="fixed inset-0 z-50 bg-[var(--backdrop-bg)] backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[var(--surface)] text-[var(--text)] rounded-[24px] border border-[var(--border)] max-w-md w-full p-6 shadow-[var(--shadow-2)] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="ios-pwa-title" className="font-display text-base font-extrabold">
                    {t.iosModalTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.iosModalDesc}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={t.closeBtn}
                className="text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs sm:text-sm text-[var(--text)]">
              <li className="flex items-start gap-2.5 p-3 rounded-[12px] bg-[var(--surface-2)] border border-[var(--border)]">
                <Share className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>1. {t.iosStep1}</span>
              </li>
              <li className="flex items-start gap-2.5 p-3 rounded-[12px] bg-[var(--surface-2)] border border-[var(--border)]">
                <PlusSquare className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>2. {t.iosStep2}</span>
              </li>
              <li className="flex items-start gap-2.5 p-3 rounded-[12px] bg-[var(--surface-2)] border border-[var(--border)]">
                <Download className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>3. {t.iosStep3}</span>
              </li>
            </ol>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="px-4 py-2 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs font-bold transition-colors"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ lang?: LanguageCode }> = ({ lang = 'uz' }) => {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isOnline) {
      setDismissed(false);
    }
  }, [isOnline]);

  if (isOnline || dismissed) return null;

  const t = PWA_COPY[lang];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 rounded-[16px] bg-[var(--surface)] border border-[var(--accent)] text-[var(--text)] shadow-[var(--shadow-2)] p-3.5 flex items-start gap-3"
    >
      <div className="w-8 h-8 rounded-[10px] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0">
        <WifiOff className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-[var(--accent)]">{t.offlineTitle}</p>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">{t.offlineDesc}</p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={t.closeBtn}
        className="text-[var(--text-muted)] hover:text-[var(--text)] shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
