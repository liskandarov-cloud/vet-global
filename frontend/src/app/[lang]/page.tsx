import type { Metadata } from 'next';
import { serverFetch } from '@/lib/server-api';
import { langAlternates } from '@/lib/seo';
import type { Category, Product } from '@/lib/types';
import { pickVariety } from '@/lib/home-picks';
import HomeView, { type HomeData, type Post, type Seller } from './HomeView';

// Серверная обёртка главной: те же запросы, что делала страница в браузере,
// но один раз на пересборку (serverFetch кэширует ответы), а не у каждого
// посетителя. Без категорий считаем, что API не ответил, — тогда страница
// запросит данные сама.
// Canonical главной — здесь, а не в общем layout: там он достался бы всем
// страницам без своего (вход, корзина) и объявил бы их копиями главной.
export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await props.params;
  return { alternates: langAlternates(lang, '') };
}

export default async function HomePage() {
  const [categories, promos, verified, posts, all, sellers, brands, latest] = await Promise.all([
    serverFetch<Category[]>('/categories'),
    serverFetch<{ products: Product[] }>('/products?discounted=true&limit=4'),
    serverFetch<Seller[]>('/sellers?verifiedOnly=true'),
    serverFetch<{ posts: Post[] }>('/blog?limit=3'),
    serverFetch<{ total: number }>('/products?limit=1'),
    serverFetch<Seller[]>('/sellers'),
    serverFetch<unknown[]>('/brands'),
    serverFetch<{ products: Product[] }>('/products?priceMin=1&limit=100'),
  ]);
  const initial: HomeData | undefined = Array.isArray(categories)
    ? {
        categories,
        promos: promos?.products ?? [],
        fresh: pickVariety(latest?.products ?? [], 8),
        sellers: (Array.isArray(verified) ? verified : []).slice(0, 3),
        posts: posts?.posts ?? [],
        stats: {
          products: all?.total ?? 0,
          sellers: Array.isArray(sellers) ? sellers.length : 0,
          brands: Array.isArray(brands) ? brands.length : 0,
        },
      }
    : undefined;
  return <HomeView initial={initial} />;
}
