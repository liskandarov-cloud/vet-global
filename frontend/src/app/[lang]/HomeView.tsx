'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight, ShieldCheck, Beaker, Truck, Activity, Syringe, Pill, Sprout,
  SprayCan, Wheat, Microscope, Package, Star, FileText, Stethoscope,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Category, Product } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { pickVariety } from '@/lib/home-picks';
import { formatDate, formatMoney, ruPlural } from '@/lib/utils';

const HERO = 'https://images.unsplash.com/photo-1559056749-afb9dc6647ba?crop=entropy&cs=srgb&fm=jpg&q=85&w=1000';

const CAT_ICON: Record<string, any> = {
  vaccines: Syringe, antibiotics: Pill, vitamins: Sprout, disinfectants: SprayCan,
  'feed-additives': Wheat, diagnostics: Microscope, other: Package,
};

export interface Seller { id: string; company?: string; rating: number; productsCount: number; isVerified: boolean }
export interface Post { id: string; title: string; titleUz?: string | null; slug: string; excerpt?: string; excerptUz?: string | null; createdAt: string }

export interface HomeData {
  categories: Category[];
  promos: Product[];
  fresh: Product[];
  sellers: Seller[];
  posts: Post[];
  stats: { products: number; sellers: number; brands: number };
}

