// Банковские реквизиты: формат проверяется при сохранении, а продавец без
// реквизитов узнаёт о новом заказе вместе с тем, что его нельзя оплатить.
export {};

const BASE = process.env.API_URL ?? 'http://localhost:8000/api';
const ADMIN_PW = process.env.ADMIN_PASSWORD ?? 'admin123';

async function req(path: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  const res = await fetch(BASE + path, {
    method: opts.method ?? 'GET',
    headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

const login = async (email: string, password: string) =>
  (await req('/auth/login', { method: 'POST', body: { email, password } })).body.token as string;

describe('реквизиты продавца', () => {
  const stamp = Date.now();
  let seller: string;
  let productId: string;

  beforeAll(async () => {
    const admin = await login('admin@vetglobal.com', ADMIN_PW);
    const r = await req('/auth/register', {
      method: 'POST',
      body: { email: `requisites-${stamp}@vg.test`, password: 'secret123', fullName: 'E2E', phone: '+998900000000', role: 'SELLER', company: `Requisites ${stamp}`, acceptTerms: true },
    });
    seller = r.body.token;
    await req(`/admin/users/${r.body.user.id}/verify`, { method: 'PATCH', token: admin, body: { isVerified: true } });
    const categoryId = (await req('/categories')).body[0].id;
    productId = (await req('/products', { method: 'POST', token: seller, body: { name: `Requisites probe ${stamp}`, description: 'e2e', price: 1000, categoryId } })).body.id;
    await req('/offers', { method: 'POST', token: seller, body: { productId, price: 1000, inStock: true } });
  });

  it('новый заказ без реквизитов — продавцу ссылка на вкладку реквизитов', async () => {
    const buyer = await login('buyer@vetglobal.com', 'buyer123');
    const o = await req('/orders', { method: 'POST', token: buyer, body: { items: [{ productId, quantity: 1 }], paymentTerm: 'NET_TERMS', netTermDays: 30 } });
    expect(o.status).toBe(201);
    let hit: { title: string; url: string | null } | undefined;
    for (let i = 0; i < 30 && !hit; i++) {
      const items = ((await req('/notifications', { token: seller })).body.items ?? []) as { title: string; url: string | null }[];
      hit = items.find((n) => n.title.includes('заполните реквизиты'));
      if (!hit) await new Promise((res) => setTimeout(res, 200));
    }
    expect(hit?.url).toBe('/seller?tab=requisites');
  });

  it('опечатка в счёте — отказ; пробелы убираются', async () => {
    const bad = await req('/users/me', { method: 'PATCH', token: seller, body: { bankAccount: '2020 8000 1234' } });
    expect([bad.status, bad.body.message]).toEqual([400, 'Расчётный счёт — 20 цифр']);
    const ok = await req('/users/me', { method: 'PATCH', token: seller, body: { inn: '305 123 456', bankAccount: '2020 8000 9001 2345 6001', bankMfo: '01088' } });
    expect(ok.status).toBe(200);
    const me = (await req('/auth/me', { token: seller })).body;
    expect([me.inn, me.bankAccount, me.bankMfo]).toEqual(['305123456', '20208000900123456001', '01088']);
  });

  it('витрина непроверенного продавца — из /auth/me, а не из публичной карточки', async () => {
    // Смена ИНН в прошлом тесте сняла проверку: публичная карточка теперь 404.
    const me0 = (await req('/auth/me', { token: seller })).body;
    expect((await req(`/sellers/${me0.id}`)).status).toBe(404);
    expect((await req('/users/me', { method: 'PATCH', token: seller, body: { description: 'Оптовые поставки', logoUrl: '' } })).status).toBe(200);
    const me = (await req('/auth/me', { token: seller })).body;
    expect([me.description, me.inn]).toEqual(['Оптовые поставки', '305123456']);
  });

  it('контрагент покупателя: ИНН проверяется', async () => {
    const buyer = await login('buyer@vetglobal.com', 'buyer123');
    const bad = await req('/users/me/counterparties', { method: 'POST', token: buyer, body: { name: `Bad ${stamp}`, inn: '12345' } });
    expect([bad.status, bad.body.message]).toEqual([400, 'ИНН — 9 цифр (ПИНФЛ — 14 цифр)']);
  });
});
