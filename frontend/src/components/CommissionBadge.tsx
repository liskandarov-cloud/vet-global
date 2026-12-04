'use client';

import { BadgePercent } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { usePlatformTerms } from '@/lib/platform-terms';

// Комиссия площадки для продавца: ставка по оферте зачёркнута, рядом —
// действующая со скидкой периода запуска.
export function CommissionBadge() {
  const { tt } = useI18n();
  const { commission: c } = usePlatformTerms();
  const free = c.percent === 0;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm dark:border-teal-900/50 dark:bg-teal-950/30">
      <BadgePercent size={20} className="mt-0.5 shrink-0 text-teal-700" />
      <div>
        <div className="font-semibold">
          {tt('Комиссия площадки', 'Platforma komissiyasi')}:{' '}
          {c.discount > 0 && <s className="font-normal text-ink-subtle">{c.base} %</s>}{' '}
          <span className="text-teal-700">{c.percent} %</span>
        </div>
        <p className="mt-1 text-ink-muted">
          {free
            ? tt(
                'На период запуска размещение и продажи бесплатны: скидка 100 % к ставке оферты, комиссия не начисляется. Об окончании скидки предупредим минимум за 30 дней.',
                'Ishga tushirish davrida joylashtirish va savdo bepul: oferta stavkasiga 100 % chegirma, komissiya hisoblanmaydi. Chegirma tugashi haqida kamida 30 kun oldin xabar beramiz.',
              )
            : (c.discount > 0 ? tt(`Скидка ${c.discount} % к ставке оферты. `, `Oferta stavkasiga ${c.discount} % chegirma. `) : '')
              + tt('Комиссия считается от стоимости товаров без доставки.', 'Komissiya yetkazib berishsiz mahsulotlar qiymatidan hisoblanadi.')}
        </p>
      </div>
    </div>
  );
}
