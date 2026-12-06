'use client';

import { useEffect, useState } from 'react';
import { Save, Building2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

// Реквизиты поставщика для счёта на оплату: без банковских данных по счёту
// нельзя сделать перевод. Заполняется здесь, подставляется в PDF.
interface Form {
  company: string;
  inn: string;
  bankName: string;
  bankAccount: string;
  bankMfo: string;
  vatPayer: boolean;
}

const EMPTY: Form = { company: '', inn: '', bankName: '', bankAccount: '', bankMfo: '', vatPayer: false };

export function SellerRequisitesPanel() {
  const { tt } = useI18n();
  const [form, setForm] = useState<Form>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/auth/me').then((r) => {
      const u = r.data;
      setForm({
        company: u.company ?? '', inn: u.inn ?? '', bankName: u.bankName ?? '',
        bankAccount: u.bankAccount ?? '', bankMfo: u.bankMfo ?? '', vatPayer: !!u.vatPayer,
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const upd = (k: keyof Form, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/users/me', form);
      toast.success(tt('Реквизиты сохранены — попадут в счёт', 'Rekvizitlar saqlandi — toʻlov hisobiga tushadi'));
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik'));
    } finally { setSaving(false); }
  };

  if (loading) return <div className="mt-6 py-10 text-center text-ink-subtle">{tt('Загрузка…', 'Yuklanmoqda…')}</div>;

  return (
    <div className="mt-6 max-w-xl">
      <div className="mb-3 flex items-center gap-2 text-sm text-ink-muted">
        <Building2 size={16} className="text-teal-700" />
        {tt('Эти данные подставляются в счёт на оплату (PDF).', 'Bu maʼlumotlar toʻlov hisobiga (PDF) qoʻyiladi.')}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-ink-muted">{tt('Название компании', 'Kompaniya nomi')}</label>
          <input className="input" value={form.company} onChange={(e) => upd('company', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-muted">{tt('ИНН (СТИР)', 'STIR')}</label>
          <input className="input" inputMode="numeric" placeholder={tt('9 цифр', '9 ta raqam')} value={form.inn} onChange={(e) => upd('inn', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-muted">{tt('МФО банка', 'Bank MFO')}</label>
          <input className="input" inputMode="numeric" placeholder={tt('5 цифр', '5 ta raqam')} value={form.bankMfo} onChange={(e) => upd('bankMfo', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-ink-muted">{tt('Название банка', 'Bank nomi')}</label>
          <input className="input" value={form.bankName} onChange={(e) => upd('bankName', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-ink-muted">{tt('Расчётный счёт (р/с)', 'Hisob raqami (h/r)')}</label>
          <input className="input font-mono" inputMode="numeric" placeholder={tt('20 цифр', '20 ta raqam')} value={form.bankAccount} onChange={(e) => upd('bankAccount', e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={form.vatPayer} onChange={(e) => upd('vatPayer', e.target.checked)} className="h-4 w-4 accent-teal-600" />
          {tt('Плательщик НДС (ҚҚС 12%) — показывать в счёте', 'QQS toʻlovchisi (12%) — hisobda koʻrsatish')}
        </label>
      </div>
      <button className="btn-primary mt-4" disabled={saving} onClick={save}>
        <Save size={16} /> {saving ? '…' : tt('Сохранить', 'Saqlash')}
      </button>
    </div>
  );
}

// Напоминание в кабинете: без реквизитов покупатель не может оплатить заказ,
// а продавец узнаёт об этом, только открыв заказ.
export function RequisitesReminder({ onOpen }: { onOpen: () => void }) {
  const { tt } = useI18n();
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    api.get('/auth/me').then((r) => setMissing(!(r.data?.inn && r.data?.bankAccount && r.data?.bankMfo))).catch(() => {});
  }, []);
  if (!missing) return null;
  return (
    <div className="mb-4 flex flex-wrap items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-900/50 dark:bg-amber-950/30">
      <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{tt('Реквизиты не заполнены', 'Rekvizitlar toʻldirilmagan')}</div>
        <p className="mt-1 text-ink-muted">
          {tt(
            'Покупатели платят переводом на ваш расчётный счёт. Пока нет ИНН, р/с и МФО, счёт на оплату не сформируется и заказ не оплатить.',
            'Xaridorlar hisob raqamingizga oʻtkazma orqali toʻlaydi. STIR, h/r va MFO boʻlmasa, toʻlov hisobi shakllanmaydi va buyurtmani toʻlab boʻlmaydi.',
          )}
        </p>
      </div>
      <button className="btn-primary !py-2 text-sm" onClick={onOpen}>{tt('Заполнить реквизиты', 'Rekvizitlarni toʻldirish')}</button>
    </div>
  );
}