// Главная: данные собирает сервер (initial) — в HTML сразу категории, акции,
// поставщики и статьи, их видят поисковики. Если сервер их не получил
// (холодный старт API), браузер запрашивает сам, как раньше.
export default function HomeView({ initial }: { initial?: HomeData }) {
  const { t, tt, lang } = useI18n();
  const [categories, setCategories] = useState<Category[]>(initial?.categories ?? []);
  const [promos, setPromos] = useState<Product[]>(initial?.promos ?? []);
  const [fresh, setFresh] = useState<Product[]>(initial?.fresh ?? []);
  const [sellers, setSellers] = useState<Seller[]>(initial?.sellers ?? []);
  const [posts, setPosts] = useState<Post[]>(initial?.posts ?? []);
  const [stats, setStats] = useState(initial?.stats ?? { products: 0, sellers: 0, brands: 0 });

  useEffect(() => {
    if (initial) return;
    api.get('/categories').then((r) => setCategories(r.data)).catch(() => {});
    // Подборка по настоящим скидкам, а не по пометке isPromotion в карточке:
    // тот флаг продавец ставит вручную и со скидкой он не связан.
    api.get('/products', { params: { discounted: true, limit: 4 } }).then((r) => setPromos(r.data.products)).catch(() => {});
    api.get('/products', { params: { priceMin: 1, limit: 100 } }).then((r) => setFresh(pickVariety(r.data.products, 8))).catch(() => {});
    api.get('/sellers', { params: { verifiedOnly: true } }).then((r) => setSellers(r.data.slice(0, 3))).catch(() => {});
    api.get('/blog', { params: { limit: 3 } }).then((r) => setPosts(r.data.posts)).catch(() => {});
    // Реальные счётчики для hero.
    Promise.all([
      api.get('/products', { params: { limit: 1 } }).then((r) => r.data.total).catch(() => 0),
      api.get('/sellers').then((r) => (Array.isArray(r.data) ? r.data.length : 0)).catch(() => 0),
      api.get('/brands').then((r) => (Array.isArray(r.data) ? r.data.length : 0)).catch(() => 0),
    ]).then(([products, sellersCount, brands]) => setStats({ products, sellers: sellersCount, brands }));
  }, [initial]);

  return (
    <div>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-grid">
        <div className="absolute inset-0 bg-glow" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 md:grid-cols-[1.1fr_0.9fr] md:py-28">
          <div>
            <span className="eyebrow animate-up"><ShieldCheck size={14} /> {t('home.verified')}</span>
            <h1 className="mt-5 animate-up font-heading text-4xl font-extrabold leading-[1.05] md:text-6xl" style={{ animationDelay: '0.05s' }}>
              <span className="text-gradient">{tt('B2B-платформа', 'B2B-platforma')}</span><br />{tt('ветеринарных решений', 'veterinariya yechimlari')}
            </h1>
            <p className="mt-5 max-w-xl animate-up text-lg text-ink-muted" style={{ animationDelay: '0.1s' }}>
              {t('home.hero.subtitle')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3 animate-up" style={{ animationDelay: '0.15s' }}>
              <Link href="/catalog" className="btn-primary">{t('home.hero.cta')} <ArrowRight size={18} /></Link>
              <Link href="/consult" className="btn-secondary"><Stethoscope size={16} /> {tt('Ветконсультация', 'Vet maslahat')}</Link>
            </div>
            <div className="mt-12 grid max-w-lg grid-cols-3 gap-6 animate-up" style={{ animationDelay: '0.2s' }}>
              {[
                { icon: Beaker, value: stats.products ? `${stats.products}` : '—', label: 'Препаратов', labelUz: 'Preparatlar' },
                { icon: Truck, value: stats.sellers ? `${stats.sellers}` : '—', label: 'Поставщиков', labelUz: 'Yetkazib beruvchilar' },
                { icon: Package, value: stats.brands ? `${stats.brands}` : '—', label: 'Брендов', labelUz: 'Brendlar' },
              ].map((s) => (
                <div key={s.label}>
                  <div className="font-heading text-3xl font-extrabold text-ink">{s.value}</div>
                  <div className="text-sm text-ink-subtle">{tt(s.label, s.labelUz)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative animate-up" style={{ animationDelay: '0.15s' }}>
            <div className="animate-float overflow-hidden rounded-3xl border border-white/50 shadow-glow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HERO} alt="VetHub" className="h-full w-full object-cover" />
            </div>
            {/* floating chips (hidden on mobile to avoid horizontal overflow) */}
            <div className="glass absolute -left-4 top-8 hidden items-center gap-2 rounded-xl px-3 py-2 shadow-soft sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-600 text-white"><ShieldCheck size={16} /></span>
              <div className="text-xs"><div className="font-semibold">{tt('Проверенный', 'Tekshirilgan')}</div><div className="text-ink-subtle">{tt('поставщик', 'yetkazib beruvchi')}</div></div>
            </div>
            <div className="glass absolute -bottom-4 right-6 hidden items-center gap-2 rounded-xl px-3 py-2 shadow-soft sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-secondary text-white"><FileText size={16} /></span>
              <div className="text-xs"><div className="font-semibold">{tt('Сертификат', 'Sertifikat')}</div><div className="text-ink-subtle">{tt('качества PDF', 'sifat sertifikati')}</div></div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust strip ── */}
      <section className="border-y border-slate-100 bg-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, t: 'Проверенные поставщики', tUz: 'Tekshirilgan yetkazib beruvchilar', d: 'Верификация юрлиц и лицензий', dUz: 'Yuridik shaxslar va litsenziyalar tekshiruvi' },
            { icon: FileText, t: 'Сертификаты качества', tUz: 'Sifat sertifikatlari', d: 'PDF к каждому препарату', dUz: 'Har bir preparatga PDF' },
            { icon: Truck, t: 'Доставка и логистика', tUz: 'Yetkazib berish va logistika', d: 'Курьер, самовывоз, ТК', dUz: 'Kuryer, olib ketish, TK' },
            { icon: Activity, t: 'Прозрачные цены', tUz: 'Shaffof narxlar', d: 'Без переплат 15–40%', dUz: '15–40% ortiqcha toʻlovsiz' },
          ].map((f) => (
            <div key={f.t} className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><f.icon size={20} /></span>
              <div>
                <div className="font-semibold">{tt(f.t, f.tUz)}</div>
                <div className="text-sm text-ink-subtle">{tt(f.d, f.dUz)}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <span className="eyebrow">{tt('Каталог', 'Katalog')}</span>
            <h2 className="section-title mt-3">{t('home.categories')}</h2>
          </div>
          <Link href="/catalog" className="btn-ghost hidden sm:inline-flex">{t('common.all')} <ArrowRight size={16} /></Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {categories.map((c, i) => {
            const Icon = CAT_ICON[c.slug] ?? Package;
            return (
              <Link key={c.id} href={`/catalog?category=${c.slug}`}
                className="card card-hover animate-up flex flex-col items-center gap-3 p-5 text-center"
                style={{ animationDelay: `${i * 0.05}s` }}>
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-teal-50 to-emerald-50 text-teal-700"><Icon size={22} /></span>
                <span className="text-sm font-medium">{lang === 'uz' ? c.nameUz : c.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Promotions ── */}
      {promos.length > 0 && (
        <section className="bg-gradient-to-br from-slate-50 to-teal-50/40 py-16">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <span className="eyebrow" style={{ color: '#c2410c', background: '#ffedd5', borderColor: '#fed7aa' }}>{tt('Выгодно', 'Foydali')}</span>
                <h2 className="section-title mt-3">{t('home.promotions')}</h2>
              </div>
              <Link href="/promotions" className="btn-ghost hidden sm:inline-flex">{t('common.all')} <ArrowRight size={16} /></Link>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {promos.map((p, i) => (
                <div key={p.id} className="animate-up" style={{ animationDelay: `${i * 0.06}s` }}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── New arrivals ── */}
      {fresh.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <span className="eyebrow"><Package size={14} /> {tt('Новинки', 'Yangi')}</span>
              <h2 className="section-title mt-3">{tt('Новые поступления', 'Yangi tushumlar')}</h2>
            </div>
            <Link href="/catalog" className="btn-ghost hidden sm:inline-flex">{tt('Весь каталог', 'Butun katalog')} <ArrowRight size={16} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {fresh.map((p, i) => (
              <div key={p.id} className="animate-up" style={{ animationDelay: `${i * 0.04}s` }}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
          <Link href="/catalog" className="btn-ghost mt-6 sm:hidden">{tt('Весь каталог', 'Butun katalog')} <ArrowRight size={16} /></Link>
        </section>
      )}

      {/* ── Verified suppliers ── */}
      {sellers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16">
          <div className="mb-8">
            <span className="eyebrow"><ShieldCheck size={14} /> {tt('Доверие', 'Ishonch')}</span>
            <h2 className="section-title mt-3">{t('home.verified')}</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {sellers.map((s) => (
              <Link key={s.id} href={`/suppliers/${s.id}`} className="card card-hover flex items-center gap-4 p-5">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 font-heading text-xl font-bold text-white">
                  {(s.company ?? 'V').charAt(0)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 font-semibold">
                    <span className="truncate">{s.company ?? tt('Поставщик', 'Yetkazib beruvchi')}</span>
                    {s.isVerified && <ShieldCheck size={15} className="shrink-0 text-teal-700" />}
                  </div>
                  <div className="mt-1 flex gap-3 text-sm text-ink-subtle">
                    <span className="flex items-center gap-1"><Star size={13} className="fill-amber-400 text-amber-400" />{s.rating.toFixed(1)}</span>
                    <span>{s.productsCount} {tt(ruPlural(s.productsCount, 'товар', 'товара', 'товаров'), 'mahsulot')}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Blog teaser ── */}
      {posts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <span className="eyebrow">{tt('Экспертиза', 'Ekspertiza')}</span>
              <h2 className="section-title mt-3">{t('nav.blog')} {tt('и новости', 'va yangiliklar')}</h2>
            </div>
            <Link href="/blog" className="btn-ghost hidden sm:inline-flex">{t('common.all')} <ArrowRight size={16} /></Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {posts.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="card card-hover p-6">
                <div className="text-xs text-ink-subtle">{formatDate(p.createdAt)}</div>
                <h3 className="mt-2 font-heading text-lg font-bold leading-snug">{(lang === 'uz' && p.titleUz) || p.title}</h3>
                {((lang === 'uz' && p.excerptUz) || p.excerpt) && (
                  <p className="mt-2 line-clamp-3 text-sm text-ink-muted">{(lang === 'uz' && p.excerptUz) || p.excerpt}</p>
                )}
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-teal-700">{tt('Читать', 'Oʻqish')} <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── CTA band ── */}
      <section className="mx-auto max-w-7xl px-4 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-600 to-emerald-500 px-8 py-14 text-center text-white shadow-glow">
          <div className="absolute inset-0 bg-grid opacity-20" />
          <div className="relative">
            <h2 className="font-heading text-3xl font-extrabold md:text-4xl">{tt('Начните закупки на VetHub', 'VetHubʼda xaridlarni boshlang')}</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/90">{tt('Прозрачные цены, проверенные поставщики и юридически значимый цикл сделки — в одном месте.', 'Shaffof narxlar, tekshirilgan yetkazib beruvchilar va yuridik ahamiyatga ega bitim sikli — bir joyda.')}</p>
            <div className="mt-8 flex justify-center gap-3">
              <Link href="/register" className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-teal-700 transition-transform hover:-translate-y-0.5">{tt('Создать аккаунт', 'Hisob yaratish')}</Link>
              <Link href="/catalog" className="inline-flex items-center gap-2 rounded-lg border border-white/40 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10">{tt('В каталог', 'Katalogga')}</Link>
            </div>
            {/* Ставка — как в оферте и FAQ; при отмене скидки меняется вместе с ними (backend/src/common/platform-terms.ts). */}
            <p className="mt-6 text-sm text-white/90">
              {tt('Поставщикам: размещение и продажи бесплатно — комиссия ', 'Yetkazib beruvchilar uchun: joylashtirish va savdo bepul — komissiya ')}
              <s className="opacity-70">12 %</s> <b>0 %</b>
              {tt(' на период запуска. ', ' ishga tushirish davrida. ')}
              <Link href="/blog/kak-prodavat-na-vethub-instruktsiya-dlya-postavschikov-vetpreparatov" className="font-semibold underline underline-offset-2">{tt('Как начать продавать', 'Qanday sotishni boshlash')} →</Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
