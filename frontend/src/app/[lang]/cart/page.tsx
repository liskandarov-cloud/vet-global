'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, Minus, Plus, ShoppingBag, ShieldCheck, FileText, CreditCard, CalendarClock, Truck, Store } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useCart, useAuth, cartKey } from '@/lib/store';
import { estimateParams, isComplete, totalWithDelivery, type DeliveryEstimate, type DeliveryMethod } from '@/lib/delivery';
import { useI18n } from '@/lib/i18n';
import { CITIES } from '@/lib/cities';
import { formatMoney } from '@/lib/utils';
import { usePlatformTerms } from '@/lib/platform-terms';

export default function CartPage() {
  const { t, tt } = useI18n();
  const router = useRouter();
  const { items, setQty, remove, clear, subtotal } = useCart();

  // Корзина, собранная в Telegram-боте: /cart?add=<товар>:<кол-во>,…
  // Цены берутся у сервера сейчас, а не из ссылки.
  useEffect(() => {
    const add = new URLSearchParams(window.location.search).get('add');
    if (!add) return;
    window.history.replaceState(null, '', '/cart');
    const lines = add.split(',').map((x) => x.split(':')).filter(([id, q]) => /^[0-9a-f-]{36}$/.test(id) && Number(q) > 0).slice(0, 30);
    Promise.all(lines.map(([id, q]) => api.get(`/products/${id}`).then((r) => ({ p: r.data, q: Number(q) })).catch(() => null))).then((rs) => {
      let n = 0;
      for (const r of rs) {
        if (!r) continue;
        const min = Number(r.p.minOrder) || 1;
        useCart.getState().add({ productId: r.p.id, name: r.p.name, price: Number(r.p.price), minOrder: min, image: r.p.images?.[0] }, Math.max(Math.floor(r.q), min));
        n++;
      }
      if (n) toast.success(tt('Товары из Telegram добавлены в корзину', 'Telegramdagi mahsulotlar savatga qoʻshildi'));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { user, refresh } = useAuth();

  const [usePoints, setUsePoints] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [counterparties, setCounterparties] = useState<any[]>([]);
  const [counterpartyId, setCounterpartyId] = useState('');
  // Финансирование
  const [paymentTerm, setPaymentTerm] = useState<'PREPAY' | 'NET_TERMS' | 'INSTALLMENT'>('PREPAY');
  const [netTermDays, setNetTermDays] = useState(30);
  const [installments, setInstallments] = useState(3);
  const [credit, setCredit] = useState<{ available: number; creditLimit: number } | null>(null);
  // Доставка: способ и город выбирает покупатель, стоимость считает сервер по
  // тарифам продавцов. Город нужен и гостю — доставку он тоже оплачивает.
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('COURIER');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [estimate, setEstimate] = useState<DeliveryEstimate | null>(null);
  const [org, setOrg] = useState<{ myRole?: string; myLimit?: number; org: any } | null>(null);

  useEffect(() => {
    if (!user) return;
    api.get('/users/me/counterparties').then((r) => {
      setCounterparties(r.data);
      const def = r.data.find((c: any) => c.isDefault) ?? r.data[0];
      if (def) setCounterpartyId(def.id);
    }).catch(() => {});
    api.get('/financing/me').then((r) => setCredit(r.data)).catch(() => {});
    api.get('/org/me').then((r) => setOrg(r.data)).catch(() => {});
  }, [user]);

  const sum = subtotal();
  const terms = usePlatformTerms();
  const maxPoints = Math.min(user?.vetPointsBalance ?? 0, (sum * terms.vetPoints.maxSpendPercent) / 100);
  const pointsToUse = usePoints ? Math.floor(maxPoints) : 0;

  // Пересчёт доставки при смене способа, города или состава корзины.
  //
  // С задержкой: город набирают по буквам, и запрос на каждую букву загрузил бы
  // API впустую. Таймер снимается при следующем изменении, поэтому ответ на
  // устаревший город не перезапишет актуальный расчёт.
  const cartSig = items.map((i) => `${cartKey(i)}:${i.quantity}`).join(',');
  useEffect(() => {
    if (!items.length) return;
    const timer = setTimeout(() => {
      api
        .get('/delivery/tariffs/estimate', { params: estimateParams(items, deliveryMethod, city, sum) })
        .then((r) => setEstimate(r.data))
        .catch(() => setEstimate(null));
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartSig, deliveryMethod, city, sum]);

  // Пока расчёт неполный, доставка в итог не идёт: показать часть суммы как
  // итог значит пообещать цену ниже той, что выставит продавец.
  const deliveryKnown = isComplete(estimate);
  const deliveryCost = deliveryKnown ? estimate!.total : 0;
  const total = totalWithDelivery(sum, pointsToUse, deliveryCost);
  const available = credit?.available ?? 0;
  const creditShort = paymentTerm !== 'PREPAY' && total > available;
  const needsApproval = org?.org && org.myRole === 'PURCHASER' && total > (org.myLimit ?? 0);

  const checkout = async () => {
    if (!user) {
      toast.error(tt('Войдите, чтобы оформить заказ', 'Buyurtma berish uchun kiring'));
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/orders', {
        items: items.map((i) => ({ productId: i.productId, offerId: i.offerId, quantity: i.quantity })),
        counterpartyId: counterpartyId || undefined,
        vetPointsUsed: pointsToUse,
        deliveryMethod,
        deliveryCity: city.trim() || undefined,
        deliveryAddress: deliveryMethod === 'COURIER' ? address.trim() || undefined : undefined,
        paymentTerm,
        netTermDays: paymentTerm === 'NET_TERMS' ? netTermDays : undefined,
        installments: paymentTerm === 'INSTALLMENT' ? installments : undefined,
      });
      clear();
      if (user) refresh();
      toast.success(t('cart.orderPlaced'));
      router.push(user ? '/dashboard' : '/');
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка оформления', 'Rasmiylashtirishda xatolik'));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <ShoppingBag size={48} className="mx-auto text-ink-subtle" />
        <h1 className="mt-4 font-heading text-2xl font-bold">{t('cart.title')}</h1>
        <p className="mt-2 text-lg text-ink-muted">{t('cart.empty')}</p>
        <Link href="/catalog" className="btn-primary mt-6 inline-flex">{t('nav.catalog')}</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6">
        <span className="eyebrow">{tt('Оформление', 'Rasmiylashtirish')}</span>
        <h1 className="mt-3 section-title">{t('cart.title')}</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Items */}
        <div className="space-y-3">
          {items.map((i) => {
            const key = cartKey(i);
            return (
            <div key={key} className="card flex items-center gap-4 p-4">
              {i.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={i.image} alt={i.name} className="h-20 w-20 rounded-lg object-cover" />
              ) : (
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-slate-100">
                  <ShoppingBag size={24} className="text-ink-subtle" />
                </div>
              )}
              <div className="flex-1">
                <div className="font-medium">{i.name}</div>
                {i.sellerName && <div className="text-xs text-teal-700">{i.sellerName}</div>}
                <div className="text-sm text-ink-subtle">{formatMoney(i.price)}</div>
              </div>
              <div className="flex items-center rounded-lg border border-slate-200">
                <button className="p-2" onClick={() => setQty(key, i.quantity - 1)}><Minus size={14} /></button>
                <input className="w-12 text-center outline-none" value={i.quantity} onChange={(e) => setQty(key, Number(e.target.value) || 1)} />
                <button className="p-2" onClick={() => setQty(key, i.quantity + 1)}><Plus size={14} /></button>
              </div>
              <div className="w-28 text-right font-semibold">{formatMoney(i.price * i.quantity)}</div>
              <button className="text-ink-subtle hover:text-red-500" onClick={() => remove(key)}><Trash2 size={18} /></button>
            </div>
            );
          })}
        </div>

        {/* Summary / checkout */}
        <div className="card h-max space-y-4 p-5 shadow-soft lg:sticky lg:top-20">
          {!user && (
            <div className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/60 p-4 text-sm dark:border-teal-900 dark:bg-teal-950/20">
              <p>{tt('Чтобы оформить заказ, войдите или зарегистрируйтесь — корзина сохранится. Так вы сможете оплатить заказ, получить счёт-фактуру и отследить доставку.', 'Buyurtma berish uchun kiring yoki roʻyxatdan oʻting — savat saqlanadi. Shunda buyurtmani toʻlash, hisob-faktura olish va yetkazib berishni kuzatish mumkin boʻladi.')}</p>
              <div className="flex gap-2">
                <Link href="/login?next=/cart" className="btn-primary flex-1 justify-center">{tt('Войти', 'Kirish')}</Link>
                <Link href="/register?next=/cart" className="btn-secondary flex-1 justify-center">{tt('Регистрация', 'Roʻyxatdan oʻtish')}</Link>
              </div>
            </div>
          )}

          {/* Счёт и счёт-фактура выписываются на юрлицо: без ИНН продавец не
              выпишет ЭСФ, а покупатель узнал бы об этом уже после оплаты. */}
          {user && user.role === 'BUYER' && counterparties.length === 0 && (
            <div className={`rounded-xl border p-3 text-sm ${user.inn ? 'border-slate-200' : 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'}`}>
              <div className="font-medium">{tt('Счёт и счёт-фактура — на', 'Hisob va hisob-faktura oluvchisi:')} {user.company || user.fullName}{user.inn ? `, ${tt('ИНН', 'STIR')} ${user.inn}` : ''}</div>
              {!user.inn && (
                <p className="mt-1">{tt('Укажите ИНН компании — без него поставщик не сможет выписать счёт-фактуру (ЭСФ).', 'Kompaniya STIR ini koʻrsating — usiz yetkazib beruvchi hisob-faktura (EHF) yoza olmaydi.')}</p>
              )}
              <Link href="/dashboard" className="mt-1 inline-block text-xs font-medium text-teal-700 hover:underline">{tt('Добавить юрлицо с реквизитами', 'Rekvizitli yuridik shaxs qoʻshish')} →</Link>
            </div>
          )}

          {user && counterparties.length > 0 && (
            <div>
              <label className="mb-1 block text-sm font-medium">{tt('Контрагент (юрлицо)', 'Kontragent (yuridik shaxs)')}</label>
              <select className="input" value={counterpartyId} onChange={(e) => setCounterpartyId(e.target.value)}>
                {counterparties.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} · {tt('ИНН (СТИР)', 'STIR')} {c.inn}</option>
                ))}
              </select>
              <Link href="/dashboard" className="mt-1 inline-block text-xs text-teal-700 hover:underline">{tt('Управлять реквизитами', 'Rekvizitlarni boshqarish')}</Link>
            </div>
          )}

          {user && maxPoints >= 1 && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} className="h-4 w-4 accent-teal-600" />
              {t('cart.usePoints')} ({tt(`до ${formatMoney(maxPoints)}`, `${formatMoney(maxPoints)} gacha`)})
            </label>
          )}

          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-sm font-medium">
              <Truck size={15} className="text-teal-700" /> {tt('Доставка', 'Yetkazib berish')}
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {([
                ['COURIER', 'Курьером', 'Kuryer bilan', Truck],
                ['PICKUP', 'Самовывоз', 'Oʻzi olib ketish', Store],
              ] as const).map(([val, label, labelUz, Icon]) => (
                <button
                  key={val}
                  onClick={() => setDeliveryMethod(val)}
                  className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2 font-medium transition-colors ${deliveryMethod === val ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 text-ink-muted hover:border-teal-200'}`}
                >
                  <Icon size={13} /> {tt(label, labelUz)}
                </button>
              ))}
            </div>

            {deliveryMethod === 'COURIER' && (
              <div className="mt-2 space-y-1.5">
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  list="vg-cities"
                  placeholder={tt('Город', 'Shahar')}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
                />
                <datalist id="vg-cities">
                  {CITIES.map(([ru, uz]) => (
                    <option key={ru} value={tt(ru, uz)} />
                  ))}
                </datalist>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={tt('Адрес доставки', 'Yetkazib berish manzili')}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
                />
                {!city.trim() && (
                  <p className="text-xs text-ink-subtle">
                    {tt('Укажите город — посчитаем доставку.', 'Shaharni kiriting — yetkazib berishni hisoblaymiz.')}
                  </p>
                )}
              </div>
            )}

            {/* Продавцы без тарифа: доставку посчитать нечем, и молчать об этом
                нельзя — иначе покупатель решит, что в итоге уже всё учтено. */}
            {estimate && estimate.unknown.length > 0 && (
              <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-700">
                {tt(
                  `Стоимость доставки от ${estimate.unknown.length} поставщ. уточнит продавец — она добавится к сумме после подтверждения.`,
                  `${estimate.unknown.length} taʼminotchi yetkazib berish narxini keyin belgilaydi — summa tasdiqlangach qoʻshiladi.`,
                )}
              </p>
            )}
          </div>

          {user && (
            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                <CreditCard size={15} className="text-teal-700" /> {tt('Условия оплаты', 'Toʻlov shartlari')}
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                {([
                  ['PREPAY', 'Предоплата', 'Oldindan toʻlov'],
                  ['NET_TERMS', 'Отсрочка', 'Muddatli toʻlov'],
                  ['INSTALLMENT', 'Рассрочка', 'Boʻlib toʻlash'],
                ] as const).map(([val, label, labelUz]) => (
                  <button
                    key={val}
                    onClick={() => setPaymentTerm(val)}
                    className={`rounded-lg border px-2 py-2 font-medium transition-colors ${paymentTerm === val ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 text-ink-muted hover:border-teal-200'}`}
                  >
                    {tt(label, labelUz)}
                  </button>
                ))}
              </div>

              {paymentTerm === 'NET_TERMS' && (
                <div className="mt-2 flex gap-1.5">
                  {[30, 60].map((d) => (
                    <button key={d} onClick={() => setNetTermDays(d)} className={`flex-1 rounded-md border px-2 py-1 text-xs ${netTermDays === d ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 text-ink-muted'}`}>net-{d}</button>
                  ))}
                </div>
              )}
              {paymentTerm === 'INSTALLMENT' && (
                <div className="mt-2 flex gap-1.5">
                  {[3, 6, 12].map((n) => (
                    <button key={n} onClick={() => setInstallments(n)} className={`flex-1 rounded-md border px-2 py-1 text-xs ${installments === n ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 text-ink-muted'}`}>{n} {tt('мес', 'oy')}</button>
                  ))}
                </div>
              )}

              {paymentTerm !== 'PREPAY' && (
                <div className="mt-2 text-xs">
                  <div className="flex items-center gap-1 text-ink-subtle">
                    <CalendarClock size={12} /> {tt('Доступный лимит', 'Mavjud limit')}: <b className={creditShort ? 'text-red-500' : 'text-teal-700'}>{formatMoney(available)}</b>
                  </div>
                  {paymentTerm === 'INSTALLMENT' && !creditShort && (
                    <div className="mt-0.5 text-ink-subtle">≈ {formatMoney(Math.ceil(total / installments))} / {tt('мес', 'oy')} × {installments}</div>
                  )}
                  {creditShort && (
                    <div className="mt-1 rounded-md bg-red-50 px-2 py-1 text-red-600">
                      {tt('Не хватает лимита.', 'Limit yetarli emas.')} <Link href="/financing" className="font-medium underline">{tt('Оформить финансирование', 'Moliyalashtirishni rasmiylashtirish')}</Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between"><span className="text-ink-muted">{t('cart.subtotal')}</span><span>{formatMoney(sum)}</span></div>
            {pointsToUse > 0 && (
              <div className="flex justify-between text-secondary"><span>VetPoints</span><span>-{formatMoney(pointsToUse)}</span></div>
            )}
            <div className="flex justify-between">
              <span className="text-ink-muted">{tt('Доставка', 'Yetkazib berish')}</span>
              <span>
                {deliveryMethod === 'PICKUP'
                  ? tt('самовывоз', 'oʻzi olib ketadi')
                  : deliveryKnown
                    ? deliveryCost === 0
                      ? tt('бесплатно', 'bepul')
                      : formatMoney(deliveryCost)
                    : <span className="text-ink-subtle">{city.trim() ? tt('уточняется', 'aniqlanmoqda') : tt('укажите город', 'shaharni kiriting')}</span>}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-t border-slate-100 pt-2 font-heading font-bold">
              <span className="text-lg">{tt('Итого', 'Jami')}</span><span className="text-2xl text-gradient">{formatMoney(total)}</span>
            </div>
          </div>

          {needsApproval && (
            <div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
              {tt('Сумма превышает ваш лимит', 'Summa sizning limitingizdan oshib ketdi')} ({formatMoney(org?.myLimit ?? 0)}) — {tt('заказ уйдёт на согласование в организации.', 'buyurtma tashkilotda kelishuvga yuboriladi.')}
            </div>
          )}

          <button className="btn-primary w-full" disabled={submitting} onClick={checkout}>
            {submitting ? '…' : needsApproval ? tt('Оформить на согласование', 'Kelishuvga rasmiylashtirish') : t('cart.checkout')}
          </button>
          <div className="flex items-center justify-center gap-4 text-xs text-ink-subtle">
            <span className="flex items-center gap-1"><ShieldCheck size={13} className="text-teal-700" /> {tt('Безопасно', 'Xavfsiz')}</span>
            <span className="flex items-center gap-1"><FileText size={13} className="text-teal-700" /> {tt('Счёт на оплату PDF', 'Toʻlov hisobi PDF')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
