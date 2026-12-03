'use client';

import { useEffect, useState } from 'react';
import { api } from './api';

// Комиссия и баллы — с бэкенда (GET /terms, backend/src/common/platform-terms.ts),
// чтобы сайт не держал свою копию ставок.
export interface PlatformTerms {
  commission: { base: number; discount: number; percent: number };
  vetPoints: { earnPercent: number; maxSpendPercent: number };
}

// До ответа сервера — условия периода запуска: списание баллов закрыто, пока
// сервер не скажет иначе, иначе корзина пообещала бы скидку, которой не будет.
export const LAUNCH_TERMS: PlatformTerms = {
  commission: { base: 12, discount: 100, percent: 0 },
  vetPoints: { earnPercent: 1, maxSpendPercent: 0 },
};

let cached: Promise<PlatformTerms> | null = null;

export function usePlatformTerms(): PlatformTerms {
  const [terms, setTerms] = useState<PlatformTerms>(LAUNCH_TERMS);
  useEffect(() => {
    cached ??= api.get('/terms').then((r) => (r.data?.commission && r.data?.vetPoints ? (r.data as PlatformTerms) : LAUNCH_TERMS)).catch(() => {
      cached = null;
      return LAUNCH_TERMS;
    });
    let alive = true;
    cached.then((t) => alive && setTerms(t));
    return () => { alive = false; };
  }, []);
  return terms;
}
