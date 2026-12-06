'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, UserPlus, Trash2, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/store';
import { formatMoney, ruPlural } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';

const ROLE_RU: Record<string, string> = { OWNER: 'Владелец', MANAGER: 'Менеджер', PURCHASER: 'Закупщик' };
const ROLE_UZ: Record<string, string> = { OWNER: 'Egasi', MANAGER: 'Menejer', PURCHASER: 'Xaridor' };

interface Member { id: string; userId: string; role: string; spendLimit: number; pending?: boolean; user: { id: string; fullName: string; email: string; phone: string } }
interface Invitation { id: string; orgName: string; role: string; spendLimit: number }
interface OrgData { org: { id: string; name: string; inn?: string } | null; myRole?: string; myLimit?: number; members?: Member[]; invitation?: Invitation | null }

export default function OrgPage() {
  const { user, ready } = useAuth();
  const { tt } = useI18n();
  const [data, setData] = useState<OrgData | null>(null);
  const [approvals, setApprovals] = useState<any[]>([]);

  const load = () => {
    api.get('/org/me').then((r) => setData(r.data)).catch(() => {});
    api.get('/org/approvals').then((r) => setApprovals(r.data)).catch(() => setApprovals([]));
  };
  useEffect(() => { if (user) load(); }, [user]);

  if (ready && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <Building2 size={40} className="mx-auto text-ink-subtle" />
        <h1 className="mt-4 text-lg text-ink-muted">{tt('Войдите, чтобы управлять организацией.', 'Tashkilotni boshqarish uchun kiring.')}</h1>
        <Link href="/login" className="btn-primary mt-6 inline-flex">{tt('Войти', 'Kirish')}</Link>
      </div>
    );
  }

  if (!data) return <div className="py-24 text-center text-ink-subtle">{tt('Загрузка…', 'Yuklanmoqda…')}</div>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <span className="eyebrow">{tt('B2B-закупки', 'B2B xaridlar')}</span>
        <h1 className="mt-3 section-title">{tt('Организация', 'Tashkilot')}</h1>
      </div>
      {data.org ? (
        <OrgManage data={data} approvals={approvals} reload={load} />
      ) : (
        <>
          {data.invitation && <InvitationCard invitation={data.invitation} onDone={load} />}
          <CreateOrg onCreated={load} />
        </>
      )}
    </div>
  );
}

const STATUS_RU: Record<string, string> = { PENDING: 'Новый', CONFIRMED: 'Подтверждён', PROCESSING: 'В обработке', SHIPPED: 'Отгружен', DELIVERED: 'Доставлен', CANCELLED: 'Отменён' };
const STATUS_UZ: Record<string, string> = { PENDING: 'Yangi', CONFIRMED: 'Tasdiqlangan', PROCESSING: 'Qayta ishlanmoqda', SHIPPED: 'Joʻnatilgan', DELIVERED: 'Yetkazilgan', CANCELLED: 'Bekor qilingan' };

