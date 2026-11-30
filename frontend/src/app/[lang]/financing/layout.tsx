import type { Metadata } from 'next';
import { sectionMetadata } from '@/lib/section-meta';

// Метаданные раздела: страница клиентская, поэтому объявляем их в серверном
// layout рядом — иначе раздел отдаёт заголовок и описание главной.
export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await props.params;
  return sectionMetadata(lang, '/financing', {
    ru: ['Кредитная линия закупок', 'Отсрочка платежа и рассрочка на закупки ветеринарных препаратов — заявка онлайн.'],
    uz: ['Xaridlar kredit liniyasi', 'Veterinariya preparatlari xaridlariga muddatli toʻlov va boʻlib toʻlash — onlayn ariza.'],
  });
}

export default function SectionLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
