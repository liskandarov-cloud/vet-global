import { platformTerms } from './platform-terms';

const env = (vars: Record<string, string>) => (k: string) => vars[k];

describe('platformTerms', () => {
  it('по умолчанию — скидка 100 %: комиссия 0, баллы только копятся', () => {
    expect(platformTerms(env({}))).toEqual({
      commission: { base: 12, discount: 100, percent: 0 },
      vetPoints: { earnPercent: 1, maxSpendPercent: 0 },
    });
  });

  it('без скидки — ставка оферты и списание баллов', () => {
    const t = platformTerms(env({ PLATFORM_COMMISSION_PERCENT: '12', PLATFORM_COMMISSION_DISCOUNT_PERCENT: '0', VETPOINTS_MAX_SPEND_PERCENT: '10' }));
    expect(t.commission.percent).toBe(12);
    expect(t.vetPoints.maxSpendPercent).toBe(10);
  });

  it('частичная скидка и мусор в переменных', () => {
    expect(platformTerms(env({ PLATFORM_COMMISSION_DISCOUNT_PERCENT: '50' })).commission.percent).toBe(6);
    expect(platformTerms(env({ PLATFORM_COMMISSION_DISCOUNT_PERCENT: '150' })).commission.percent).toBe(0);
    expect(platformTerms(env({ PLATFORM_COMMISSION_PERCENT: 'abc', PLATFORM_COMMISSION_DISCOUNT_PERCENT: '' })).commission).toEqual({ base: 12, discount: 100, percent: 0 });
  });
});
