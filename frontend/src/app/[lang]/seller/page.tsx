'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Plus, Pencil, Trash2, Upload, X, TrendingUp, Package, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/store';
import { RoleGuard, StatCard } from '@/components/RoleGuard';
import { SellerOffersPanel } from '@/components/SellerOffersPanel';
import { SellerContractsPanel } from '@/components/SellerContractsPanel';
import { SellerTariffsPanel } from '@/components/SellerTariffsPanel';
import { SellerImportPanel } from '@/components/SellerImportPanel';
import { SellerBulkPhotos } from '@/components/SellerBulkPhotos';
import { SellerRequisitesPanel, RequisitesReminder } from '@/components/SellerRequisitesPanel';
import { CommissionBadge } from '@/components/CommissionBadge';
import { ProfilePanel } from '@/components/ProfilePanel';
import { TopProductsBar, WeeklyBars } from '@/components/Charts';
import { Category, Product } from '@/lib/types';
import { formatMoney } from '@/lib/utils';

import { signWithEimzo } from '@/lib/eimzo';
import { SellerLeadsPanel } from '@/components/SellerLeadsPanel';
import { ReconciliationButton } from '@/components/ReconciliationButton';
import { useI18n } from '@/lib/i18n';
import { ownInvoice, ownShipment } from '@/lib/seller-order';

const EMPTY = {
  name: '', description: '', categoryId: '', price: 0, activeSubstance: '', manufacturer: '',
  form: '', animalType: '', inStock: true, minOrder: 1, images: [] as string[], certificates: [] as string[],
  isPromotion: false, promotionText: '', externalId: '', mxikCode: '', packageCode: '',
};

