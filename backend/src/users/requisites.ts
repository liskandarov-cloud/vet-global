// Банковские реквизиты: по ним покупатель переводит деньги на счёт продавца, а
// ИНН покупателя попадает в счёт-фактуру. Раньше сохранялась любая строка, и
// опечатка в расчётном счёте всплывала только возвратом платежа из банка.
// Пробелы при вводе привычны (счёт пишут группами по 4) — их убираем.
const FIELDS = ['inn', 'bankAccount', 'bankMfo', 'mfo'] as const;
type Requisites = Partial<Record<(typeof FIELDS)[number], string>>;

export function cleanRequisites<T extends Requisites>(dto: T): T {
  const out: T = { ...dto };
  for (const k of FIELDS) {
    const v = out[k];
    if (typeof v === 'string') (out as Requisites)[k] = v.replace(/\s+/g, '');
  }
  return out;
}

// Пустое значение — «не указано», его не проверяем.
export function requisitesError(dto: Requisites): string | null {
  if (dto.inn && !/^(\d{9}|\d{14})$/.test(dto.inn)) return 'ИНН — 9 цифр (ПИНФЛ — 14 цифр)';
  if (dto.bankAccount && !/^\d{20}$/.test(dto.bankAccount)) return 'Расчётный счёт — 20 цифр';
  const mfo = dto.bankMfo || dto.mfo;
  if (mfo && !/^\d{5}$/.test(mfo)) return 'МФО банка — 5 цифр';
  return null;
}
