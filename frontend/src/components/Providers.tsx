'use client';

import { useEffect, useState, ReactNode } from 'react';
import { Toaster } from 'sonner';
import { I18nProvider } from '@/lib/i18n';
import type { Lang } from '@/lib/lang-path';
import { useAuth, useFavorites } from '@/lib/store';
import { initTheme } from '@/lib/theme';

export function Providers({ children, lang }: { children: ReactNode; lang: Lang }) {
  const refresh = useAuth((s) => s.refresh);
  const loadFavorites = useFavorites((s) => s.load);
  useEffect(() => {
    initTheme();
    refresh();
    loadFavorites();
  }, [refresh, loadFavorites]);

  // На телефоне уведомление сверху закрывало шапку со значком корзины:
  // «Добавлено в корзину» висело ровно поверх цифры, которую оно сообщает.
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return (
    <I18nProvider initialLang={lang}>
      {children}
      <Toaster position={mobile ? 'bottom-center' : 'top-right'} richColors />
    </I18nProvider>
  );
}
