'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, FileText, CheckCircle2, Clock, Truck, Package, CreditCard,
  ShieldCheck, XCircle, MapPin, RefreshCw, CalendarClock, Building2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { downloadInvoices, invoiceFileName, invoiceSellerIds } from '@/lib/invoices';
import { OrderPayment } from '@/components/OrderPayment';
import { OrderDocuments } from '@/components/OrderDocuments';
import type { PayTo } from '@/lib/order-docs';
import { useAuth, useCart } from '@/lib/store';
import { formatMoney } from '@/lib/utils';
import { PROVIDER_LABEL, usePayProviders } from '@/lib/pay-providers';
import { useI18n } from '@/lib/i18n';

const TERM_RU: Record<string, string> = {
  PREPAY: 'Предоплата', NET_TERMS: 'Отсрочка', INSTALLMENT: 'Рассрочка',
};
const APPROVAL: Record<string, { label: string; cls: string }> = {
  PENDING: { label: 'Ожидает согласования в организации', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Согласовано', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  REJECTED: { label: 'Отклонено согласующим', cls: 'bg-red-50 text-red-600 border-red-200' },
};

const FLOW = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const;
const STATUS_RU: Record<string, string> = {
  PENDING: 'Новый', CONFIRMED: 'Подтверждён', PROCESSING: 'В обработке',
  SHIPPED: 'Отгружен', DELIVERED: 'Доставлен', CANCELLED: 'Отменён',
};
const SHIP_RU: Record<string, string> = {
  PENDING: 'Ожидает', ASSIGNED: 'Назначен', IN_TRANSIT: 'В пути', DELIVERED: 'Доставлено', RETURNED: 'Возврат',
};
const DIDOX_RU: Record<string, string> = { DRAFT: 'Черновик', SENT: 'Отправлен', SIGNED: 'Подписан', REJECTED: 'Отклонён' };
const PAY_RU: Record<string, string> = { PENDING: 'Ожидает', PAID: 'Оплачен', FAILED: 'Ошибка', CANCELLED: 'Отменён', REFUNDED: 'Возврат' };

function downloadBlob(data: BlobPart, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function OrderContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { tt } = useI18n();
  const addToCart = useCart((s) => s.add);
  const user = useAuth((s) => s.user);
  const providers = usePayProviders();
  const [order, setOrder] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  // Кому и сколько платить переводом — по каждому продавцу; общая версия
  // перечитывает оплату и документы после платёжки, подтверждения, вложения.
  const [payTo, setPayTo] = useState<PayTo[]>([]);
  const [docsVersion, setDocsVersion] = useState(0);

  // Локализованные ярлыки статусов (RU из модульных словарей + UZ по смыслу).
  const termLabel: Record<string, string> = {
    PREPAY: tt('Предоплата', 'Oldindan toʻlov'),
    NET_TERMS: tt('Отсрочка', 'Muddatli toʻlov'),
    INSTALLMENT: tt('Рассрочка', 'Boʻlib toʻlash'),
  };
  const approvalLabel: Record<string, string> = {
    PENDING: tt('Ожидает согласования в организации', 'Tashkilotda kelishuv kutilmoqda'),
    APPROVED: tt('Согласовано', 'Kelishilgan'),
    REJECTED: tt('Отклонено согласующим', 'Kelishuvchi tomonidan rad etilgan'),
  };
  const statusLabel: Record<string, string> = {
    PENDING: tt('Новый', 'Yangi'),
    CONFIRMED: tt('Подтверждён', 'Tasdiqlangan'),
    PROCESSING: tt('В обработке', 'Qayta ishlanmoqda'),
    SHIPPED: tt('Отгружен', 'Joʻnatilgan'),
    DELIVERED: tt('Доставлен', 'Yetkazilgan'),
    CANCELLED: tt('Отменён', 'Bekor qilingan'),
  };
  const shipLabel: Record<string, string> = {
    PENDING: tt('Ожидает', 'Kutilmoqda'),
    ASSIGNED: tt('Назначен', 'Tayinlangan'),
    IN_TRANSIT: tt('В пути', 'Yoʻlda'),
    DELIVERED: tt('Доставлено', 'Yetkazilgan'),
    RETURNED: tt('Возврат', 'Qaytarilgan'),
  };
  const didoxLabel: Record<string, string> = {
    DRAFT: tt('Черновик', 'Qoralama'),
    SENT: tt('Отправлен', 'Yuborilgan'),
    SIGNED: tt('Подписан', 'Imzolangan'),
    REJECTED: tt('Отклонён', 'Rad etilgan'),
  };
  const payLabel: Record<string, string> = {
    PENDING: tt('Ожидает', 'Kutilmoqda'),
    PAID: tt('Оплачен', 'Toʻlangan'),
    FAILED: tt('Ошибка', 'Xatolik'),
    CANCELLED: tt('Отменён', 'Bekor qilingan'),
    REFUNDED: tt('Возврат', 'Qaytarilgan'),
  };

  // Повторить заказ — вернуть позиции в корзину (с выбранным ранее оффером).
  const reorder = () => {
    order.items?.forEach((it: any) => {
      addToCart(
        {
          productId: it.productId,
          offerId: it.offerId ?? undefined,
          name: it.productName,
          price: Number(it.price),
          minOrder: 1,
        },
        it.quantity,
      );
    });
    toast.success(tt('Позиции добавлены в корзину — проверьте актуальные цены', 'Pozitsiyalar savatga qoʻshildi — dolzarb narxlarni tekshiring'));
    router.push('/cart');
  };

  // useCallback, чтобы load можно было честно указать в зависимостях эффекта.
  // Раньше зависимость опускали, и линтер был прав: функция создавалась заново
  // каждый рендер, и прямое её добавление дало бы бесконечные запросы.
  const load = useCallback(
    () => api.get(`/orders/${id}`).then((r) => setOrder(r.data)).catch(() => setNotFound(true)),
    [id],
  );
  useEffect(() => { if (id) load(); }, [id, load]);
  useEffect(() => {
    if (id) api.get(`/orders/${id}/pay-to`).then((r) => setPayTo(r.data)).catch(() => setPayTo([]));
  }, [id, docsVersion]);
  const docsChanged = () => { setDocsVersion((v) => v + 1); load(); };

  if (notFound) return <div className="py-24 text-center text-ink-subtle">{tt('Заказ не найден', 'Buyurtma topilmadi')}</div>;
  if (!order) return <div className="py-24 text-center text-ink-subtle">{tt('Загрузка…', 'Yuklanmoqda…')}</div>;

  const cancelled = order.status === 'CANCELLED';
  const currentIdx = FLOW.indexOf(order.status);
  const payment = order.payments?.[order.payments.length - 1];

  // В заказе от нескольких поставщиков у каждого свой счёт: без sellerId API
  // отвечает 400, поэтому скачиваем так же, как в кабинете.
  const invoice = async () => {
    const count = await downloadInvoices(
      order,
      async (orderId, sellerId) => {
        const { data } = await api.get(`/orders/${orderId}/invoice`, {
          params: sellerId ? { sellerId } : undefined,
          responseType: 'blob',
        });
        return data;
      },
      (data, filename) => downloadBlob(data as BlobPart, filename, 'application/pdf'),
    );
    if (count > 1) {
      toast.success(tt(`Счетов по заказу: ${count} — по одному от каждого поставщика`, `Buyurtma boʻyicha toʻlov hisoblari: ${count} — har bir yetkazib beruvchidan bittadan`));
    }
  };
  // Счёт одного продавца — для блока оплаты. Поставщик один — без sellerId:
  // такой счёт остаётся «на весь заказ», и его номер уже в ЭДО.
  const invoiceFor = async (sellerId: string) => {
    const sid = invoiceSellerIds(order).length > 1 ? sellerId : undefined;
    const { data } = await api.get(`/orders/${order.id}/invoice`, { params: sid ? { sellerId: sid } : undefined, responseType: 'blob' });
    downloadBlob(data as BlobPart, invoiceFileName(order.id, sid), 'application/pdf');
  };
  const isSeller = user?.role === 'SELLER';
  const isBuyerSide = order.buyerId === user?.id || user?.role === 'BUYER';
  const pay = async (provider: string) => {
    try {
      const { data } = await api.post('/payments', { orderId: id, provider });
      if (data.mock) { await api.post(`/payments/${data.id}/mock-confirm`); toast.success(tt('Оплата прошла (демо)', 'Toʻlov amalga oshdi (demo)')); load(); }
      else { window.open(data.paymentUrl, '_blank'); }
    } catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка оплаты', 'Toʻlov xatosi')); }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href={isSeller ? '/seller' : '/dashboard'} className="btn-ghost mb-4"><ArrowLeft size={16} /> {isSeller ? tt('Кабинет продавца', 'Sotuvchi kabineti') : tt('Мои заказы', 'Mening buyurtmalarim')}</Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="eyebrow">{tt('Заказ', 'Buyurtma')}</span>
          <h1 className="mt-2 section-title">#{String(id).slice(0, 8)}</h1>
          <p className="mt-1 text-sm text-ink-subtle">{tt('от', 'sana')} {new Date(order.createdAt).toLocaleString('ru-RU')}</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-outline !py-1.5 text-sm" onClick={reorder}><RefreshCw size={15} /> {tt('Повторить заказ', 'Buyurtmani takrorlash')}</button>
          <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${cancelled ? 'bg-red-100 text-red-600' : 'bg-teal-100 text-teal-700'}`}>
            {statusLabel[order.status] ?? STATUS_RU[order.status]}
          </span>
        </div>
      </div>

      {order.approvalStatus && order.approvalStatus !== 'NONE' && APPROVAL[order.approvalStatus] && (
        <div className={`mb-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${APPROVAL[order.approvalStatus].cls}`}>
          <ShieldCheck size={16} /> {approvalLabel[order.approvalStatus] ?? APPROVAL[order.approvalStatus].label}
        </div>
      )}

      {/* Timeline */}
      {cancelled ? (
        <div className="card flex items-center gap-3 p-5 text-red-600"><XCircle size={20} /> {tt('Заказ отменён', 'Buyurtma bekor qilingan')}</div>
      ) : (
        <div className="card p-6">
          <div className="flex items-center justify-between">
            {FLOW.map((s, i) => {
              const done = i <= currentIdx;
              const Icon = [Clock, CheckCircle2, Package, Truck, ShieldCheck][i];
              return (
                <div key={s} className="flex flex-1 flex-col items-center text-center">
                  <div className="flex w-full items-center">
                    <div className={`h-0.5 flex-1 ${i === 0 ? 'opacity-0' : done ? 'bg-teal-500' : 'bg-slate-200'}`} />
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${done ? 'bg-gradient-to-r from-teal-600 to-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <Icon size={16} />
                    </span>
                    <div className={`h-0.5 flex-1 ${i === FLOW.length - 1 ? 'opacity-0' : i < currentIdx ? 'bg-teal-500' : 'bg-slate-200'}`} />
                  </div>
                  <span className={`mt-2 text-xs ${done ? 'font-medium text-ink' : 'text-ink-subtle'}`}>{statusLabel[s] ?? STATUS_RU[s]}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        {/* Items */}
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">{tt('Позиции', 'Pozitsiyalar')}</h2>
          <div className="divide-y divide-line">
            {order.items?.map((it: any) => (
              <div key={it.id} className="flex items-center justify-between py-2 text-sm">
                <span>{it.productName} <span className="text-ink-subtle">× {it.quantity}</span></span>
                <span className="font-medium">{formatMoney(it.price * it.quantity)}</span>
              </div>
            ))}
          </div>
          {/* Поставщик отменил свою часть: позиции ушли из заказа, сумма уменьшена. */}
          {(order.parts ?? []).filter((p: any) => p.status === 'CANCELLED' && p.cancelled).map((p: any) => (
            <div key={p.sellerId} className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
              {tt('Поставщик отменил свою часть', 'Yetkazib beruvchi oʻz qismini bekor qildi')}: {(p.cancelled.items ?? []).map((i: any) => `${i.productName} × ${i.quantity}`).join(', ')}
              {p.cancelled.reduction > 0 && <> · −{formatMoney(p.cancelled.reduction)}</>}
            </div>
          ))}
          <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
            <div className="flex justify-between"><span className="text-ink-muted">{tt('Сумма позиций', 'Pozitsiyalar summasi')}</span><span>{formatMoney(order.subtotal)}</span></div>
            {order.vetPointsUsed > 0 && <div className="flex justify-between text-secondary"><span>VetPoints</span><span>-{formatMoney(order.vetPointsUsed)}</span></div>}
            <div className="flex justify-between border-t border-line pt-2 font-heading text-lg font-bold"><span>{tt('Итого', 'Jami')}</span><span className="text-gradient">{formatMoney(order.total)}</span></div>
          </div>
        </div>

        {/* Side: docs, payment, delivery */}
        <div className="space-y-4">
          {!isBuyerSide && !isSeller ? null : isBuyerSide && order.status === 'PENDING' && order.approvalStatus === 'PENDING' ? (
            <div className="card p-5">
              <h3 className="mb-2 font-semibold">{tt('Оплата', 'Toʻlov')}</h3>
              <p className="text-sm text-amber-700 dark:text-amber-300">{tt('Оплата откроется после согласования в организации', 'Toʻlov tashkilotda kelishilgandan soʻng ochiladi')}</p>
            </div>
          ) : isBuyerSide && order.status === 'PENDING' && order.requiresConfirmation ? (
            <div className="card p-5">
              <h3 className="mb-2 font-semibold">{tt('Оплата', 'Toʻlov')}</h3>
              <p className="text-sm text-amber-700 dark:text-amber-300">{tt('Заказ содержит позицию «под заказ». Оплата откроется после того, как продавец подтвердит наличие.', 'Buyurtmada «buyurtma asosida» pozitsiya bor. Toʻlov sotuvchi mavjudligini tasdiqlagach ochiladi.')}</p>
            </div>
          ) : !cancelled ? (
            <>
              <OrderPayment orderId={order.id} mode={isSeller ? 'seller' : 'buyer'} list={payTo} onInvoice={invoiceFor} onChanged={docsChanged} />
              {/* Онлайн-оплата — дополнительно, когда провайдер подключён. */}
              {isBuyerSide && order.status === 'PENDING' && (providers ?? []).length > 0 && (
                <div className="card p-5">
                  <h3 className="mb-2 font-semibold">{tt('Оплатить онлайн', 'Onlayn toʻlash')}</h3>
                  <div className="flex gap-2">
                    {(providers ?? []).map((p) => (
                      <button key={p} className="btn-secondary flex-1 !px-2 !py-1.5 text-xs" onClick={() => pay(p)}>{PROVIDER_LABEL[p] ?? p}</button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}

          {payment && (
            <div className="card flex items-center justify-between p-4 text-sm">
              <span className="flex items-center gap-2 text-ink-muted"><CreditCard size={15} /> {payment.provider}</span>
              <span className={`rounded-md px-2 py-0.5 text-xs ${payment.status === 'PAID' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'}`}>{payLabel[payment.status] ?? PAY_RU[payment.status]}</span>
            </div>
          )}

          {order.transferPayments?.map((t: any) => (
            <div key={t.id} className="card flex items-center justify-between p-4 text-sm">
              <span className="flex items-center gap-2 text-ink-muted"><CreditCard size={15} /> {tt('Перечисление на счёт продавца', 'Sotuvchi hisobiga oʻtkazma')}</span>
              <span className="rounded-md bg-teal-100 px-2 py-0.5 text-xs text-teal-700">
                {tt('Получено', 'Qabul qilindi')} {new Date(t.paidAt).toLocaleDateString('ru-RU')} · {formatMoney(t.amount)}
              </span>
            </div>
          ))}

          {order.paymentTerm && order.paymentTerm !== 'PREPAY' && (
            <div className="card p-4 text-sm">
              <div className="mb-1 flex items-center gap-2 font-medium"><CalendarClock size={15} className="text-teal-700" /> {termLabel[order.paymentTerm] ?? TERM_RU[order.paymentTerm]}</div>
              {order.dueDate && <div className="text-ink-muted">{tt('Оплатить до', 'Toʻlash muddati')}: <span className="font-medium text-ink">{new Date(order.dueDate).toLocaleDateString('ru-RU')}</span></div>}
              {Array.isArray(order.paymentSchedule) && order.paymentSchedule.length > 0 && (
                <div className="mt-2 space-y-1">
                  {order.paymentSchedule.map((p: any) => (
                    <div key={p.n} className="flex justify-between text-xs">
                      <span className="text-ink-subtle">{tt('Платёж', 'Toʻlov')} {p.n} · {new Date(p.dueDate).toLocaleDateString('ru-RU')}</span>
                      <span className="font-medium">{formatMoney(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Реквизиты покупателя: по ним продавец выписывает счёт-фактуру (ЭСФ)
              в своей системе ЭДО, а покупатель видит, на кого выпишут документы. */}
          {order.buyerRequisites && (
            <div className="card p-4 text-sm">
              <div className="mb-1 flex items-center gap-2 font-medium"><Building2 size={15} /> {tt('Покупатель', 'Xaridor')}</div>
              <div className="font-medium">{order.buyerRequisites.company}</div>
              {order.buyerRequisites.inn ? (
                <div className="text-ink-muted">{tt('ИНН', 'STIR')}: <span className="font-medium text-ink">{order.buyerRequisites.inn}</span></div>
              ) : (
                <div className="text-amber-700 dark:text-amber-300">
                  {isSeller
                    ? tt('ИНН не указан — запросите его у покупателя для счёта-фактуры', 'STIR koʻrsatilmagan — hisob-faktura uchun uni xaridordan soʻrang')
                    : tt('ИНН не указан — добавьте юрлицо в кабинете, чтобы получить счёт-фактуру', 'STIR koʻrsatilmagan — hisob-faktura olish uchun kabinetda yuridik shaxs qoʻshing')}
                </div>
              )}
              {order.buyerRequisites.address && <div className="text-ink-muted">{order.buyerRequisites.address}</div>}
              {(order.buyerRequisites.bankAccount || order.buyerRequisites.mfo) && (
                <div className="text-ink-muted">
                  {[
                    order.buyerRequisites.bankAccount && `${tt('Р/с', 'H/r')} ${order.buyerRequisites.bankAccount}`,
                    order.buyerRequisites.mfo && `${tt('МФО', 'MFO')} ${order.buyerRequisites.mfo}`,
                  ].filter(Boolean).join(' · ')}
                </div>
              )}
              <div className="mt-1 text-ink-subtle">{order.buyerName}{order.buyerPhone ? ` · ${order.buyerPhone}` : ''}</div>
            </div>
          )}

          <div className="card p-4 text-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium"><FileText size={15} /> {tt('Счёт на оплату', 'Toʻlov hisobi')}</span>
              <button className="btn-ghost !px-2 !py-1 text-xs text-teal-700" onClick={invoice}>{tt('Скачать PDF', 'PDF yuklab olish')}</button>
            </div>
            {(order.invoices ?? []).map((inv: any) => (
              <div key={inv.id ?? inv.number} className="mt-1 text-ink-subtle">
                {inv.number && <div>№ {inv.number}</div>}
                {inv.didoxStatus && (
                  <div className="flex items-center gap-1">{tt('ЭДО (Didox)', 'EHF (Didox)')}: <span className="font-medium text-teal-700">{didoxLabel[inv.didoxStatus] ?? DIDOX_RU[inv.didoxStatus] ?? inv.didoxStatus}</span></div>
                )}
              </div>
            ))}
          </div>

          {(isBuyerSide || isSeller || user?.role === 'ADMIN') && (
            <OrderDocuments
              orderId={order.id}
              role={isSeller ? 'SELLER' : user?.role === 'ADMIN' ? 'ADMIN' : 'BUYER'}
              sellers={payTo.map((p) => ({ id: p.sellerId, company: p.company }))}
              version={docsVersion}
              onChanged={docsChanged}
            />
          )}

          {/* Отправок столько же, сколько поставщиков в заказе: у каждого свой
              перевозчик, трек-номер и стоимость. Раньше показывалась одна на
              весь заказ, и посылки остальных продавцов покупатель не видел. */}
          {(order.shipments ?? []).map((sh: any, idx: number) => (
            <div key={sh.id ?? idx} className="card p-4 text-sm">
              <div className="mb-1 flex items-center gap-2 font-medium">
                <Truck size={15} />
                {tt('Доставка', 'Yetkazib berish')}
                {(order.shipments ?? []).length > 1 && (
                  <span className="text-ink-subtle">{idx + 1}/{order.shipments.length}</span>
                )}
              </div>
              <div className="text-ink-muted">{tt('Статус', 'Holat')}: <span className="font-medium text-ink">{shipLabel[sh.status] ?? SHIP_RU[sh.status]}</span></div>
              {sh.carrier && <div className="text-ink-muted">{tt('Перевозчик', 'Tashuvchi')}: {sh.carrier}</div>}
              {sh.trackingNumber && <div className="text-ink-muted">{tt('Трек', 'Kuzatuv raqami')}: {sh.trackingNumber}</div>}
              {sh.cost > 0 && <div className="text-ink-muted">{tt('Стоимость', 'Narxi')}: {formatMoney(Number(sh.cost))}</div>}
              {(sh.city || sh.address) && (
                <div className="mt-1 flex items-start gap-1 text-ink-subtle"><MapPin size={13} className="mt-0.5 shrink-0" />{[sh.city, sh.address].filter(Boolean).join(', ')}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Any authenticated role may view; backend enforces per-order access.
export default function OrderPage() {
  const { user, ready } = useAuth();
  const { tt } = useI18n();
  const router = useRouter();
  useEffect(() => {
    if (ready && !user) router.replace('/login');
  }, [ready, user, router]);

  if (!ready || !user) return <div className="py-24 text-center text-ink-subtle">{tt('Загрузка…', 'Yuklanmoqda…')}</div>;
  return <OrderContent />;
}
