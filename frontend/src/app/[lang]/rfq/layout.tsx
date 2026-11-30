import type { Metadata } from 'next';
import { sectionMetadata } from '@/lib/section-meta';

// Метаданные раздела: страница клиентская, поэтому объявляем их в серверном
// layout рядом — иначе раздел отдаёт заголовок и описание главной.
export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await props.params;
  return sectionMetadata(lang, '/rfq', {
    ru: ['Запросы цен у поставщиков (RFQ)', 'Опишите, что нужно закупить, — поставщики ответят предложениями с ценой и сроком поставки.'],
    uz: ['Yetkazib beruvchilardan narx soʻrovlari (RFQ)', 'Nima xarid qilish kerakligini yozing — yetkazib beruvchilar narx va yetkazib berish muddati bilan takliflar yuboradi.'],
  });
}

export default function SectionLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
