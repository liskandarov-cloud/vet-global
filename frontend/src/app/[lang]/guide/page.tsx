import type { Metadata } from 'next';
import { FileText, MessageCircleQuestion, ShoppingCart, Store } from 'lucide-react';
import { GUIDE_BUYER, GUIDE_DIMS, GUIDE_SELLER, type GuideStep } from '@/lib/guide';
import { sectionMetadata } from '@/lib/section-meta';
import { EMAIL, TG_BOT } from '@/lib/contacts';

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await props.params;
  return sectionMetadata(lang, '/guide', {
    ru: ['Инструкция: как работать на VetHub', 'Пошагово со скриншотами: регистрация, заказ, оплата по счёту, документы и Telegram — для покупателей и поставщиков.'],
    uz: ['Qoʻllanma: VetHub da qanday ishlash', 'Skrinshotlar bilan bosqichma-bosqich: roʻyxatdan oʻtish, buyurtma, hisob boʻyicha toʻlov, hujjatlar va Telegram — xaridorlar va yetkazib beruvchilar uchun.'],
  });
}

// Статичная страница: шаги и картинки — из lib/guide.ts, цифры в тексте совпадают с цифрами на скриншотах.
export default async function GuidePage(props: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await props.params;
  const lang = raw === 'uz' ? 'uz' : 'ru';
  const i = lang === 'uz' ? 1 : 0;
  const tt = (ru: string, uz: string) => (i ? uz : ru);

  const step = (s: GuideStep, n: number, prefix: string) => (
    <li key={s.imgs[0]} id={`${prefix}-${n}`} className="card scroll-mt-24 p-5 sm:p-6">
      <h3 className="flex items-start gap-3 font-heading text-xl font-bold">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-base text-white">{n}</span>
        <span className="pt-0.5">{s.title[i]}</span>
      </h3>
      <ul className="mt-4 space-y-2">
        {s.points.map((p, k) => (
          <li key={k} className="flex gap-3">
            {p[0] ? (
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E8A33D] text-sm font-extrabold text-[#0B2B28]" aria-label={tt(`метка ${p[0]}`, `belgi ${p[0]}`)}>{p[0]}</span>
            ) : (
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600 mx-[9px]" aria-hidden />
            )}
            <span>{p[i + 1]}</span>
          </li>
        ))}
      </ul>
      {s.note && <p className="mt-3 rounded-lg bg-teal-50/70 px-3 py-2 text-sm text-teal-900 dark:bg-teal-950/30 dark:text-teal-200">{s.note[i]}</p>}
      <div className="mt-5 space-y-4">
        {s.imgs.map((img) => {
          const [w, h] = GUIDE_DIMS[lang][img];
          const src = `/guide/${lang}/${img}.webp`;
          return (
            <a key={img} href={src} target="_blank" rel="noreferrer" className="block" title={tt('Открыть крупнее', 'Kattaroq ochish')}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} width={w} height={h} loading="lazy" decoding="async" alt={s.title[i]}
                className="mx-auto h-auto max-w-full rounded-xl border border-slate-200 shadow-soft" style={{ width: w }} />
            </a>
          );
        })}
      </div>
    </li>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <span className="eyebrow">{tt('Инструкция', 'Qoʻllanma')}</span>
      <h1 className="mt-3 section-title">{tt('Как работать на VetHub', 'VetHub da qanday ishlash')}</h1>
      <p className="mt-2 max-w-3xl text-ink-muted">
        {tt(
          'Пошагово, со скриншотами: что нажимать покупателю и поставщику. Цифры в тексте совпадают с цифрами на картинках; картинка открывается крупнее по нажатию.',
          'Skrinshotlar bilan bosqichma-bosqich: xaridor va yetkazib beruvchi nimani bosishi kerak. Matndagi raqamlar rasmlardagi raqamlarga mos keladi; rasm bosilganda kattaroq ochiladi.',
        )}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <a href="#buyer" className="btn-primary"><ShoppingCart size={16} /> {tt('Покупателю', 'Xaridorga')}</a>
        <a href="#seller" className="btn-secondary"><Store size={16} /> {tt('Поставщику', 'Yetkazib beruvchiga')}</a>
      </div>

      <section id="buyer" className="mt-12 scroll-mt-24">
        <h2 className="font-heading text-2xl font-bold">{tt('Покупателю', 'Xaridorga')}</h2>
        <p className="mt-2 text-ink-muted">
          {tt(
            'Оплата — переводом по счёту, напрямую на расчётный счёт поставщика. Онлайн-оплата картой пока не подключена.',
            'Toʻlov — hisob boʻyicha oʻtkazma, toʻgʻridan-toʻgʻri yetkazib beruvchining hisob raqamiga. Karta orqali onlayn toʻlov hozircha ulanmagan.',
          )}
        </p>
        <ol className="mt-6 space-y-6">{GUIDE_BUYER.map((s, k) => step(s, k + 1, 'buyer'))}</ol>
      </section>

      <section id="seller" className="mt-14 scroll-mt-24">
        <h2 className="font-heading text-2xl font-bold">{tt('Поставщику', 'Yetkazib beruvchiga')}</h2>
        <p className="mt-2 text-ink-muted">
          {tt(
            'Комиссия площадки на период запуска — 0 %. Об окончании скидки предупредим минимум за 30 дней.',
            'Ishga tushirish davrida platforma komissiyasi — 0 %. Chegirma tugashi haqida kamida 30 kun oldin ogohlantiramiz.',
          )}
        </p>
        <ol className="mt-6 space-y-6">{GUIDE_SELLER.map((s, k) => step(s, k + 1, 'seller'))}</ol>

        <div className="card mt-6 flex items-start gap-3 p-5">
          <FileText size={22} className="mt-0.5 shrink-0 text-teal-700" />
          <div>
            <h3 className="font-semibold">{tt('Счёт-фактура и Didox', 'Hisob-faktura va Didox')}</h3>
            <p className="mt-1 text-sm text-ink-muted">
              {tt(
                'Электронную счёт-фактуру (ЭСФ) выписывайте в своём кабинете Didox на ИНН покупателя — он указан на странице заказа в блоке «Покупатель». Подпишите ЭЦП и приложите копию в «Документы сделки». Кнопка «Отправить в ЭДО» в списке заказов заработает после подключения прямой интеграции с Didox.',
                'Elektron hisob-fakturani Didox kabinetingizda xaridor STIRiga yozing — u buyurtma sahifasidagi «Xaridor» blokida koʻrsatilgan. ERI bilan imzolang va nusxasini «Bitim hujjatlari» ga biriktiring. Buyurtmalar roʻyxatidagi «EDIga yuborish» tugmasi Didox bilan toʻgʻridan-toʻgʻri integratsiya ulangandan soʻng ishlaydi.',
              )}
            </p>
          </div>
        </div>
      </section>

      <div className="card mt-10 flex items-start gap-3 p-5">
        <MessageCircleQuestion size={22} className="mt-0.5 shrink-0 text-teal-700" />
        <p className="text-sm text-ink-muted">
          {tt('Что-то не получается? Напишите нам: ', 'Biror narsa chiqmayaptimi? Bizga yozing: ')}
          <a href={`mailto:${EMAIL}`} className="font-medium text-teal-700 hover:underline">{EMAIL}</a>
          {tt(' или в Telegram ', ' yoki Telegram da ')}
          <a href={`https://t.me/${TG_BOT}`} target="_blank" rel="noopener noreferrer" className="font-medium text-teal-700 hover:underline">@{TG_BOT}</a>.
        </p>
      </div>
    </div>
  );
}
