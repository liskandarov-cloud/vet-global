import { describe, expect, it } from 'vitest';
import type { Product } from './types';
import { pickVariety } from './home-picks';

const p = (id: string, name: string, sellerId: string) => ({ id, name, seller: { id: sellerId } }) as unknown as Product;

describe('pickVariety', () => {
  it('без повторов фасовок и поочерёдно по поставщикам', () => {
    const list = [p('1', 'TANK FB 36 — 7 кг', 'a'), p('2', 'TANK FB 36 — 28 кг', 'a'), p('3', 'LOVIT Blue C', 'a'), p('4', 'Орнипест', 'b'), p('5', 'Кеносан', 'b')];
    expect(pickVariety(list, 4).map((x) => x.id)).toEqual(['1', '4', '3', '5']);
  });

  it('товаров меньше, чем мест', () => {
    expect(pickVariety([p('1', 'A', 'a')], 8).map((x) => x.id)).toEqual(['1']);
  });
});
