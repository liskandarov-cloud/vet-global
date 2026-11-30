import { paymentPurpose, vatOf } from './payment-purpose';

describe('назначение платежа', () => {
  it('номер и дата счёта, НДС выделен обратным счётом', () => {
    const vat = vatOf(1_120_000, true);
    expect(vat).toBe(120_000);
    const p = paymentPurpose({ invoiceNumber: 'VG-2026-AB12CD34', invoiceDate: new Date(2026, 10, 30), orderNo: 'AB12CD34', vat });
    expect(p.ru).toBe('Оплата по счёту № VG-2026-AB12CD34 от 30.11.2026 за ветеринарные препараты, заказ VetHub №AB12CD34. В т.ч. НДС 12% — 120 000 сум');
    expect(p.uz).toContain('QQS 12%');
  });

  it('продавец не плательщик НДС', () => {
    expect(vatOf(1_120_000, false)).toBe(0);
    expect(paymentPurpose({ invoiceNumber: 'N', invoiceDate: new Date(2026, 0, 5), orderNo: 'X', vat: 0 }).ru).toMatch(/05\.01\.2026.*Без НДС$/);
  });
});
