import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { serverFetch } from '@/lib/server-api';
import { formatDate } from '@/lib/utils';

interface Post {
  title: string;
  titleUz?: string | null;
  content: string;
  contentUz?: string | null;
  image?: string;
  createdAt: string;
  authorName: string;
}

// Статья рендерится на сервере: текст и заголовок есть в HTML для поисковиков
// (раньше страница грузила статью в браузере, и в HTML был только «Загрузка…»).
export default async function BlogPostPage(props: { params: Promise<{ slug: string; lang: string }> }) {
  const { slug, lang } = await props.params;
  const uz = lang === 'uz';
  const post = await serverFetch<Post>(`/blog/${encodeURIComponent(slug)}`);
  if (!post?.title) notFound();

  // Узбекская версия статьи, если переведена; иначе — русский оригинал.
  const title = (uz && post.titleUz) || post.title;
  const content = (uz && post.contentUz) || post.content;

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/blog" className="btn-ghost mb-4"><ArrowLeft size={16} /> {uz ? 'Blog' : 'Блог'}</Link>
      <h1 className="font-heading text-3xl font-extrabold">{title}</h1>
      <div className="mt-2 text-sm text-ink-subtle">
        {post.authorName} · {formatDate(post.createdAt)}
      </div>
      {post.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image} alt={title} className="mt-6 w-full rounded-2xl" />
      )}
      <div className="prose mt-6 whitespace-pre-wrap text-ink-muted">{content}</div>
    </article>
  );
}
