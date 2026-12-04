// Условия площадки: комиссия и баллы. Одна точка правды для заказов, RFQ,
// отчётов и того, что видят пользователи (GET /terms).
//
// Комиссия по оферте для продавцов — PLATFORM_COMMISSION_PERCENT (12 %). На
// период запуска действует скидка PLATFORM_COMMISSION_DISCOUNT_PERCENT
// (по умолчанию 100 — площадка комиссию не берёт). Отмена скидки — по оферте,
// с уведомлением продавцов за 30 дней: поставить 0 в Render и поправить тексты
// (legal.ts, legal-uz.ts, faq.ts, HomeView.tsx).
import { round2 } from './pricing';

export interface PlatformTerms {
  commission: { base: number; discount: number; percent: number };
  vetPoints: { earnPercent: number; maxSpendPercent: number };
}

export function platformTerms(get: (key: string) => string | undefined): PlatformTerms {
  const num = (key: string, fallback: number) => {
    const raw = get(key);
    const v = raw == null || raw === '' ? fallback : Number(raw);
    return Number.isFinite(v) ? v : fallback;
  };
  const base = num('PLATFORM_COMMISSION_PERCENT', 12);
  const discount = Math.min(100, Math.max(0, num('PLATFORM_COMMISSION_DISCOUNT_PERCENT', 100)));
  const percent = round2((base * (100 - discount)) / 100);
  // Списанные баллы площадка зачитывает в свою комиссию (оферта, п. 6). Пока
  // комиссии нет, зачитывать не во что — продавец недополучил бы эти деньги.
  // Поэтому баллы только копятся, списание откроется вместе с комиссией.
  const maxSpendPercent = percent > 0 ? num('VETPOINTS_MAX_SPEND_PERCENT', 10) : 0;
  return {
    commission: { base, discount, percent },
    vetPoints: { earnPercent: num('VETPOINTS_EARN_PERCENT', 1), maxSpendPercent },
  };
}
