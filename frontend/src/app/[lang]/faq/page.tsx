import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown, MessageCircleQuestion } from 'lucide-react';
import { FAQ_BUYERS, FAQ_SELLERS, type FaqItem } from '@/lib/faq';
import { sectionMetadata } from '@/lib/section-meta';
import { EMAIL, TG_BOT } from '@/lib/contacts';

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await props.params;
  return sectionMetadata(lang, '/faq', {
    ru: ['Вопросы и ответы', 'Как найти и заказать ветпрепараты на VetHub, оплатить по счёту, получить документы, доставка, претензии и как поставщику начать продавать.'],
    uz: ['Savol-javoblar', 'VetHub da veterinariya preparatlarini qanday topish va buyurtma qilish, hisob boʻyicha toʻlash, hujjatlar, yetkazib berish, eʼtirozlar va yetkazib beruvchi qanday sotishni boshlashi.'],
  });
}

// Вопросы — нативные <details>: раскрываются без JS, текст ответов есть в HTML,
// а разметка FAQPage даёт поисковикам вопросы с ответами прямо в выдаче.
export default async function FaqPage(props: { params: Promise<{ lang: string }> }) {
  const { lang } = await props.params;
  const i = lang === 'uz' ? 1 : 0;
  const all = [...FAQ_BUYERS, ...FAQ_SELLERS];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: all.map((f) => ({ '@type': 'Question', name: f.q[i], acceptedAnswer: { '@type': 'Answer', text: f.a[i] } })),
  };

  const section = (title: string, items: FaqItem[]) => (
    <section className="mt-10">
      <h2 className="mb-4 font-heading text-2xl font-bold">{title}</h2>
      <div className="space-y-3">
        {items.map((f) => (
          <details key={f.q[0]} className="card group p-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
              {f.q[i]}
              <ChevronDown size={18} className="shrink-0 text-teal-700 transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-slate-100 px-5 py-4 text-ink-muted">
              <p>{f.a[i]}</p>
              {f.link && (
                <Link href={f.link.href} className="mt-2 inline-block font-medium text-teal-700 hover:underline">{f.link.label[i]} →</Link>
              )}
            </div>
          </details>
        ))}
      </div>
    </section>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <span className="eyebrow">VetHub</span>
      <h1 className="mt-3 section-title">{i ? 'Savol-javoblar' : 'Вопросы и ответы'}</h1>
      <p className="mt-2 text-ink-muted">
        {i
          ? 'Xaridorlar va yetkazib beruvchilarning eng koʻp beriladigan savollari.'
          : 'Самые частые вопросы покупателей и поставщиков.'}
      </p>
      <Link href="/guide" className="mt-3 inline-block font-medium text-teal-700 hover:underline">
        {i ? 'Skrinshotlar bilan bosqichma-bosqich qoʻllanma' : 'Пошаговая инструкция со скриншотами'} →
      </Link>
      {section(i ? 'Xaridorlar uchun' : 'Покупателям', FAQ_BUYERS)}
      {section(i ? 'Yetkazib beruvchilar uchun' : 'Поставщикам', FAQ_SELLERS)}
      <div className="card mt-10 flex items-start gap-3 p-5">
        <MessageCircleQuestion size={22} className="mt-0.5 shrink-0 text-teal-700" />
        <p className="text-sm text-ink-muted">
          {i ? 'Javob topmadingizmi? Bizga yozing: ' : 'Не нашли ответ? Напишите нам: '}
          <a href={`mailto:${EMAIL}`} className="font-medium text-teal-700 hover:underline">{EMAIL}</a>
          {i ? ' yoki Telegram da ' : ' или в Telegram '}
          <a href={`https://t.me/${TG_BOT}`} target="_blank" rel="noopener noreferrer" className="font-medium text-teal-700 hover:underline">@{TG_BOT}</a>.
        </p>
      </div>
    </div>
  );
}
