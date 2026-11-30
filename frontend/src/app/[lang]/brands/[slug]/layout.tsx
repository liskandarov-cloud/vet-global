import type { Metadata } from 'next';
import { serverFetch } from '@/lib/server-api';
import { latin } from '@/lib/product-facts';

// Кэш (ISR): без списка параметров Next рендерил страницу на каждый запрос, и
// Worker на free-плане Cloudflare упирался в лимит CPU (ошибка 1102 → 503).
// Пустой список — страница строится при первом запросе и дальше берётся из
// кэша; новые адреса разрешены явно.
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}
import { absoluteUrl, langAlternates } from '@/lib/seo';

interface Brand {
  name: string;
  slug: string;
  description?: string | null;
  descriptionUz?: string | null;
  logoUrl?: string | null;
}

// Страница бренда: заголовок — название производителя, а не общий раздела.
export async function generateMetadata(props: { params: Promise<{ slug: string; lang: string }> }): Promise<Metadata> {
  const { slug, lang } = await props.params;
  const b = await serverFetch<Brand>(`/brands/${encodeURIComponent(slug)}`);
  if (!b?.name) return { alternates: langAlternates(lang, `/brands/${slug}`) };
  const uz = lang === 'uz';
  const name = uz ? latin(b.name) : b.name;
  const description =
    (uz ? b.descriptionUz : b.description)?.slice(0, 200) ||
    (uz ? `${name} veterinariya preparatlari — VetHub da yetkazib beruvchilar narxlari bilan.` : `Препараты ${b.name} — с ценами поставщиков на VetHub.`);
  const alternates = langAlternates(lang, `/brands/${b.slug}`);
  const image = absoluteUrl(b.logoUrl);
  return {
    title: uz ? `${name} — brend` : `${b.name} — бренд`,
    description,
    alternates,
    openGraph: { title: `${name} — VetHub`, description, url: alternates.canonical, ...(image ? { images: [{ url: image, alt: name }] } : {}) },
  };
}

export default function BrandLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
