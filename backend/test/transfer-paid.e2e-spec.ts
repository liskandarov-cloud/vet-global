// Оплата перечислением: продавец отмечает поступление по своему счёту.
//
// Платформа знала только онлайн-оплаты, а в B2B чаще платят по счёту на
// расчётный счёт: заказ выглядел неоплаченным, лимит отсрочки не
// освобождался, акт сверки показал бы оплаченное долгом.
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

describe('оплата перечислением', () => {
  const stamp = Date.now();
  let seller: string;
  let buyer: string;
  let productId: string;
  let sellerId: string;
  const used = async () => Number((await req('/financing/me', { token: buyer })).body.creditUsed);

  beforeAll(async () => {
    const admin = await login('admin@vetglobal.com', ADMIN_PW);
    const r = await req('/auth/register', {
      method: 'POST',
      body: { email: `transfer-${stamp}@vg.test`, password: 'secret123', fullName: 'E2E', phone: '+998900000000', role: 'SELLER', company: `Transfer ${stamp}`, acceptTerms: true },
    });
    seller = r.body.token;
    sellerId = r.body.user.id;
    await req(`/admin/users/${r.body.user.id}/verify`, { method: 'PATCH', token: admin, body: { isVerified: true } });
    const categoryId = (await req('/categories')).body[0].id;
    productId = (await req('/products', { method: 'POST', token: seller, body: { name: `Transfer probe ${stamp}`, description: 'e2e', price: 1000, categoryId } })).body.id;
    await req('/offers', { method: 'POST', token: seller, body: { productId, price: 1000, inStock: true } });
    buyer = await login('buyer@vetglobal.com', 'buyer123');
  });

  it('продавец отмечает — лимит освобождён, сумма по счёту, второй раз нельзя', async () => {
    const before = await used();
    const order = await req('/orders', { method: 'POST', token: buyer, body: { items: [{ productId, quantity: 2 }], paymentTerm: 'NET_TERMS', netTermDays: 30 } });
    expect(order.status).toBe(201);
    expect(await used()).toBeCloseTo(before + Number(order.body.total), 2);

    const other = await login('seller@vetglobal.com', 'seller123');
    expect((await req(`/orders/${order.body.id}/transfer-paid`, { method: 'POST', token: other })).status).toBe(403);
    expect((await req(`/orders/${order.body.id}/transfer-paid`, { method: 'POST', token: buyer })).status).toBe(403);

    const paid = await req(`/orders/${order.body.id}/transfer-paid`, { method: 'POST', token: seller, body: {} });
    expect(paid.status).toBe(201);
    expect(paid.body.transferPayments).toHaveLength(1);
    expect(paid.body.transferPayments[0].amount).toBeCloseTo(Number(order.body.total), 2);
    expect(await used()).toBeCloseTo(before, 2);

    const again = await req(`/orders/${order.body.id}/transfer-paid`, { method: 'POST', token: seller, body: {} });
    expect([again.status, again.body.message]).toEqual([400, 'Оплата уже отмечена']);

    const seen = await req(`/orders/${order.body.id}`, { token: buyer });
    expect(seen.body.transferPayments[0].amount).toBeCloseTo(Number(order.body.total), 2);
  });

  it('акт сверки: стороны и файл Excel; без контрагента — понятная ошибка', async () => {
    const parties = await req('/orders/reconciliation/parties', { token: buyer });
    expect(parties.body.some((p: { id: string }) => p.id === sellerId)).toBe(true);
    const res = await fetch(`${BASE}/orders/reconciliation?with=${sellerId}`, { headers: { Authorization: `Bearer ${buyer}` } });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('spreadsheetml');
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(1000);
    const bad = await req('/orders/reconciliation', { token: buyer });
    expect([bad.status, bad.body.message]).toEqual([400, 'Укажите контрагента и период']);
  });
  // Сумма к оплате и документы должны совпадать с тем, что покупатель уже
  // перечислил. Отказ к тому же откатывает саму отправку: раньше стоимость
  // записывалась до проверки, и счёт брал из отправки новую доставку при
  // прежней сумме заказа.
  const shipCost = async (orderId: string) =>
    Number((await req(`/orders/${orderId}/shipments`, { token: seller })).body.find((s: { sellerId: string }) => s.sellerId === sellerId)?.cost);
  const newOrder = async () => {
    const o = await req('/orders', { method: 'POST', token: buyer, body: { items: [{ productId, quantity: 2 }], paymentTerm: 'NET_TERMS', netTermDays: 30 } });
    expect(o.status).toBe(201);
    const sh = await req(`/orders/${o.body.id}/shipments`, { method: 'POST', token: seller, body: { method: 'COURIER', cost: 30000 } });
    expect(sh.status).toBeLessThan(300);
    return (await req(`/orders/${o.body.id}`, { token: buyer })).body as { id: string; total: number };
  };

  it('оплачено перечислением — доставку не поменять, отправка прежняя', async () => {
    const order = await newOrder();
    expect((await req(`/orders/${order.id}/transfer-paid`, { method: 'POST', token: seller, body: {} })).status).toBe(201);
    const r = await req(`/orders/${order.id}/shipments`, { method: 'POST', token: seller, body: { method: 'COURIER', cost: 50000 } });
    expect(r.status).toBe(400);
    expect(r.body.message).toContain('покупатель уже оплатил вашу часть');
    expect(await shipCost(order.id)).toBe(30000);
    expect(Number((await req(`/orders/${order.id}`, { token: buyer })).body.total)).toBeCloseTo(Number(order.total), 2);
  });

  it('счёт скачан — отказ не оставляет новую стоимость в отправке', async () => {
    const order = await newOrder();
    const pdf = await fetch(`${BASE}/orders/${order.id}/invoice`, { headers: { Authorization: `Bearer ${buyer}` } });
    expect(pdf.status).toBe(200);
    const r = await req(`/orders/${order.id}/shipments`, { method: 'POST', token: seller, body: { method: 'COURIER', cost: 50000 } });
    expect(r.status).toBe(400);
    expect(await shipCost(order.id)).toBe(30000);
    // Трек-номер без смены стоимости правится как прежде.
    const track = await req(`/orders/${order.id}/shipments`, { method: 'POST', token: seller, body: { method: 'COURIER', cost: 30000, trackingNumber: 'TRK-1' } });
    expect(track.status).toBeLessThan(300);
  });

  it('отмена оплаченной части — покупателю: вернёт поставщик на расчётный счёт', async () => {
    const admin = await login('admin@vetglobal.com', ADMIN_PW);
    const r2 = await req('/auth/register', {
      method: 'POST',
      body: { email: `transfer2-${stamp}@vg.test`, password: 'secret123', fullName: 'E2E', phone: '+998900000000', role: 'SELLER', company: `Transfer2 ${stamp}`, acceptTerms: true },
    });
    await req(`/admin/users/${r2.body.user.id}/verify`, { method: 'PATCH', token: admin, body: { isVerified: true } });
    const categoryId = (await req('/categories')).body[0].id;
    const p2 = (await req('/products', { method: 'POST', token: r2.body.token, body: { name: `Transfer probe 2 ${stamp}`, description: 'e2e', price: 500, categoryId } })).body.id;
    await req('/offers', { method: 'POST', token: r2.body.token, body: { productId: p2, price: 500, inStock: true } });

    const o = await req('/orders', { method: 'POST', token: buyer, body: { items: [{ productId, quantity: 1 }, { productId: p2, quantity: 1 }], paymentTerm: 'NET_TERMS', netTermDays: 30 } });
    expect(o.status).toBe(201);
    expect((await req(`/orders/${o.body.id}/transfer-paid`, { method: 'POST', token: seller, body: {} })).status).toBe(201);
    expect((await req(`/orders/${o.body.id}/status`, { method: 'PATCH', token: seller, body: { status: 'CANCELLED' } })).status).toBe(200);

    let body = '';
    for (let i = 0; i < 30 && !body; i++) {
      const items = ((await req('/notifications', { token: buyer })).body.items ?? []) as { body: string; url: string | null }[];
      body = items.find((n) => n.url === `/orders/${o.body.id}` && n.body.includes('отменил'))?.body ?? '';
      if (!body) await new Promise((res) => setTimeout(res, 200));
    }
    expect(body).toContain('поставщик вернёт эти деньги на ваш расчётный счёт');
  });
});
