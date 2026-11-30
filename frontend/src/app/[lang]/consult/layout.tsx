import type { Metadata } from 'next';
import { sectionMetadata } from '@/lib/section-meta';

// Метаданные раздела: страница клиентская, поэтому объявляем их в серверном
// layout рядом — иначе раздел отдаёт заголовок и описание главной.
export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await props.params;
  return sectionMetadata(lang, '/consult', {
    ru: ['Ветеринарная консультация', 'Заявка на консультацию ветеринарного специалиста: лечение, вакцинация, подбор препаратов для хозяйства.'],
    uz: ['Veterinar maslahat', 'Veterinar mutaxassis maslahatiga ariza: davolash, vaksinatsiya, xoʻjalik uchun preparatlarni tanlash.'],
  });
}

export default function SectionLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
