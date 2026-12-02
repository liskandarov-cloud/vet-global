import { describe, expect, it } from 'vitest';
import { formatDate } from './utils';

describe('formatDate — одинаково на сервере и в браузере', () => {
  it('дд.мм.гггг', () => {
    expect(formatDate('2026-12-01T10:00:00Z')).toBe('01.12.2026');
  });

  it('по Ташкенту: поздний вечер UTC — уже следующий день', () => {
    expect(formatDate('2026-11-30T20:30:00Z')).toBe('01.12.2026');
  });
});
