'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Download, FolderOpen, Paperclip, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/utils';
import {
  attachOrderDocument, BUYER_KINDS, DOC_KIND_LABEL, downloadOrderDocument, MAX_DOC_BYTES, SELLER_KINDS,
  type DocKind, type OrderDoc,
} from '@/lib/order-docs';

// Документы сделки: платёжки покупателя, счёт-фактуры, акты и накладные
// продавца. Видят участники заказа; продавец — только по своей части.
export function OrderDocuments({
  orderId,
  role,
  sellers,
  version,
  onChanged,
}: {
  orderId: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  sellers: { id: string; company: string }[];
  version: number;
  onChanged: () => void;
}) {
  const { tt } = useI18n();
  const kinds = role === 'SELLER' ? SELLER_KINDS : role === 'BUYER' ? BUYER_KINDS : (Object.keys(DOC_KIND_LABEL) as DocKind[]);
  const [docs, setDocs] = useState<OrderDoc[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ kind: DocKind; sellerId: string; number: string; docDate: string }>({ kind: kinds[0], sellerId: '', number: '', docDate: '' });
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const sellerName = (id: string) => sellers.find((s) => s.id === id)?.company ?? '';

  useEffect(() => {
    api.get(`/orders/${orderId}/documents`).then((r) => setDocs(r.data)).catch(() => setDocs([]));
  }, [orderId, version]);

  const submit = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) { toast.error(tt('Выберите файл — PDF или фото', 'Faylni tanlang — PDF yoki surat')); return; }
    if (file.size > MAX_DOC_BYTES) { toast.error(tt('Файл больше 2 МБ', 'Fayl 2 MB dan katta')); return; }
    const needSeller = role !== 'SELLER' && sellers.length > 1;
    if (needSeller && !form.sellerId) { toast.error(tt('Выберите продавца', 'Sotuvchini tanlang')); return; }
    setSaving(true);
    try {
      await attachOrderDocument(orderId, file, {
        kind: form.kind,
        sellerId: role === 'SELLER' ? undefined : form.sellerId || sellers[0]?.id,
        number: form.number.trim() || undefined,
        docDate: form.docDate || undefined,
      });
      toast.success(tt('Документ приложен — вторая сторона получила уведомление', 'Hujjat biriktirildi — ikkinchi tomonga xabar yuborildi'));
      setOpen(false);
      setForm({ kind: kinds[0], sellerId: '', number: '', docDate: '' });
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Не удалось приложить документ', 'Hujjatni biriktirib boʻlmadi'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (d: OrderDoc) => {
    if (!confirm(tt('Удалить документ из заказа?', 'Hujjat buyurtmadan oʻchirilsinmi?'))) return;
    try {
      await api.delete(`/orders/${orderId}/documents/${d.id}`);
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    }
  };

  return (
    <div className="card p-4 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2 font-medium"><FolderOpen size={15} /> {tt('Документы сделки', 'Bitim hujjatlari')}</span>
        {!open && (
          <button className="btn-ghost !px-2 !py-1 text-xs text-teal-700" onClick={() => setOpen(true)}><Paperclip size={13} /> {tt('Приложить', 'Biriktirish')}</button>
        )}
      </div>

      {docs.length === 0 && !open && (
        <p className="text-xs text-ink-subtle">
          {role === 'SELLER'
            ? tt('Приложите счёт-фактуру, акт или накладную — покупатель получит их здесь.', 'Hisob-faktura, dalolatnoma yoki yuk xatini biriktiring — xaridor ularni shu yerda oladi.')
            : tt('Здесь будут платёжки, счёт-фактуры, акты и накладные по заказу.', 'Bu yerda buyurtma boʻyicha toʻlov topshiriqnomalari, hisob-fakturalar, dalolatnomalar va yuk xatlari boʻladi.')}
        </p>
      )}

      <ul className="space-y-1.5">
        {docs.map((d) => (
          <li key={d.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">
                {tt(...DOC_KIND_LABEL[d.kind])}{d.number ? ` № ${d.number}` : ''}
              </div>
              <div className="truncate text-xs text-ink-subtle">
                {[
                  d.docDate ? new Date(d.docDate).toLocaleDateString('ru-RU') : new Date(d.createdAt).toLocaleDateString('ru-RU'),
                  d.amount != null ? formatMoney(d.amount) : null,
                  sellers.length > 1 ? sellerName(d.sellerId) : null,
                  d.mine ? tt('вы', 'siz') : null,
                ].filter(Boolean).join(' · ')}
              </div>
            </div>
            <button className="btn-ghost !p-1.5" title={tt('Скачать', 'Yuklab olish')} aria-label={tt('Скачать', 'Yuklab olish')}
              onClick={() => downloadOrderDocument(orderId, d).catch(() => toast.error(tt('Не удалось скачать', 'Yuklab boʻlmadi')))}>
              <Download size={14} />
            </button>
            {(d.mine || role === 'ADMIN') && (
              <button className="btn-ghost !p-1.5 text-red-600" title={tt('Удалить', 'Oʻchirish')} aria-label={tt('Удалить', 'Oʻchirish')} onClick={() => remove(d)}>
                <Trash2 size={14} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {open && (
        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 p-3">
          <select className="input !h-9" value={form.kind} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as DocKind }))}>
            {kinds.map((k) => <option key={k} value={k}>{tt(...DOC_KIND_LABEL[k])}</option>)}
          </select>
          {role !== 'SELLER' && sellers.length > 1 && (
            <select className="input !h-9" value={form.sellerId} onChange={(e) => setForm((f) => ({ ...f, sellerId: e.target.value }))}>
              <option value="">{tt('Продавец…', 'Sotuvchi…')}</option>
              {sellers.map((s) => <option key={s.id} value={s.id}>{s.company}</option>)}
            </select>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input className="input !h-9" placeholder={tt('Номер (необязательно)', 'Raqam (ixtiyoriy)')} value={form.number} onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))} />
            <input className="input !h-9" type="date" aria-label={tt('Дата документа', 'Hujjat sanasi')} value={form.docDate} onChange={(e) => setForm((f) => ({ ...f, docDate: e.target.value }))} />
          </div>
          <input ref={fileRef} type="file" accept="application/pdf,image/*" className="block w-full text-xs" />
          <p className="text-[11px] text-ink-subtle">{tt('PDF или фото, до 2 МБ.', 'PDF yoki surat, 2 MB gacha.')}</p>
          <div className="flex gap-2">
            <button className="btn-primary !px-3 !py-1.5 text-xs" disabled={saving} onClick={submit}>{saving ? '…' : tt('Приложить', 'Biriktirish')}</button>
            <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setOpen(false)}>{tt('Отмена', 'Bekor qilish')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
