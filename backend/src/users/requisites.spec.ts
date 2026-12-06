import { cleanRequisites, requisitesError } from './requisites';

describe('банковские реквизиты', () => {
  it('пробелы убираются, верные значения проходят', () => {
    const d = cleanRequisites({ inn: ' 305 123 456 ', bankAccount: '2020 8000 1234 5678 9001', bankMfo: '00 873', company: 'ООО А' } as any);
    expect(d).toEqual({ inn: '305123456', bankAccount: '20208000123456789001', bankMfo: '00873', company: 'ООО А' });
    expect(requisitesError(d)).toBeNull();
    expect(requisitesError({ inn: '12345678901234' })).toBeNull(); // ПИНФЛ
  });

  it('пустое — не указано', () => {
    expect(requisitesError({ inn: '', bankAccount: '', bankMfo: '' })).toBeNull();
    expect(requisitesError({})).toBeNull();
  });

  it('опечатки ловятся', () => {
    expect(requisitesError({ inn: '30512345' })).toBe('ИНН — 9 цифр (ПИНФЛ — 14 цифр)');
    expect(requisitesError({ inn: '30512345O' })).toBe('ИНН — 9 цифр (ПИНФЛ — 14 цифр)');
    expect(requisitesError({ bankAccount: '2020800012345678900' })).toBe('Расчётный счёт — 20 цифр');
    expect(requisitesError({ bankMfo: '0873' })).toBe('МФО банка — 5 цифр');
    expect(requisitesError({ mfo: '008731' })).toBe('МФО банка — 5 цифр');
  });
});
