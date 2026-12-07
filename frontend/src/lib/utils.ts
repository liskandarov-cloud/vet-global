import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Язык валюты задаёт I18nProvider: в узбекском интерфейсе «сум» кириллицей
// выглядел непереведённым на каждой цене сайта.
let moneyLang: 'ru' | 'uz' = 'ru';
export function setMoneyLang(lang: 'ru' | 'uz') {
  moneyLang = lang;
}

export function formatMoney(n: number, locale = 'ru-RU') {
  return `${Math.round(n).toLocaleString(locale)} ${moneyLang === 'uz' ? 'soʻm' : 'сум'}`;
}

// Дата по Ташкенту (UTC+5) как дд.мм.гггг — одинаково на сервере и в браузере.
// toLocaleDateString('uz-UZ') рантайм Cloudflare и браузер форматируют по-разному
// («01/12/2026» и «2026-12-01»): React видел расхождение HTML на /uz (ошибка #418)
// и перерисовывал главную целиком.
export function formatDate(iso: string | Date) {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

// «1 товар», «3 товара», «23 товара», «44 товара», «11 товаров». Правило
// арифметикой, а не Intl.PluralRules: как и с датами, сервер и браузер должны
// дать одинаковый HTML.
export function ruPlural(n: number, one: string, few: string, many: string) {
  const d = Math.abs(n) % 100;
  const u = d % 10;
  if (d > 10 && d < 20) return many;
  if (u === 1) return one;
  if (u >= 2 && u <= 4) return few;
  return many;
}
