import type { Product } from './types';

// «Новые поступления» на главной: без повторов фасовок одного препарата
// («TANK FB 36 — 7 кг» и «— 28 кг» — один товар) и поочерёдно от разных
// поставщиков, чтобы витрину не занимал тот, кто загрузил каталог последним.
export function pickVariety(products: Product[], n: number): Product[] {
  const seen = new Set<string>();
  const bySeller = new Map<string, Product[]>();
  for (const p of products) {
    const base = p.name.split(' — ')[0].trim().toLowerCase();
    if (seen.has(base)) continue;
    seen.add(base);
    const k = p.seller?.id ?? '';
    bySeller.set(k, [...(bySeller.get(k) ?? []), p]);
  }
  const queues = [...bySeller.values()];
  const out: Product[] = [];
  while (out.length < n && queues.some((q) => q.length)) {
    for (const q of queues) if (q.length && out.length < n) out.push(q.shift()!);
  }
  return out;
}
