// Server-side data fetching (SSR / metadata / sitemap).
//
// Адрес API перебирается по списку кандидатов. Так сделано потому, что
// API_INTERNAL_URL имеет смысл только внутри docker-сети
// (http://backend:8000/api) — в облаке такого хоста не существует. Если эта
// переменная попадает в окружение Vercel, все серверные запросы молча падают:
// sitemap остаётся без товаров и статей, а страницы — без метаданных.
// Поэтому на Vercel внутренний адрес пропускаем.

const PUBLIC_FALLBACK = 'https://api.vethub.uz/api';

// Похож ли адрес на внутрисетевой (docker-хост, localhost) — снаружи он мёртв.
function isInternalHost(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return !hostname.includes('.') || hostname === 'localhost' || hostname === '127.0.0.1';
  } catch {
    return true; // неразбираемый адрес пробовать не стоит
  }
}

function candidates(): string[] {
  const internal = process.env.API_INTERNAL_URL;
  const publicUrl = process.env.NEXT_PUBLIC_API_URL;
  const onVercel = !!process.env.VERCEL;

  const list = [
    // В облаке внутренний адрес пропускаем; в docker-сети он самый быстрый.
    ...(internal && !(onVercel && isInternalHost(internal)) ? [internal] : []),
    ...(publicUrl ? [publicUrl] : []),
    PUBLIC_FALLBACK,
  ];
  return [...new Set(list.map((u) => u.replace(/\/$/, '')))];
}

// Таймаут на попытку: у серверной функции свой лимит времени, и висеть в
// ожидании спящего бэкенда нельзя — лучше отдать страницу без метаданных.
const TIMEOUT_MS = 7000;

// Кэш на час, а не на минуту: каждая перестройка страницы пишет в KV её саму и
// все её запросы, а у KV на free-плане 1000 записей в сутки. С минутой один
// обход сайта ботом съедал сотни записей, 30.11.2026 лимит кончился: страницы
// застряли в STALE, выкатка упала. Свежие цены и остатки страницы товара и
// главная всё равно запрашивают в браузере — от серверного кэша зависят только
// первая отрисовка и то, что видят поисковики.
export async function serverFetch<T = any>(path: string, revalidate = 3600): Promise<T | null> {
  return (await serverFetchStatus<T>(path, revalidate)).data;
}

// То же, но отличает «такого нет» (API ответил 404) от «API недоступен» (null):
// несуществующий товар должен отдавать 404, а не пустую страницу с кодом 200.
export async function serverFetchStatus<T = any>(path: string, revalidate = 3600): Promise<{ data: T | null; missing: boolean }> {
  for (const base of candidates()) {
    try {
      const res = await fetch(`${base}${path}`, {
        next: { revalidate },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.status === 404) return { data: null, missing: true };
      if (!res.ok) continue;
      return { data: (await res.json()) as T, missing: false };
    } catch {
      // Пробуем следующего кандидата; если не осталось — вернём null,
      // и вызывающий код отдаст безопасное значение по умолчанию.
    }
  }
  return { data: null, missing: false };
}

export const SITE_URL = process.env.SITE_URL ?? 'https://vethub.uz';
