import { api } from './api';

// Документы сделки по заказу (бэкенд: orders/order-documents.service.ts).
export type DocKind = 'PAYMENT_ORDER' | 'INVOICE_FACTURA' | 'ACT' | 'WAYBILL' | 'CONTRACT' | 'OTHER';

export const DOC_KIND_LABEL: Record<DocKind, [string, string]> = {
  PAYMENT_ORDER: ['Платёжное поручение', 'Toʻlov topshiriqnomasi'],
  INVOICE_FACTURA: ['Счёт-фактура', 'Hisob-faktura'],
  ACT: ['Акт', 'Dalolatnoma'],
  WAYBILL: ['Накладная', 'Yuk xati'],
  CONTRACT: ['Договор', 'Shartnoma'],
  OTHER: ['Другой документ', 'Boshqa hujjat'],
};

// Покупатель прикладывает платёжку, продавец — документы по поставке.
export const BUYER_KINDS: DocKind[] = ['PAYMENT_ORDER', 'OTHER'];
export const SELLER_KINDS: DocKind[] = ['INVOICE_FACTURA', 'ACT', 'WAYBILL', 'CONTRACT', 'OTHER'];

// Файлы хранятся в базе (free-план), сервер принимает до 2 МБ.
export const MAX_DOC_BYTES = 2 * 1024 * 1024;

export interface OrderDoc {
  id: string;
  kind: DocKind;
  sellerId: string;
  fileName?: string | null;
  number?: string | null;
  docDate?: string | null;
  amount?: number | null;
  note?: string | null;
  createdAt: string;
  mine: boolean;
}

export interface PayTo {
  sellerId: string;
  company: string;
  inn: string | null;
  bankName: string | null;
  bankAccount: string | null;
  bankMfo: string | null;
  vatPayer: boolean;
  requisitesComplete: boolean;
  amount: number;
  vat: number;
  invoiceNumber: string;
  invoiceDate: string;
  purpose: { ru: string; uz: string };
  paidAt: string | null;
  paymentOrderAt: string | null;
}

// Закрытый файл → запись документа в заказе.
export async function attachOrderDocument(
  orderId: string,
  file: File,
  body: { kind: DocKind; sellerId?: string; number?: string; docDate?: string; amount?: number; note?: string },
): Promise<OrderDoc> {
  const fd = new FormData();
  fd.append('file', file);
  const { data: up } = await api.post('/uploads?kind=document', fd);
  const { data } = await api.post(`/orders/${orderId}/documents`, { ...body, fileUrl: up.url, fileName: file.name });
  return data;
}

// Файл закрытый — открывается запросом с токеном и сохраняется под своим именем.
export async function downloadOrderDocument(orderId: string, doc: OrderDoc) {
  const { data } = await api.get(`/orders/${orderId}/documents/${doc.id}/file`, { responseType: 'blob' });
  const url = URL.createObjectURL(data as Blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.fileName || 'document';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
