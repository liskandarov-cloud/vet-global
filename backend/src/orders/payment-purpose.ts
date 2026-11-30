
// Ставка НДС (ҚҚС) — та же, что в счёте PDF (documents/pdf.service.ts): цены
// НДС-включённые, налог выделяется обратным счётом.
export const VAT_RATE = 12;
export const vatOf = (total: number, vatPayer: boolean) => (vatPayer ? Math.round((total * VAT_RATE) / (100 + VAT_RATE)) : 0);

// Сумма с обычными пробелами: toLocaleString ставит неразрывный, а банковская
// система может такой символ в назначении платежа не принять.
const money = (n: number) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ');

const ddmmyyyy = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;

// Назначение платежа для платёжного поручения. Бухгалтер покупателя копирует
// его как есть: номер и дата счёта связывают поступление с заказом на стороне
// продавца, без них оплату приходится искать по сумме.
export function paymentPurpose(p: { invoiceNumber: string; invoiceDate: Date; orderNo: string; vat: number }) {
  const date = ddmmyyyy(p.invoiceDate);
  return {
    ru: `Оплата по счёту № ${p.invoiceNumber} от ${date} за ветеринарные препараты, заказ VetHub №${p.orderNo}. ${
      p.vat ? `В т.ч. НДС ${VAT_RATE}% — ${money(p.vat)} сум` : 'Без НДС'
    }`,
    uz: `${date} dagi ${p.invoiceNumber}-sonli hisob boʻyicha veterinariya preparatlari uchun toʻlov, VetHub №${p.orderNo} buyurtma. ${
      p.vat ? `Shu jumladan QQS ${VAT_RATE}% — ${money(p.vat)} soʻm` : 'QQSsiz'
    }`,
  };
}