function SellerContent() {
  const { tt } = useI18n();
  // Нужен, чтобы среди отправок заказа выбрать свою: у заказа от нескольких
  // поставщиков их столько же, сколько продавцов.
  const { user } = useAuth();
  const didoxLabels: Record<string, string> = {
    DRAFT: tt('Черновик', 'Qoralama'), SENT: tt('Отправлен', 'Joʻnatilgan'),
    SIGNED: tt('Подписан', 'Imzolangan'), REJECTED: tt('Отклонён', 'Rad etilgan'),
  };
  const shipLabels: Record<string, string> = {
    PENDING: tt('Ожидает', 'Kutilmoqda'), ASSIGNED: tt('Назначен', 'Tayinlangan'),
    IN_TRANSIT: tt('В пути', 'Yoʻlda'), DELIVERED: tt('Доставлено', 'Yetkazilgan'),
    RETURNED: tt('Возврат', 'Qaytarilgan'),
  };
  const statusLabels: Record<string, string> = {
    PENDING: tt('Новый', 'Yangi'), CONFIRMED: tt('Подтверждён', 'Tasdiqlangan'),
    PROCESSING: tt('В обработке', 'Qayta ishlanmoqda'), SHIPPED: tt('Отгружен', 'Joʻnatilgan'),
    DELIVERED: tt('Доставлен', 'Yetkazilgan'), CANCELLED: tt('Отменён', 'Bekor qilingan'),
  };
  const [tab, setTab] = useState<'products' | 'import' | 'offers' | 'contracts' | 'tariffs' | 'orders' | 'leads' | 'promotions' | 'requisites' | 'profile'>('products');
  // Ссылки из уведомлений ведут сразу на нужную вкладку (?tab=requisites).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    // Адрес доступен только в браузере — после гидратации, не при рендере.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (t === 'requisites' || t === 'orders') setTab(t);
  }, []);
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [orderFilter, setOrderFilter] = useState<'all' | 'preorder' | 'active' | 'SHIPPED' | 'DELIVERED'>('all');
  const [categories, setCategories] = useState<Category[]>([]);
  // null — ещё не знаем: баннер не мигает у проверенного продавца при загрузке.
  const [verified, setVerified] = useState<boolean | null>(null);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [deliveryOrder, setDeliveryOrder] = useState<any | null>(null);
  const [editingPromo, setEditingPromo] = useState<any | null>(null);
  const [bulkPhotos, setBulkPhotos] = useState(false);
  const [productFilter, setProductFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());

  const load = () => {
    api.get('/seller/stats').then((r) => setStats(r.data)).catch(() => {});
    api.get('/auth/me').then((me) => {
      setVerified(!!me.data.isVerified);
      // Все свои товары: счётчики, фильтры и проверка ИКПУ считаются по списку.
      // При 100 оптовик с прайсом на сотни позиций видел только часть.
      // shortcut: одним запросом, без постраничной загрузки — хватит до нескольких тысяч позиций.
      return api.get('/products', { params: { sellerId: me.data.id, limit: 5000 } }).then((r) => setProducts(r.data.products));
    });
    api.get('/orders').then((r) => setOrders(r.data));
    api.get('/categories').then((r) => setCategories(r.data));
    api.get('/promotions/mine').then((r) => setPromotions(r.data)).catch(() => {});
  };
  useEffect(load, []);

  const del = async (id: string) => {
    if (!confirm(tt('Удалить товар?', 'Mahsulot oʻchirilsinmi?'))) return;
    await api.delete(`/products/${id}`);
    toast.success(tt('Удалено', 'Oʻchirildi'));
    load();
  };

  // Снять с продажи / вернуть в каталог без удаления (распродан → скрыть,
  // поступил → вернуть). PATCH требует categoryId, поэтому шлём его вместе.
  const toggleActive = async (p: any) => {
    const next = !(p.isActive ?? true);
    try {
      await api.put(`/products/${p.id}`, { name: p.name, description: p.description, categoryId: p.categoryId, price: Number(p.price), isActive: next });
      toast.success(next ? tt('Товар в каталоге', 'Mahsulot katalogda') : tt('Снят с продажи', 'Sotuvdan olindi'));
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    }
  };

  // Массовое вкл/выкл выбранных товаров (распродал партию — снять пачкой,
  // поступила поставка — вернуть пачкой).
  const bulkSetActive = async (next: boolean) => {
    const ids = [...selectedProducts];
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => {
        const p: any = products.find((x) => x.id === id);
        return api.put(`/products/${id}`, { name: p.name, description: p.description, categoryId: p.categoryId, price: Number(p.price), isActive: next });
      }));
      toast.success(next ? tt('Возвращены в каталог', 'Katalogga qaytarildi') : tt('Сняты с продажи', 'Sotuvdan olindi'));
      setSelectedProducts(new Set());
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    }
  };

  const toggleSelect = (id: string) =>
    setSelectedProducts((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const setStatus = async (id: string, status: string) => {
    await api.patch(`/orders/${id}/status`, { status });
    toast.success(tt('Статус обновлён', 'Holat yangilandi'));
    load();
  };

  // Подтверждение наличия по предзаказу «под заказ»: снимает блок оплаты у покупателя.
  const confirmAvail = async (id: string) => {
    try {
      await api.post(`/orders/${id}/confirm-availability`);
      toast.success(tt('Наличие подтверждено — покупатель может оплатить', 'Mavjudlik tasdiqlandi — xaridor toʻlashi mumkin'));
      load();
    } catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };

  // Оплата по счёту пришла на расчётный счёт: отмечает сам продавец.
  const markTransfer = async (id: string) => {
    if (!confirm(tt('Подтвердить, что оплата по вашему счёту поступила на расчётный счёт?', 'Hisobingiz boʻyicha toʻlov hisob raqamingizga kelib tushganini tasdiqlaysizmi?'))) return;
    try {
      await api.post(`/orders/${id}/transfer-paid`, {});
      toast.success(tt('Оплата отмечена — покупатель получил уведомление', 'Toʻlov belgilandi — xaridorga xabar yuborildi'));
      load();
    } catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };

  // Ответ содержит список документов: их по одному на продавца, и продавцу
  // возвращается ровно его собственный.
  const sendDidox = async (id: string) => {
    try {
      const { data } = await api.post(`/didox/send/${id}`);
      const doc = data.documents?.[0];
      toast.success(`${tt('Отправлено в Didox', 'Didoxga yuborildi')} (${data.mode}): ${didoxLabels[doc?.didoxStatus] ?? doc?.didoxStatus ?? '—'}`);
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка ЭДО', 'EDI xatosi'));
    }
  };
  const downloadInvoice = async (id: string) => {
    try {
      const { data } = await api.get(`/orders/${id}/invoice`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${id.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error(tt('Не удалось получить счёт', 'Hisobni olib boʻlmadi'));
    }
  };
  const syncDidox = async (id: string) => {
    try {
      const { data } = await api.get(`/didox/status/${id}`);
      const doc = data.documents?.[0];
      toast.success(`${tt('Статус Didox', 'Didox holati')}: ${didoxLabels[doc?.didoxStatus] ?? doc?.didoxStatus ?? '—'}`);
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка ЭДО', 'EDI xatosi'));
    }
  };
  const signEimzo = async (id: string) => {
    try {
      const { data } = await api.get(`/eimzo/prepare/${id}`);
      const pkcs7 = await signWithEimzo(data.documentBase64);
      await api.post(`/eimzo/sign/${id}`, { pkcs7 });
      toast.success(tt('Документ подписан ЭЦП (E-imzo)', 'Hujjat ERI (E-imzo) bilan imzolandi'));
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка подписания', 'Imzolash xatosi'));
    }
  };

  const delPromo = async (id: string) => {
    if (!confirm(tt('Удалить акцию?', 'Aksiya oʻchirilsinmi?'))) return;
    await api.delete(`/promotions/${id}`);
    toast.success(tt('Удалено', 'Oʻchirildi'));
    load();
  };
  const togglePromo = async (p: any) => {
    await api.patch(`/promotions/${p.id}`, { title: p.title, isActive: !p.isActive });
    load();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6">
        <span className="eyebrow">{tt('Кабинет', 'Kabinet')}</span>
        <h1 className="mt-3 section-title">{tt('Продавец', 'Sotuvchi')}</h1>
      </div>

      {/* До проверки товары не видны покупателям и заказать их нельзя — без
          этого продавец решил бы, что каталог сломан. */}
      {verified === false && (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="font-semibold">{tt('Аккаунт на проверке', 'Akkaunt tekshiruvda')}</div>
          <p className="mt-1">
            {tt(
              'Пока администратор не проверит лицензию, покупатели не видят ваши товары и не могут их заказать. Каталог, прайс и предложения можно готовить уже сейчас — после проверки всё появится на витрине само.',
              'Administrator litsenziyani tekshirmaguncha xaridorlar mahsulotlaringizni koʻrmaydi va buyurtma bera olmaydi. Katalog, narxlar va takliflarni hozirdanoq tayyorlashingiz mumkin — tekshiruvdan soʻng hammasi vitrinada oʻzi paydo boʻladi.',
            )}
          </p>
          <button className="btn-secondary mt-3" onClick={() => setTab('profile')}>{tt('Загрузить лицензию', 'Litsenziyani yuklash')}</button>
        </div>
      )}

      {tab !== 'requisites' && <RequisitesReminder onOpen={() => setTab('requisites')} />}
      <CommissionBadge />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={tt('Оборот', 'Aylanma')} value={formatMoney(stats?.revenue ?? 0)} accent icon={TrendingUp} />
        <StatCard label={tt('Товаров', 'Mahsulotlar')} value={String(stats?.productsCount ?? products.length)} icon={Package} />
        <StatCard label={tt('Заказов', 'Buyurtmalar')} value={String(stats?.ordersCount ?? 0)} icon={ShoppingCart} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <TopProductsBar data={stats?.topProducts ?? []} />
        <WeeklyBars data={stats?.ordersByWeek ?? []} />
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-slate-200">
        {[['products', tt('Товары', 'Mahsulotlar')], ['import', tt('Импорт прайса', 'Narxnoma importi')], ['offers', tt('Мои офферы', 'Mening takliflarim')], ['contracts', tt('Договорные цены', 'Shartnoma narxlari')], ['tariffs', tt('Доставка', 'Yetkazib berish')], ['orders', tt('Заказы', 'Buyurtmalar')], ['leads', tt('Заявки', 'Arizalar')], ['promotions', `${tt('Акции', 'Aksiyalar')}${promotions.length ? ` (${promotions.length})` : ''}`], ['requisites', tt('Реквизиты', 'Rekvizitlar')], ['profile', tt('Профиль', 'Profil')]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k as any)}
            className={`whitespace-nowrap px-4 py-2 font-medium ${tab === k ? 'border-b-2 border-teal-600 text-teal-700' : 'text-ink-muted'}`}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'products' && (() => {
        const activeCount = products.filter((p: any) => p.isActive ?? true).length;
        const inactiveCount = products.length - activeCount;
        const filtered = products.filter((p: any) => {
          const a = p.isActive ?? true;
          return productFilter === 'all' ? true : productFilter === 'active' ? a : !a;
        });
        const allSelected = filtered.length > 0 && filtered.every((p) => selectedProducts.has(p.id));
        const toggleAll = () => setSelectedProducts((s) => {
          const n = new Set(s);
          if (allSelected) filtered.forEach((p) => n.delete(p.id));
          else filtered.forEach((p) => n.add(p.id));
          return n;
        });
        const chips: [typeof productFilter, string, number][] = [
          ['all', tt('Все', 'Barchasi'), products.length],
          ['active', tt('В каталоге', 'Katalogda'), activeCount],
          ['inactive', tt('Снятые', 'Olingan'), inactiveCount],
        ];
        return (
        <div className="mt-6">
          <SyncPanel />
          <div className="mb-4 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><Plus size={16} /> {tt('Добавить товар', 'Mahsulot qoʻshish')}</button>
            <button className="btn-secondary" onClick={() => setBulkPhotos(true)}><Upload size={16} /> {tt('Фото пачкой', 'Fotolar toʻplami')}</button>
          </div>

          {/* Онбординг: пустой кабинет нового продавца — что сделать в первую очередь. */}
          {products.length === 0 && (
            <div className="mb-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-5 dark:border-teal-900/50 dark:bg-teal-950/20">
              <div className="font-heading text-lg font-bold">{tt('Начните продавать на VetHub', 'VetHubʼda sotishni boshlang')}</div>
              <p className="mt-1 text-sm text-ink-muted">{tt('Три шага, чтобы ваши товары появились в каталоге и покупатели смогли оформить заказ.', 'Mahsulotlaringiz katalogda paydo boʻlishi va xaridorlar buyurtma bera olishi uchun uch qadam.')}</p>
              <ol className="mt-3 space-y-2 text-sm">
                <li className="flex gap-2"><span className="font-semibold text-teal-700">1.</span> {tt('Добавьте первый товар — название, цена, остаток, фото и сертификат.', 'Birinchi mahsulotni qoʻshing — nomi, narxi, qoldiq, foto va sertifikat.')}</li>
                <li className="flex gap-2"><span className="font-semibold text-teal-700">2.</span> {tt('Заполните реквизиты юрлица — подставятся в счёт и договор.', 'Yuridik shaxs rekvizitlarini toʻldiring — hisob va shartnomaga qoʻyiladi.')}</li>
                <li className="flex gap-2"><span className="font-semibold text-teal-700">3.</span> {tt('Загрузите лицензию в профиле — после проверки товары появятся в каталоге.', 'Profilda litsenziyani yuklang — tekshiruvdan soʻng mahsulotlar katalogda paydo boʻladi.')}</li>
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><Plus size={16} /> {tt('Добавить первый товар', 'Birinchi mahsulot')}</button>
                <button className="btn-secondary" onClick={() => setTab('requisites')}>{tt('Реквизиты', 'Rekvizitlar')}</button>
                <button className="btn-secondary" onClick={() => setTab('profile')}>{tt('Профиль и лицензия', 'Profil va litsenziya')}</button>
                <Link href="/guide#seller" className="btn-ghost">{tt('Инструкция со скриншотами', 'Skrinshotli qoʻllanma')}</Link>
              </div>
            </div>
          )}

          {/* Без кода ИКПУ по товару не выписать ЭСФ и не пробить фискальный чек. */}
          {(() => {
            const noMxik = products.filter((p: any) => !p.mxikCode).length;
            return noMxik > 0 ? (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200" role="status">
                {tt(
                  `У ${noMxik} из ${products.length} товаров нет кода ИКПУ — без него нельзя выписать ЭСФ и пробить фискальный чек. Добавьте код в карточке товара или колонкой «Код ИКПУ» при загрузке прайса.`,
                  `${products.length} ta mahsulotdan ${noMxik} tasida MXIK kodi yoʻq — usiz EHF va fiskal chek chiqarib boʻlmaydi. Kodni mahsulot kartochkasida yoki prays yuklashda «MXIK kodi» ustuni orqali qoʻshing.`,
                )}
              </div>
            ) : null;
          })()}

          {/* Фильтр по статусу в каталоге со счётчиками */}
          {products.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {chips.map(([k, label, cnt]) => (
              <button key={k} onClick={() => setProductFilter(k)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${productFilter === k ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-950/40' : 'border-slate-200 text-ink-muted hover:border-teal-200'}`}>
                {label} <span className="opacity-70">· {cnt}</span>
              </button>
            ))}
          </div>
          )}

          {/* Панель массовых действий над выбранными */}
          {selectedProducts.size > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-2 text-sm dark:bg-teal-950/30">
              <span className="font-medium">{tt('Выбрано', 'Tanlangan')}: {selectedProducts.size}</span>
              <button className="btn-secondary !py-1 text-xs" onClick={() => bulkSetActive(true)}>{tt('Вернуть в каталог', 'Katalogga qaytarish')}</button>
              <button className="btn-secondary !py-1 text-xs" onClick={() => bulkSetActive(false)}>{tt('Снять с продажи', 'Sotuvdan olish')}</button>
              <button className="btn-ghost !py-1 text-xs" onClick={() => setSelectedProducts(new Set())}>{tt('Сбросить', 'Bekor qilish')}</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-ink-subtle">
                <tr className="border-b border-slate-100">
                  <th className="w-8 py-2"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label={tt('Выбрать все', 'Barchasini tanlash')} /></th>
                  <th className="py-2">{tt('Название', 'Nomi')}</th><th>{tt('Цена', 'Narx')}</th><th>{tt('Наличие', 'Mavjudlik')}</th><th>{tt('В каталоге', 'Katalogda')}</th><th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-ink-subtle">{tt('Нет товаров в этой категории', 'Bu turkumda mahsulot yoʻq')}</td></tr>
                ) : filtered.map((p) => {
                  const active = (p as any).isActive ?? true;
                  return (
                  <tr key={p.id} className={`border-b border-slate-50 ${active ? '' : 'opacity-60'}`}>
                    <td><input type="checkbox" checked={selectedProducts.has(p.id)} onChange={() => toggleSelect(p.id)} aria-label={p.name} /></td>
                    <td className="py-2">{p.name}</td>
                    <td>{formatMoney(p.price)}</td>
                    <td>{p.inStock ? ((p as any).stockQty != null ? `${(p as any).stockQty} ${tt('шт', 'dona')}` : tt('В наличии', 'Mavjud')) : tt('Под заказ', 'Buyurtma asosida')}</td>
                    <td>
                      {/* Переключатель: снять с продажи / вернуть без удаления. */}
                      <button
                        onClick={() => toggleActive(p)}
                        title={active ? tt('Снять с продажи', 'Sotuvdan olish') : tt('Вернуть в каталог', 'Katalogga qaytarish')}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${active ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${active ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </td>
                    <td className="flex gap-2 py-2">
                      <button className="btn-ghost !px-2 !py-1" onClick={() => setEditing({ ...EMPTY, ...p, animalType: p.animalType ?? '' })}><Pencil size={15} /></button>
                      <button className="btn-ghost !px-2 !py-1 text-red-500" onClick={() => del(p.id)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        );
      })()}

      {bulkPhotos && <SellerBulkPhotos products={products} onClose={() => setBulkPhotos(false)} onSaved={() => { setBulkPhotos(false); load(); }} />}

      {tab === 'import' && <SellerImportPanel onDone={load} />}

      {tab === 'offers' && <SellerOffersPanel />}

      {tab === 'leads' && <SellerLeadsPanel />}

      {tab === 'requisites' && <SellerRequisitesPanel />}

      {tab === 'profile' && <ProfilePanel role="SELLER" />}

      {tab === 'contracts' && <SellerContractsPanel />}

      {tab === 'tariffs' && <SellerTariffsPanel />}

      {tab === 'orders' && (
        <div className="mt-6">
          <div className="mb-3 flex justify-end"><ReconciliationButton /></div>
          {/* Фильтр по стадии: чтобы отделять новые/активные заказы от уже
              отгруженных и закрытых — иначе список смешивает всё вперемешку. */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {([
              ['all', tt('Все', 'Barchasi')],
              ['preorder', tt('Предзаказы', 'Oldindan buyurtma')],
              ['active', tt('Активные', 'Faol')],
              ['SHIPPED', tt('Отгружено', 'Joʻnatilgan')],
              ['DELIVERED', tt('Завершённые', 'Yakunlangan')],
            ] as const).map(([k, l]) => {
              const cnt = k === 'all' ? orders.length
                : k === 'preorder' ? orders.filter((o) => o.status === 'PENDING' && o.requiresConfirmation).length
                : k === 'active' ? orders.filter((o) => !['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(o.status)).length
                : orders.filter((o) => o.status === k).length;
              return (
                <button key={k} onClick={() => setOrderFilter(k)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${orderFilter === k ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-950/40' : 'border-slate-200 text-ink-muted hover:border-teal-200'}`}>
                  {l}{cnt ? ` (${cnt})` : ''}
                </button>
              );
            })}
          </div>
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-ink-subtle">
              <tr className="border-b border-slate-100"><th className="py-2">№</th><th>{tt('Дата', 'Sana')}</th><th>{tt('Покупатель', 'Xaridor')}</th><th>{tt('Сумма', 'Summa')}</th><th>{tt('Статус', 'Holat')}</th><th>{tt('ЭДО (Didox)', 'EDI (Didox)')}</th><th>{tt('Доставка', 'Yetkazib berish')}</th></tr>
            </thead>
            <tbody>
              {orders
                .filter((o) =>
                  orderFilter === 'all' ? true
                  : orderFilter === 'preorder' ? o.status === 'PENDING' && o.requiresConfirmation
                  : orderFilter === 'active' ? !['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(o.status)
                  : o.status === orderFilter)
                .map((o) => (
                <tr key={o.id} className="border-b border-slate-50">
                  <td className="py-2 font-mono text-xs">{o.id.slice(0, 8)}</td>
                  <td className="whitespace-nowrap text-xs text-ink-muted">
                    {new Date(o.createdAt).toLocaleDateString('ru-RU')}
                    <div className="text-ink-subtle">{new Date(o.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</div>
                  </td>
                  <td>{o.buyerName}<div className="text-xs text-ink-subtle">{o.buyerPhone}</div></td>
                  <td className="font-semibold">{formatMoney(o.total)}</td>
                  <td>
                    {o.requiresConfirmation && o.status === 'PENDING' && (
                      <div className="mb-1 flex flex-col items-start gap-1">
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">{tt('Предзаказ «под заказ»', 'Oldindan buyurtma')}</span>
                        <button className="btn-secondary !px-2.5 !py-1 text-xs" onClick={() => confirmAvail(o.id)}>{tt('Подтвердить наличие', 'Mavjudligini tasdiqlash')}</button>
                      </div>
                    )}
                    <select className="input !h-9 !w-auto" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>
                      {Object.entries(statusLabels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </td>
                  <td>
                    {ownInvoice<any>(o, user?.id)?.didoxStatus ? (
                      <span className="inline-flex items-center gap-2">
                        <span className={`rounded-md px-2 py-0.5 text-xs ${ownInvoice<any>(o, user?.id).didoxStatus === 'SIGNED' ? 'bg-teal-100 text-teal-700' : ownInvoice<any>(o, user?.id).didoxStatus === 'REJECTED' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
                          {didoxLabels[ownInvoice<any>(o, user?.id).didoxStatus] ?? ownInvoice<any>(o, user?.id).didoxStatus}
                        </span>
                        {ownInvoice<any>(o, user?.id).didoxStatus === 'SENT' && (
                          <button className="btn-ghost !px-2 !py-1 text-xs text-teal-700" onClick={() => signEimzo(o.id)}>{tt('Подписать ЭЦП', 'ERI bilan imzolash')}</button>
                        )}
                        <button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => syncDidox(o.id)}>{tt('Обновить', 'Yangilash')}</button>
                      </span>
                    ) : (
                      <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => sendDidox(o.id)}>{tt('Отправить в ЭДО', 'EDIga yuborish')}</button>
                    )}
                    {/* Свой счёт PDF: сервер отдаёт продавцу только его часть заказа. */}
                    <button className="btn-ghost ml-1 !px-2 !py-1 text-xs" onClick={() => downloadInvoice(o.id)}>{tt('Счёт PDF', 'Hisob PDF')}</button>
                    {/* Платёжки покупателя, счёт-фактуры и акты — на странице заказа. */}
                    <Link href={`/orders/${o.id}`} className="btn-ghost ml-1 !px-2 !py-1 text-xs text-teal-700">{tt('Оплата и документы', 'Toʻlov va hujjatlar')}</Link>
                    {o.transferPayments?.length ? (
                      <span className="ml-1 rounded-md bg-teal-100 px-2 py-0.5 text-xs text-teal-700">{tt('Оплачено перечислением', 'Oʻtkazma orqali toʻlangan')}</span>
                    ) : o.status !== 'CANCELLED' && !o.payments?.some((p: any) => p.status === 'PAID') ? (
                      <button className="btn-ghost ml-1 !px-2 !py-1 text-xs" onClick={() => markTransfer(o.id)}>{tt('Оплата получена', 'Toʻlov olindi')}</button>
                    ) : null}
                  </td>
                  <td>
                    {ownShipment<any>(o, user?.id) ? (
                      <button className="inline-flex items-center gap-1" onClick={() => setDeliveryOrder(o)}>
                        <span className={`rounded-md px-2 py-0.5 text-xs ${ownShipment<any>(o, user?.id).status === 'DELIVERED' ? 'bg-teal-100 text-teal-700' : ownShipment<any>(o, user?.id).status === 'RETURNED' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
                          {shipLabels[ownShipment<any>(o, user?.id).status] ?? ownShipment<any>(o, user?.id).status}
                        </span>
                      </button>
                    ) : (
                      <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => setDeliveryOrder(o)}>{tt('Оформить', 'Rasmiylashtirish')}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && <div className="py-10 text-center text-ink-subtle">{tt('Заказов пока нет', 'Hozircha buyurtmalar yoʻq')}</div>}
          </div>
        </div>
      )}

      {tab === 'promotions' && (
        <div className="mt-6">
          <button className="btn-primary mb-4" onClick={() => setEditingPromo({ title: '', description: '', productId: '', discountPercent: 10, endsAt: '', isActive: true })}>
            <Plus size={16} /> {tt('Новая акция', 'Yangi aksiya')}
          </button>
          <div className="grid gap-3 md:grid-cols-2">
            {promotions.map((p) => (
              <div key={p.id} className="card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold">{p.title} <span className="text-secondary">-{p.discountPercent}%</span></div>
                    {p.description && <p className="text-sm text-ink-muted">{p.description}</p>}
                    {p.endsAt && <div className="text-xs text-ink-subtle">{tt('до', 'gacha')} {new Date(p.endsAt).toLocaleDateString('ru-RU')}</div>}
                  </div>
                  <div className="flex gap-1">
                    <button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => togglePromo(p)}>{p.isActive ? tt('Выкл', 'Oʻchirish') : tt('Вкл', 'Yoqish')}</button>
                    <button className="btn-ghost !px-2 !py-1 text-red-500" onClick={() => delPromo(p.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
                <span className={`mt-2 inline-block rounded-md px-2 py-0.5 text-xs ${p.isActive ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-ink-subtle'}`}>{p.isActive ? tt('Активна', 'Faol') : tt('Отключена', 'Oʻchirilgan')}</span>
              </div>
            ))}
          </div>
          {promotions.length === 0 && <div className="py-10 text-center text-ink-subtle">{tt('Акций пока нет', 'Hozircha aksiyalar yoʻq')}</div>}
        </div>
      )}

      {editing && (
        <ProductForm
          initial={editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}

      {deliveryOrder && (
        <DeliveryForm
          order={deliveryOrder}
          onClose={() => setDeliveryOrder(null)}
          onSaved={() => { setDeliveryOrder(null); load(); }}
        />
      )}

      {editingPromo && (
        <PromotionForm
          initial={editingPromo}
          products={products}
          onClose={() => setEditingPromo(null)}
          onSaved={() => { setEditingPromo(null); load(); }}
        />
      )}
    </div>
  );
}

function PromotionForm({ initial, products, onClose, onSaved }: any) {
  const { tt } = useI18n();
  const [form, setForm] = useState<any>(initial);
  const [saving, setSaving] = useState(false);
  const upd = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.title) return toast.error(tt('Укажите название акции', 'Aksiya nomini kiriting'));
    setSaving(true);
    const payload = {
      title: form.title,
      description: form.description || undefined,
      productId: form.productId || undefined,
      discountPercent: Number(form.discountPercent) || 0,
      endsAt: form.endsAt || undefined,
      isActive: form.isActive,
    };
    try {
      if (form.id) await api.patch(`/promotions/${form.id}`, payload);
      else await api.post('/promotions', payload);
      toast.success(tt('Сохранено', 'Saqlandi'));
      onSaved();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
      <div className="my-8 w-full max-w-md rounded-2xl bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-heading text-lg font-bold">{form.id ? tt('Редактировать акцию', 'Aksiyani tahrirlash') : tt('Новая акция', 'Yangi aksiya')}</h3>
          <button onClick={onClose}><X size={20} /></button>
        </div>
        <div className="space-y-3">
          <input className="input" placeholder={tt('Название акции', 'Aksiya nomi')} value={form.title} onChange={(e) => upd('title', e.target.value)} />
          <textarea className="input !h-auto py-2" rows={2} placeholder={tt('Описание', 'Tavsif')} value={form.description} onChange={(e) => upd('description', e.target.value)} />
          <select className="input" value={form.productId} onChange={(e) => upd('productId', e.target.value)}>
            <option value="">{tt('Все товары (общая акция)', 'Barcha mahsulotlar (umumiy aksiya)')}</option>
            {products.map((p: Product) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input className="input" type="number" placeholder={tt('Скидка %', 'Chegirma %')} value={form.discountPercent || ''} onChange={(e) => upd('discountPercent', e.target.value)} />
            <input className="input" type="date" value={form.endsAt ? String(form.endsAt).slice(0, 10) : ''} onChange={(e) => upd('endsAt', e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => upd('isActive', e.target.checked)} className="h-4 w-4 accent-teal-600" />
            {tt('Активна', 'Faol')}
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>{tt('Отмена', 'Bekor qilish')}</button>
          <button className="btn-primary" disabled={saving} onClick={save}>{saving ? '…' : tt('Сохранить', 'Saqlash')}</button>
        </div>
      </div>
    </div>
  );
}

function SyncPanel() {
  const { tt } = useI18n();
  const [key, setKey] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { api.get('/sync/key').then((r) => setKey(r.data.syncApiKey)).finally(() => setLoaded(true)); }, []);
  const gen = async () => {
    const { data } = await api.post('/sync/key');
    setKey(data.syncApiKey);
    toast.success(tt('Ключ сгенерирован', 'Kalit yaratildi'));
  };
  if (!loaded) return null;
  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api';
  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
      <div className="mb-1 font-semibold">{tt('Синхронизация 1С / ERP', '1C / ERP sinxronizatsiyasi')}</div>
      <p className="text-ink-muted">{tt('Обновляйте цены и остатки автоматически. Укажите «Код в 1С» у товаров и отправляйте прайс на:', 'Narx va qoldiqlarni avtomatik yangilang. Mahsulotlarga «1C kodi»ni koʻrsating va narxnomani quyidagiga yuboring:')}</p>
      <code className="mt-1 block break-all rounded bg-white px-2 py-1 text-xs">POST {apiBase}/sync/price · {tt('заголовок', 'sarlavha')} X-Sync-Key</code>
      <div className="mt-2 flex items-center gap-2">
        {key ? (
          <input className="input !h-9 flex-1 font-mono text-xs" readOnly value={key} onFocus={(e) => e.target.select()} />
        ) : (
          <span className="text-ink-subtle">{tt('Ключ ещё не создан', 'Kalit hali yaratilmagan')}</span>
        )}
        <button className="btn-secondary !py-1.5 text-xs" onClick={gen}>{key ? tt('Обновить ключ', 'Kalitni yangilash') : tt('Создать ключ', 'Kalit yaratish')}</button>
      </div>
    </div>
  );
}

function DeliveryForm({ order, onClose, onSaved }: any) {
  const { user } = useAuth();
  const { tt } = useI18n();
  const shipMethods: Record<string, string> = {
    COURIER: tt('Курьер', 'Kuryer'), PICKUP: tt('Самовывоз', 'Oʻzi olib ketish'),
    TRANSPORT: tt('Транспортная компания', 'Transport kompaniyasi'),
  };
  const shipLabels: Record<string, string> = {
    PENDING: tt('Ожидает', 'Kutilmoqda'), ASSIGNED: tt('Назначен', 'Tayinlangan'),
    IN_TRANSIT: tt('В пути', 'Yoʻlda'), DELIVERED: tt('Доставлено', 'Yetkazilgan'),
    RETURNED: tt('Возврат', 'Qaytarilgan'),
  };
  const s = ownShipment<any>(order, user?.id) ?? {};
  const [form, setForm] = useState<any>({
    method: s.method ?? 'COURIER', status: s.status ?? 'PENDING',
    city: s.city ?? '', address: s.address ?? '',
    recipientName: s.recipientName ?? order.buyerName ?? '', recipientPhone: s.recipientPhone ?? order.buyerPhone ?? '',
    cost: s.cost ?? 0, carrier: s.carrier ?? '', trackingNumber: s.trackingNumber ?? '',
    estimatedDate: s.estimatedDate ? String(s.estimatedDate).slice(0, 10) : '',
  });
  const [saving, setSaving] = useState(false);
  const upd = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await api.post(`/orders/${order.id}/shipments`, {
        ...form, cost: Number(form.cost) || 0,
        estimatedDate: form.estimatedDate || undefined,
      });
      toast.success(tt('Доставка сохранена', 'Yetkazib berish saqlandi'));
      onSaved();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
      <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-heading text-xl font-bold">{tt('Доставка заказа', 'Buyurtma yetkazib berish')} #{order.id.slice(0, 8)}</h3>
          <button onClick={onClose}><X size={20} /></button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <select className="input" value={form.method} onChange={(e) => upd('method', e.target.value)}>
            {Object.entries(shipMethods).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="input" value={form.status} onChange={(e) => upd('status', e.target.value)}>
            {Object.entries(shipLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input className="input" placeholder={tt('Город', 'Shahar')} value={form.city} onChange={(e) => upd('city', e.target.value)} />
          <input className="input" placeholder={tt('Адрес', 'Manzil')} value={form.address} onChange={(e) => upd('address', e.target.value)} />
          <input className="input" placeholder={tt('Получатель', 'Qabul qiluvchi')} value={form.recipientName} onChange={(e) => upd('recipientName', e.target.value)} />
          <input className="input" placeholder={tt('Телефон получателя', 'Qabul qiluvchi telefoni')} value={form.recipientPhone} onChange={(e) => upd('recipientPhone', e.target.value)} />
          <input className="input" placeholder={tt('Перевозчик / ТК', 'Tashuvchi / Transport kompaniyasi')} value={form.carrier} onChange={(e) => upd('carrier', e.target.value)} />
          <input className="input" placeholder={tt('Трек-номер', 'Trek raqami')} value={form.trackingNumber} onChange={(e) => upd('trackingNumber', e.target.value)} />
          <input className="input" type="number" placeholder={tt('Стоимость доставки', 'Yetkazib berish narxi')} value={form.cost || ''} onChange={(e) => upd('cost', e.target.value)} />
          <input className="input" type="date" value={form.estimatedDate} onChange={(e) => upd('estimatedDate', e.target.value)} />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>{tt('Отмена', 'Bekor qilish')}</button>
          <button className="btn-primary" disabled={saving} onClick={save}>{saving ? '…' : tt('Сохранить', 'Saqlash')}</button>
        </div>
      </div>
    </div>
  );
}

function ProductForm({ initial, categories, onClose, onSaved }: any) {
  const { tt } = useI18n();
  const [form, setForm] = useState<any>(initial);
  const [saving, setSaving] = useState(false);
  const imgInput = useRef<HTMLInputElement>(null);
  const certInput = useRef<HTMLInputElement>(null);

  const upd = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const upload = async (file: File, kind: 'image' | 'certificate') => {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { data } = await api.post(`/uploads?kind=${kind}`, fd);
      if (kind === 'image') upd('images', [...form.images, data.url]);
      else upd('certificates', [...form.certificates, data.url]);
      toast.success(tt('Файл загружен', 'Fayl yuklandi'));
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка загрузки', 'Yuklash xatosi'));
    }
  };

  const save = async () => {
    if (!form.categoryId) return toast.error(tt('Выберите категорию', 'Kategoriyani tanlang'));
    setSaving(true);
    const payload = {
      name: form.name, nameUz: form.nameUz, description: form.description, descriptionUz: form.descriptionUz,
      categoryId: form.categoryId, price: Number(form.price), activeSubstance: form.activeSubstance || undefined,
      manufacturer: form.manufacturer || undefined, form: form.form || undefined,
      animalType: form.animalType || undefined, inStock: form.inStock, minOrder: Number(form.minOrder) || 1,
      images: form.images, certificates: form.certificates, isPromotion: form.isPromotion, promotionText: form.promotionText || undefined,
      externalId: form.externalId || undefined,
      // Пустая строка очищает код на сервере.
      mxikCode: form.mxikCode ?? '', packageCode: form.packageCode ?? '',
      // Остаток: пусто → не отслеживаем (только флаг «В наличии»); число → учёт кол-ва.
      stockQty: form.stockQty === '' || form.stockQty == null ? undefined : Number(form.stockQty),
    };
    try {
      if (form.id) await api.put(`/products/${form.id}`, payload);
      else await api.post('/products', payload);
      toast.success(tt('Сохранено', 'Saqlandi'));
      onSaved();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
      <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-heading text-xl font-bold">{form.id ? tt('Редактировать товар', 'Mahsulotni tahrirlash') : tt('Новый товар', 'Yangi mahsulot')}</h3>
          <button onClick={onClose}><X size={20} /></button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input sm:col-span-2" placeholder={tt('Название', 'Nomi')} value={form.name} onChange={(e) => upd('name', e.target.value)} />
          <textarea className="input !h-auto py-2 sm:col-span-2" rows={6} placeholder={tt('Описание. Строки «Показания: …», «Дозировка: …», «Хранение: …» покажутся на сайте таблицей', 'Tavsif. «Koʻrsatmalar: …», «Doza: …», «Saqlash: …» qatorlari saytda jadval boʻlib chiqadi')} value={form.description} onChange={(e) => upd('description', e.target.value)} />
          <select className="input" value={form.categoryId} onChange={(e) => upd('categoryId', e.target.value)}>
            <option value="">{tt('Категория…', 'Kategoriya…')}</option>
            {categories.map((c: Category) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className="input" type="number" placeholder={tt('Цена, сум', 'Narx, soʻm')} value={form.price || ''} onChange={(e) => upd('price', e.target.value)} />
          <input className="input" placeholder={tt('Активное вещество', 'Faol modda')} value={form.activeSubstance} onChange={(e) => upd('activeSubstance', e.target.value)} />
          <input className="input" placeholder={tt('Производитель', 'Ishlab chiqaruvchi')} value={form.manufacturer} onChange={(e) => upd('manufacturer', e.target.value)} />
          <input className="input" placeholder={tt('Форма выпуска', 'Chiqarish shakli')} value={form.form} onChange={(e) => upd('form', e.target.value)} />
          <select className="input" value={form.animalType} onChange={(e) => upd('animalType', e.target.value)}>
            <option value="">{tt('Животное…', 'Hayvon…')}</option>
            {([
              ['POULTRY', 'Птица', 'Parranda'],
              ['CATTLE', 'КРС (крупный рогатый скот)', 'Qoramol'],
              ['SMALL_RUMINANTS', 'МРС (овцы, козы)', 'Mayda mol (qoʻy, echki)'],
              ['HORSES', 'Лошади', 'Otlar'],
              ['PETS', 'Домашние животные', 'Uy hayvonlari'],
              ['OTHER', 'Другое', 'Boshqa'],
            ] as const).map(([v, ru, uz]) => <option key={v} value={v}>{tt(ru, uz)}</option>)}
          </select>
          <input className="input" type="number" placeholder={tt('Мин. заказ, шт', 'Min. buyurtma, dona')} value={form.minOrder || ''} onChange={(e) => upd('minOrder', e.target.value)} />
          <input className="input" type="number" min={0} placeholder={tt('Остаток, шт (если ведёте учёт)', 'Qoldiq, dona (agar hisob yuritilsa)')} value={form.stockQty ?? ''} onChange={(e) => upd('stockQty', e.target.value)} />
          <input className="input" placeholder={tt('Код в 1С (externalId)', '1C kodi (externalId)')} value={form.externalId} onChange={(e) => upd('externalId', e.target.value)} />
          <div>
            <input className="input" inputMode="numeric" placeholder={tt('Код ИКПУ (17 цифр)', 'MXIK kodi (17 raqam)')} value={form.mxikCode ?? ''} onChange={(e) => upd('mxikCode', e.target.value)} />
            <p className="mt-1 text-xs text-ink-subtle">
              {tt('Нужен для ЭСФ и фискального чека. Найти код: ', 'EHF va fiskal chek uchun kerak. Kodni topish: ')}
              <a href="https://tasnif.soliq.uz" target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">tasnif.soliq.uz</a>
            </p>
          </div>
          <input className="input" inputMode="numeric" placeholder={tt('Код упаковки (ИКПУ)', 'Qadoq kodi (MXIK)')} value={form.packageCode ?? ''} onChange={(e) => upd('packageCode', e.target.value)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.inStock} disabled={form.stockQty !== '' && form.stockQty != null} onChange={(e) => upd('inStock', e.target.checked)} className="h-4 w-4 accent-teal-600" /> {tt('В наличии', 'Mavjud')}<span className="text-xs text-ink-subtle">{form.stockQty !== '' && form.stockQty != null ? tt('(по остатку)', '(qoldiq boʻyicha)') : ''}</span></label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => imgInput.current?.click()}><Upload size={15} /> {tt('Фото', 'Foto')} ({form.images.length})</button>
          <input ref={imgInput} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'image')} />
          <button className="btn-secondary" onClick={() => certInput.current?.click()}><Upload size={15} /> {tt('Сертификат PDF', 'Sertifikat PDF')} ({form.certificates.length})</button>
          <input ref={certInput} type="file" accept="application/pdf" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'certificate')} />
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>{tt('Отмена', 'Bekor qilish')}</button>
          <button className="btn-primary" disabled={saving} onClick={save}>{saving ? '…' : tt('Сохранить', 'Saqlash')}</button>
        </div>
      </div>
    </div>
  );
}

export default function SellerDashboard() {
  return <RoleGuard role="SELLER"><SellerContent /></RoleGuard>;
}
