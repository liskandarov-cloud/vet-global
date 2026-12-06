// Отметку об оплате перечислением продавец может снять (в течение суток):
// кнопку в Telegram легко нажать не в том заказе. Освобождённый отметкой
// лимит отсрочки покупателя занимается снова.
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

describe('снять отметку об оплате', () => {
  const stamp = Date.now();
  let seller: string;
  let buyer: string;
  let productId: string;
  const used = async () => Number((await req('/financing/me', { token: buyer })).body.creditUsed);

  beforeAll(async () => {
    const admin = await login('admin@vetglobal.com', ADMIN_PW);
    const r = await req('/auth/register', {
      method: 'POST',
      body: { email: `unmark-${stamp}@vg.test`, password: 'secret123', fullName: 'E2E', phone: '+998900000000', role: 'SELLER', company: `Unmark ${stamp}`, acceptTerms: true },
    });
    seller = r.body.token;
    await req(`/admin/users/${r.body.user.id}/verify`, { method: 'PATCH', token: admin, body: { isVerified: true } });
    const categoryId = (await req('/categories')).body[0].id;
    productId = (await req('/products', { method: 'POST', token: seller, body: { name: `Unmark probe ${stamp}`, description: 'e2e', price: 1000, categoryId } })).body.id;
    await req('/offers', { method: 'POST', token: seller, body: { productId, price: 1000, inStock: true } });
    buyer = await login('buyer@vetglobal.com', 'buyer123');
  });

  it('снял — лимит снова занят, покупатель знает; повторно нельзя; чужой и покупатель не могут', async () => {
    const before = await used();
    const order = await req('/orders', { method: 'POST', token: buyer, body: { items: [{ productId, quantity: 3 }], paymentTerm: 'NET_TERMS', netTermDays: 30 } });
    expect(order.status).toBe(201);
    const total = Number(order.body.total);
    expect((await req(`/orders/${order.body.id}/transfer-paid`, { method: 'POST', token: seller, body: {} })).status).toBe(201);
    expect(await used()).toBeCloseTo(before, 2);

    const other = await login('seller@vetglobal.com', 'seller123');
    expect((await req(`/orders/${order.body.id}/transfer-paid`, { method: 'DELETE', token: other })).status).toBe(403);
    expect((await req(`/orders/${order.body.id}/transfer-paid`, { method: 'DELETE', token: buyer })).status).toBe(403);

    const off = await req(`/orders/${order.body.id}/transfer-paid`, { method: 'DELETE', token: seller });
    expect(off.status).toBe(200);
    expect(off.body.transferPayments).toHaveLength(0);
    expect(await used()).toBeCloseTo(before + total, 2);

    const again = await req(`/orders/${order.body.id}/transfer-paid`, { method: 'DELETE', token: seller });
    expect([again.status, again.body.message]).toEqual([400, 'Оплата не отмечена']);

    let note = '';
    for (let i = 0; i < 30 && !note; i++) {
      const items = ((await req('/notifications', { token: buyer })).body.items ?? []) as { title: string; url: string | null }[];
      note = items.find((n) => n.url === `/orders/${order.body.id}` && n.title.includes('оплата не подтверждена'))?.title ?? '';
      if (!note) await new Promise((res) => setTimeout(res, 200));
    }
    expect(note).toContain('оплата не подтверждена');

    // Отметить заново можно — и лимит снова освобождается.
    expect((await req(`/orders/${order.body.id}/transfer-paid`, { method: 'POST', token: seller, body: {} })).status).toBe(201);
    expect(await used()).toBeCloseTo(before, 2);
  });
});
