'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Check, CircleCheck, Clock, Copy, FileText, Landmark, Paperclip } from 'lucide-react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/utils';
import { attachOrderDocument, MAX_DOC_BYTES, type PayTo } from '@/lib/order-docs';

// Оплата переводом по счёту — основной способ в B2B. Покупатель видит, кому и
// сколько платить (у каждого продавца свой счёт от своего юрлица), копирует
// реквизиты и назначение платежа в банк-клиент, прикладывает платёжку; продавец
// получает её и подтверждает поступление.
export function OrderPayment({
  orderId,
  mode,
  list,
  onInvoice,
  onChanged,
}: {
  orderId: string;
  mode: 'buyer' | 'seller';
  list: PayTo[];
  onInvoice: (sellerId: string) => Promise<void>;
  onChanged: () => void;
}) {
  const { tt, lang } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const target = useRef<PayTo | null>(null);

  if (list.length === 0) return null;

  const pickFile = (p: PayTo) => {
    target.current = p;
    fileRef.current?.click();
  };

  const attach = async (file?: File) => {
    const p = target.current;
    if (fileRef.current) fileRef.current.value = '';
    if (!file || !p) return;
    if (file.size > MAX_DOC_BYTES) {
      toast.error(tt('Файл больше 2 МБ — сохраните PDF меньшего размера или сфотографируйте платёжку', 'Fayl 2 MB dan katta — kichikroq PDF saqlang yoki topshiriqnomani suratga oling'));
      return;
    }
    setBusy(p.sellerId);
    try {
      await attachOrderDocument(orderId, file, { kind: 'PAYMENT_ORDER', sellerId: p.sellerId, amount: p.amount });
      toast.success(tt('Платёжка отправлена продавцу — он подтвердит поступление', 'Topshiriqnoma sotuvchiga yuborildi — u tushumni tasdiqlaydi'));
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Не удалось приложить файл', 'Faylni biriktirib boʻlmadi'));
    } finally {
      setBusy(null);
    }
  };

  const confirmPaid = async (p: PayTo) => {
    if (!confirm(tt(`Подтвердить, что ${formatMoney(p.amount)} поступили на ваш расчётный счёт?`, `${formatMoney(p.amount)} hisob raqamingizga tushganini tasdiqlaysizmi?`))) return;
    setBusy(p.sellerId);
    try {
      await api.post(`/orders/${orderId}/transfer-paid`, {});
      toast.success(tt('Оплата отмечена — покупатель получил уведомление', 'Toʻlov belgilandi — xaridorga xabar yuborildi'));
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    } finally {
      setBusy(null);
    }
  };

  // Ошибочную отметку можно снять в течение суток — срок проверяет сервер.
  const unmarkPaid = async (p: PayTo) => {
    if (!confirm(tt('Снять отметку об оплате? Покупатель получит уведомление, что оплата не подтверждена.', 'Toʻlov belgisini olib tashlaysizmi? Xaridorga toʻlov tasdiqlanmagani haqida xabar boradi.'))) return;
    setBusy(p.sellerId);
    try {
      await api.delete(`/orders/${orderId}/transfer-paid`);
      toast.success(tt('Отметка снята', 'Belgi olib tashlandi'));
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    } finally {
      setBusy(null);
    }
  };

  const allPaid = list.every((p) => p.paidAt);

  return (
    <div className="card p-5">
      <h3 className="mb-1 flex items-center gap-2 font-semibold"><Landmark size={16} className="text-teal-700" /> {tt('Оплата переводом по счёту', 'Hisob boʻyicha oʻtkazma orqali toʻlov')}</h3>
      {mode === 'buyer' && !allPaid && (
        <ol className="mb-3 list-decimal space-y-0.5 pl-5 text-xs text-ink-muted">
          <li>{tt('Скачайте счёт или скопируйте реквизиты и назначение платежа.', 'Hisobni yuklab oling yoki rekvizitlar va toʻlov maqsadini nusxalang.')}</li>
          <li>{tt('Оплатите из банк-клиента на расчётный счёт продавца.', 'Bank-mijoz orqali sotuvchining hisob raqamiga toʻlang.')}</li>
          <li>{tt('Приложите платёжку — продавец получит её и подтвердит поступление.', 'Topshiriqnomani biriktiring — sotuvchi uni oladi va tushumni tasdiqlaydi.')}</li>
        </ol>
      )}
      <input ref={fileRef} type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => attach(e.target.files?.[0])} />

      <div className="space-y-4">
        {list.map((p) => (
          <div key={p.sellerId} className="overflow-hidden rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm">
              <span className="font-medium">{p.company}</span>
              <Status p={p} />
            </div>
            {!p.requisitesComplete ? (
              <p className="px-3 py-3 text-sm text-amber-700 dark:text-amber-300">
                {mode === 'seller'
                  ? <>
                      {tt('Без банковских реквизитов (ИНН, р/с, МФО) покупатель не сможет оплатить.', 'Bank rekvizitlarisiz (STIR, h/r, MFO) xaridor toʻlay olmaydi.')}{' '}
                      <Link href="/seller?tab=requisites" className="font-medium underline">{tt('Заполнить реквизиты', 'Rekvizitlarni toʻldirish')}</Link>
                    </>
                  : tt('Продавец ещё не указал банковские реквизиты. Свяжитесь с ним — счёт для оплаты появится, когда он их заполнит.', 'Sotuvchi hali bank rekvizitlarini koʻrsatmagan. U bilan bogʻlaning — u toʻldirgach, toʻlov hisobi paydo boʻladi.')}
              </p>
            ) : (
              <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                <Row label={tt('Получатель', 'Oluvchi')} value={p.company} />
                <Row label={tt('ИНН', 'STIR')} value={p.inn!} copy />
                {p.bankName && <Row label={tt('Банк', 'Bank')} value={p.bankName} />}
                <Row label={tt('Расчётный счёт', 'Hisob raqami')} value={p.bankAccount!} copy mono />
                <Row label={tt('МФО', 'MFO')} value={p.bankMfo!} copy mono />
                <Row
                  label={tt('Сумма', 'Summa')}
                  value={String(Math.round(p.amount))}
                  shown={`${formatMoney(p.amount)}${p.vat ? ` · ${tt('в т.ч. НДС 12%', 'shu jumladan QQS 12%')} ${formatMoney(p.vat)}` : ` · ${tt('без НДС', 'QQSsiz')}`}`}
                  copy
                />
                <Row label={tt('Назначение платежа', 'Toʻlov maqsadi')} value={lang === 'uz' ? p.purpose.uz : p.purpose.ru} copy />
              </dl>
            )}
            <div className="flex flex-wrap gap-2 border-t border-slate-200 px-3 py-2.5">
              <button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => onInvoice(p.sellerId).catch(() => toast.error(tt('Не удалось скачать счёт', 'Hisobni yuklab boʻlmadi')))}>
                <FileText size={14} /> {tt('Счёт № ', 'Hisob № ')}{p.invoiceNumber} (PDF)
              </button>
              {mode === 'buyer' && !p.paidAt && p.requisitesComplete && (
                <button className="btn-secondary !px-2.5 !py-1.5 text-xs" disabled={busy === p.sellerId} onClick={() => pickFile(p)}>
                  <Paperclip size={14} /> {busy === p.sellerId ? '…' : p.paymentOrderAt ? tt('Приложить ещё платёжку', 'Yana topshiriqnoma biriktirish') : tt('Приложить платёжку', 'Topshiriqnomani biriktirish')}
                </button>
              )}
              {mode === 'seller' && !p.paidAt && (
                <button className="btn-primary !px-2.5 !py-1.5 text-xs" disabled={busy === p.sellerId} onClick={() => confirmPaid(p)}>
                  <CircleCheck size={14} /> {busy === p.sellerId ? '…' : tt('Оплата поступила', 'Toʻlov tushdi')}
                </button>
              )}
              {mode === 'seller' && p.paidAt && (
                <button className="btn-ghost !px-2.5 !py-1.5 text-xs text-ink-muted" disabled={busy === p.sellerId} onClick={() => unmarkPaid(p)}>
                  {busy === p.sellerId ? '…' : tt('Снять отметку', 'Belgini olib tashlash')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Status({ p }: { p: PayTo }) {
  const { tt } = useI18n();
  if (p.paidAt) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-700">
        <CircleCheck size={12} /> {tt('Оплата получена', 'Toʻlov qabul qilindi')} {new Date(p.paidAt).toLocaleDateString('ru-RU')}
      </span>
    );
  }
  if (p.paymentOrderAt) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
        <Clock size={12} /> {tt('Платёжка у продавца — ждём подтверждения', 'Topshiriqnoma sotuvchida — tasdiq kutilmoqda')}
      </span>
    );
  }
  return <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-ink-muted">{tt('Ожидает оплаты', 'Toʻlov kutilmoqda')}</span>;
}

function Row({ label, value, shown, copy, mono }: { label: string; value: string; shown?: string; copy?: boolean; mono?: boolean }) {
  const { tt } = useI18n();
  const [done, setDone] = useState(false);
  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error(tt('Не удалось скопировать', 'Nusxalab boʻlmadi'));
    }
  };
  return (
    <div className="grid grid-cols-[1fr_auto] items-start gap-2 px-3 py-2 sm:grid-cols-[9rem_1fr_auto]">
      <dt className="col-span-2 text-xs text-ink-subtle sm:col-span-1 sm:text-sm">{label}</dt>
      <dd className={`min-w-0 break-words font-medium ${mono ? 'font-mono tracking-wide' : ''}`}>{shown ?? value}</dd>
      {copy ? (
        <button className="btn-ghost !p-1.5" aria-label={tt('Скопировать', 'Nusxalash')} title={tt('Скопировать', 'Nusxalash')} onClick={doCopy}>
          {done ? <Check size={14} className="text-teal-700" /> : <Copy size={14} />}
        </button>
      ) : <span />}
    </div>
  );
}
