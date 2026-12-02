import { notFound } from 'next/navigation';
import { serverFetchStatus } from '@/lib/server-api';
import ProductView from './ProductView';

// Серверная обёртка: товар запрашивается здесь (тот же запрос, что у
// метаданных в layout, — Next отдаёт его из кэша), страница приходит в HTML
// уже с содержимым.
export default async function ProductPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const { data: initial, missing } = await serverFetchStatus<Parameters<typeof ProductView>[0]['initial']>(`/products/${id}`);
  // Товара нет (удалён, снят, адрес с ошибкой) — настоящий 404, а не пустая
  // страница с кодом 200: поисковики считали её живой. API недоступен — страница
  // как раньше догружает товар в браузере.
  if (missing) notFound();
  return <ProductView initial={initial} />;
}
