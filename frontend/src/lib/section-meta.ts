import type { Metadata } from 'next';
import { langAlternates } from './seo';

// Метаданные раздела на языке страницы, с canonical на свою языковую версию.
// Layout раздела действует и на вложенные страницы (поставщик, статья, бренд),
// поэтому каждая вложенная страница задаёт свой canonical всегда — и когда API
// не ответил, — иначе унаследовала бы canonical списка.
export function sectionMetadata(lang: string, path: string, t: { ru: [string, string]; uz: [string, string] }): Metadata {
  const [title, description] = lang === 'uz' ? t.uz : t.ru;
  return {
    title,
    description,
    alternates: langAlternates(lang, path),
    openGraph: { title: `${title} — VetHub`, description, url: `${lang === 'uz' ? '/uz' : ''}${path}` },
  };
}
