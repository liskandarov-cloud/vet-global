import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Award } from 'lucide-react';
import { serverFetch } from '@/lib/server-api';
import { Product } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { latin } from '@/lib/product-facts';

interface BrandDetail {
  name: string;
  description?: string | null;
  descriptionUz?: string | null;
  isSponsored: boolean;
  products: Product[];
}

// Страница бренда рендерится на сервере: название, описание и товары есть в
// HTML (раньше всё грузилось в браузере, и в HTML не было даже заголовка).
export default async function BrandPage(props: { params: Promise<{ slug: string; lang: string }> }) {
  const { slug, lang } = await props.params;
  const uz = lang === 'uz';
  const brand = await serverFetch<BrandDetail>(`/brands/${encodeURIComponent(slug)}`);
  if (!brand?.name) notFound();

  // Узбекская страница без узбекского описания — без описания, а не по-русски.
  const about = uz ? brand.descriptionUz : brand.description;
  const name = uz ? latin(brand.name) : brand.name;
  const products = brand.products ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/brands" className="btn-ghost mb-4"><ArrowLeft size={16} /> {uz ? 'Brendlar' : 'Бренды'}</Link>
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-teal-50 font-heading text-2xl font-bold text-teal-700">
          {name.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <h1 className="flex items-center gap-2 font-heading text-3xl font-extrabold">
            {name}
            {brand.isSponsored && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700"><Award size={12} /> {uz ? 'Reklama qilinmoqda' : 'Продвигается'}</span>}
          </h1>
          {about && <p className="mt-2 max-w-3xl text-ink-muted">{about}</p>}
        </div>
      </div>

      <h2 className="mb-4 mt-8 font-heading text-xl font-bold">{uz ? 'Brend mahsulotlari' : 'Товары бренда'} · {products.length}</h2>
      {products.length === 0 ? (
        <div className="py-12 text-center text-ink-subtle">{uz ? 'Hozircha mahsulotlar yoʻq' : 'Товаров пока нет'}</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