// История закупок организации — владельцу и управляющему.
function OrgOrders() {
  const { tt } = useI18n();
  const [orders, setOrders] = useState<any[] | null>(null);
  useEffect(() => { api.get('/org/orders').then((r) => setOrders(r.data)).catch(() => setOrders([])); }, []);
  if (!orders || orders.length === 0) return null;
  return (
    <div>
      <h2 className="mb-2 font-heading text-lg font-bold">{tt('Заказы организации', 'Tashkilot buyurtmalari')}</h2>
      <div className="card divide-y divide-slate-100 dark:divide-slate-800">
        {orders.map((o) => (
          <Link key={o.id} href={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-900">
            <span>
              <span className="font-medium">#{o.id.slice(0, 8)}</span> · {o.buyerName} · {new Date(o.createdAt).toLocaleDateString('ru-RU')}
              {o.approvalStatus === 'PENDING' && <span className="ml-2 rounded-md bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">{tt('на согласовании', 'kelishuvda')}</span>}
            </span>
            <span className="flex items-center gap-3">
              <span className="text-xs text-ink-muted">{tt(STATUS_RU[o.status] ?? o.status, STATUS_UZ[o.status] ?? o.status)}</span>
              <span className="font-semibold">{formatMoney(o.total)}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

// Приглашение действует только после согласия: до него организация не видит
// контактов, а заказы не уходят ей на согласование.
function InvitationCard({ invitation, onDone }: { invitation: Invitation; onDone: () => void }) {
  const { tt } = useI18n();
  const answer = async (accept: boolean) => {
    try {
      await api.post(`/org/invitation/${accept ? 'accept' : 'decline'}`, { membershipId: invitation.id });
      toast.success(accept ? tt('Вы в организации', 'Siz tashkilotdasiz') : tt('Приглашение отклонено', 'Taklif rad etildi'));
      onDone();
    } catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };
  return (
    <div className="card mb-6 max-w-md space-y-3 border-teal-200 p-6">
      <div className="font-semibold">{tt('Приглашение в организацию', 'Tashkilotga taklif')}</div>
      <p className="text-sm text-ink-muted">
        {tt(`Вас приглашают в «${invitation.orgName}» с ролью «${ROLE_RU[invitation.role] ?? invitation.role}».`, `Sizni «${invitation.orgName}» tashkilotiga «${ROLE_UZ[invitation.role] ?? invitation.role}» roli bilan taklif qilishmoqda.`)}{' '}
        {tt('После согласия организация увидит ваши контакты, а ваши заказы сверх лимита будут уходить ей на согласование.', 'Rozilikdan soʻng tashkilot aloqa maʼlumotlaringizni koʻradi, limitdan oshgan buyurtmalaringiz esa unga kelishuvga yuboriladi.')}
      </p>
      <div className="flex gap-2">
        <button className="btn-primary flex-1" onClick={() => answer(true)}>{tt('Принять', 'Qabul qilish')}</button>
        <button className="btn-ghost flex-1" onClick={() => answer(false)}>{tt('Отклонить', 'Rad etish')}</button>
      </div>
    </div>
  );
}

function CreateOrg({ onCreated }: { onCreated: () => void }) {
  const { tt } = useI18n();
  const [name, setName] = useState('');
  const [inn, setInn] = useState('');
  const create = async () => {
    if (!name.trim()) { toast.error(tt('Укажите название', 'Nomini koʻrsating')); return; }
    try { await api.post('/org', { name, inn: inn || undefined }); toast.success(tt('Организация создана', 'Tashkilot yaratildi')); onCreated(); }
    catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };
  return (
    <div className="card max-w-md space-y-3 p-6">
      <p className="text-sm text-ink-muted">{tt('Создайте организацию, чтобы закупать вместе с командой: роли, лимиты трат и согласование заказов.', 'Jamoa bilan birga xarid qilish uchun tashkilot yarating: rollar, xarajat limitlari va buyurtmalarni kelishish.')}</p>
      <input className="input" placeholder={tt('Название организации', 'Tashkilot nomi')} value={name} onChange={(e) => setName(e.target.value)} />
      <input className="input" placeholder={tt('ИНН (СТИР), необязательно', 'STIR (ixtiyoriy)')} value={inn} onChange={(e) => setInn(e.target.value)} />
      <button className="btn-primary w-full" onClick={create}>{tt('Создать организацию', 'Tashkilot yaratish')}</button>
    </div>
  );
}

function OrgManage({ data, approvals, reload }: { data: OrgData; approvals: any[]; reload: () => void }) {
  const { tt } = useI18n();
  const canManage = data.myRole === 'OWNER' || data.myRole === 'MANAGER';
  // Роли меняет и управляющих приглашает только владелец (правило сервера в
  // organizations/permissions.ts); управляющему эти варианты не показываем.
  const isOwner = data.myRole === 'OWNER';
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('PURCHASER');
  const [limit, setLimit] = useState(5_000_000);

  const invite = async () => {
    if (!email.trim()) { toast.error(tt('Укажите email', 'Email koʻrsating')); return; }
    try { await api.post('/org/members', { email, role, spendLimit: limit }); toast.success(tt('Приглашение отправлено — участник появится после согласия', 'Taklif yuborildi — aʼzo rozilikdan soʻng qoʻshiladi')); setEmail(''); reload(); }
    catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };
  const updateMember = async (id: string, patch: any) => {
    try { await api.patch(`/org/members/${id}`, patch); reload(); }
    catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };
  const removeMember = async (id: string) => {
    if (!confirm(tt('Удалить участника?', 'Aʼzo oʻchirilsinmi?'))) return;
    try { await api.delete(`/org/members/${id}`); reload(); }
    catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };
  const decide = async (orderId: string, approve: boolean) => {
    try { await api.post(`/org/approvals/${orderId}`, { approve }); toast.success(approve ? tt('Согласовано', 'Kelishildi') : tt('Отклонено', 'Rad etildi')); reload(); }
    catch (e: any) { toast.error(e?.response?.data?.message ?? tt('Ошибка', 'Xatolik')); }
  };

  return (
    <div className="space-y-6">
      <div className="card flex items-center justify-between p-5">
        <div>
          <div className="flex items-center gap-2 font-heading text-xl font-bold"><Building2 size={20} className="text-teal-700" /> {data.org!.name}</div>
          {data.org!.inn && <div className="text-sm text-ink-subtle">{tt('ИНН (СТИР)', 'STIR')} {data.org!.inn}</div>}
        </div>
        <div className="text-right text-sm">
          <div className="text-ink-subtle">{tt('Ваша роль', 'Sizning rolingiz')}</div>
          <div className="font-medium">{tt(ROLE_RU[data.myRole ?? ''], ROLE_UZ[data.myRole ?? ''] ?? '')}</div>
        </div>
      </div>

      {canManage && <OrgOrders />}

      {/* Очередь согласования */}
      {canManage && (
        <div>
          <h2 className="mb-2 font-heading text-lg font-bold">{tt('Согласование заказов', 'Buyurtmalarni kelishish')} {approvals.length > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">{approvals.length}</span>}</h2>
          {approvals.length === 0 ? (
            <div className="card p-4 text-sm text-ink-subtle">{tt('Нет заказов на согласовании', 'Kelishishga buyurtmalar yoʻq')}</div>
          ) : (
            <div className="space-y-2">
              {approvals.map((a) => (
                <div key={a.id} className="card flex items-center justify-between p-4">
                  <div>
                    <div className="font-medium">{a.buyerName} · {formatMoney(a.total)}</div>
                    <div className="text-xs text-ink-subtle">{a.itemsCount} {tt(ruPlural(a.itemsCount, 'позиция', 'позиции', 'позиций'), 'pozitsiya')} · {new Date(a.createdAt).toLocaleDateString('ru-RU')}</div>
                    {(a.items ?? []).length > 0 && (
                      <div className="mt-1 text-xs text-ink-muted">{a.items.map((it: any) => `${it.productName} × ${it.quantity}`).join(', ')}</div>
                    )}
                    <Link href={`/orders/${a.id}`} className="mt-1 inline-block text-xs text-teal-700 hover:underline">{tt('Открыть заказ', 'Buyurtmani ochish')}</Link>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => decide(a.id, true)}><CheckCircle2 size={14} /> {tt('Согласовать', 'Kelishish')}</button>
                    <button className="btn-outline !px-3 !py-1.5 text-xs" onClick={() => decide(a.id, false)}><XCircle size={14} /> {tt('Отклонить', 'Rad etish')}</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Участники */}
      <div>
        <h2 className="mb-2 font-heading text-lg font-bold">{tt('Участники', 'Aʼzolar')}</h2>
        <div className="card divide-y divide-slate-100">
          {data.members?.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="flex items-center gap-1 font-medium">
                  {m.user.fullName}{m.role === 'OWNER' && <ShieldCheck size={14} className="text-teal-700" />}
                  {m.pending && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">{tt('приглашён', 'taklif qilingan')}</span>}
                </div>
                <div className="text-xs text-ink-subtle">{m.user.email}</div>
              </div>
              {canManage && m.role !== 'OWNER' ? (
                <div className="flex items-center gap-2">
                  {isOwner ? (
                    <select className="input !h-9 !w-auto text-sm" value={m.role} onChange={(e) => updateMember(m.id, { role: e.target.value })}>
                      <option value="PURCHASER">{tt('Закупщик', 'Xaridor')}</option>
                      <option value="MANAGER">{tt('Менеджер', 'Menejer')}</option>
                      <option value="OWNER">{tt('Владелец', 'Egasi')}</option>
                    </select>
                  ) : (
                    <span className="text-sm text-ink-muted">{tt(ROLE_RU[m.role], ROLE_UZ[m.role] ?? '')}</span>
                  )}
                  {m.role === 'PURCHASER' && (
                    <input className="input !h-9 w-32 text-sm" type="number" defaultValue={m.spendLimit} title={tt('Лимит без согласования', 'Kelishuvsiz limit')}
                      onBlur={(e) => { const v = Number(e.target.value); if (v !== m.spendLimit) updateMember(m.id, { spendLimit: v }); }} />
                  )}
                  <button className="text-ink-subtle hover:text-red-500" onClick={() => removeMember(m.id)}><Trash2 size={16} /></button>
                </div>
              ) : (
                <div className="text-sm text-ink-subtle">
                  {tt(ROLE_RU[m.role], ROLE_UZ[m.role] ?? '')}{m.role === 'PURCHASER' && ` · ${tt('лимит', 'limit')} ${formatMoney(m.spendLimit)}`}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Приглашение */}
      {canManage && (
        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2 font-medium"><UserPlus size={18} className="text-teal-700" /> {tt('Пригласить участника', 'Aʼzo taklif qilish')}</div>
          <p className="text-xs text-ink-subtle">{tt('Пользователь должен быть зарегистрирован на платформе.', 'Foydalanuvchi platformada roʻyxatdan oʻtgan boʻlishi kerak.')}</p>
          <input className="input" placeholder={tt('Email участника', 'Aʼzo email')} value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="flex gap-2">
            <select className="input flex-1" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="PURCHASER">{tt('Закупщик', 'Xaridor')}</option>
              {isOwner && <option value="MANAGER">{tt('Менеджер', 'Menejer')}</option>}
            </select>
            {role === 'PURCHASER' && (
              <input className="input w-40" type="number" value={limit} onChange={(e) => setLimit(Number(e.target.value))} title={tt('Лимит без согласования', 'Kelishuvsiz limit')} />
            )}
          </div>
          <button className="btn-primary w-full" onClick={invite}>{tt('Пригласить', 'Taklif qilish')}</button>
        </div>
      )}
    </div>
  );
}
