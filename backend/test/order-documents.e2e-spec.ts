// Оплата переводом и документы сделки: покупатель видит реквизиты и сумму по
// каждому продавцу, прикладывает платёжку, продавец — счёт-фактуру и акт;
// файлы закрытые и выдаются только участникам заказа.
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

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
async function upload(token: string, kind = 'document') {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(PDF)], { type: 'application/pdf' }), 'platezhka.pdf');
  const res = await fetch(`${BASE}/uploads?kind=${kind}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
  return { status: res.status, body: await res.json() };
}

describe('оплата переводом и документы заказа', () => {
  const stamp = Date.now();
  let seller: string;
  let sellerId: string;
  let buyer: string;
  let orderId: string;
  let total: number;

  beforeAll(async () => {
    const admin = await login('admin@vetglobal.com', ADMIN_PW);
    const r = await req('/auth/register', {
      method: 'POST',
      body: { email: `docs-${stamp}@vg.test`, password: 'secret123', fullName: 'E2E', phone: '+998900000000', role: 'SELLER', company: `Docs ${stamp}`, acceptTerms: true },
    });
    seller = r.body.token;
    sellerId = r.body.user.id;
    // Реквизиты — до проверки: смена ИНН у проверенного продавца снимает проверку.
    await req('/users/me', { method: 'PATCH', token: seller, body: { inn: '301234567', bankName: 'Капиталбанк', bankAccount: '20208000900123456001', bankMfo: '01088', vatPayer: true } });
    await req(`/admin/users/${sellerId}/verify`, { method: 'PATCH', token: admin, body: { isVerified: true } });
    const categoryId = (await req('/categories')).body[0].id;
    const productId = (await req('/products', { method: 'POST', token: seller, body: { name: `Docs probe ${stamp}`, description: 'e2e', price: 56000, categoryId } })).body.id;
    await req('/offers', { method: 'POST', token: seller, body: { productId, price: 56000, inStock: true } });
    buyer = await login('buyer@vetglobal.com', 'buyer123');
    const order = await req('/orders', { method: 'POST', token: buyer, body: { items: [{ productId, quantity: 2 }] } });
    expect(order.status).toBe(201);
    orderId = order.body.id;
    total = Number(order.body.total);
  });

  it('реквизиты, сумма и назначение платежа по продавцу', async () => {
    const r = await req(`/orders/${orderId}/pay-to`, { token: buyer });
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(1);
    const p = r.body[0];
    expect([p.sellerId, p.bankAccount, p.bankMfo, p.inn, p.requisitesComplete]).toEqual([sellerId, '20208000900123456001', '01088', '301234567', true]);
    expect(p.amount).toBeCloseTo(total, 2);
    expect(p.vat).toBe(Math.round((total * 12) / 112));
    expect(p.purpose.ru).toContain(`Оплата по счёту № ${p.invoiceNumber}`);
    expect(p.paidAt).toBeNull();
    const other = await login('seller@vetglobal.com', 'seller123');
    expect((await req(`/orders/${orderId}/pay-to`, { token: other })).status).toBe(403);
  });

  it('платёжка покупателя: только наш закрытый файл, видна продавцу, чужим — нет', async () => {
    expect((await upload(buyer, 'image')).status).toBe(403); // покупателю — только документы
    const up = await upload(buyer);
    expect(up.status).toBe(201);
    expect((await req(up.body.url.replace(/^.*\/api/, ''))).status).toBe(404); // закрытый: публично не отдаётся

    const fake = await req(`/orders/${orderId}/documents`, { method: 'POST', token: buyer, body: { kind: 'PAYMENT_ORDER', fileUrl: 'https://evil.example/p.pdf' } });
    expect(fake.status).toBe(400);
    const wrongKind = await req(`/orders/${orderId}/documents`, { method: 'POST', token: buyer, body: { kind: 'INVOICE_FACTURA', fileUrl: up.body.url } });
    expect(wrongKind.status).toBe(403);

    const doc = await req(`/orders/${orderId}/documents`, { method: 'POST', token: buyer, body: { kind: 'PAYMENT_ORDER', fileUrl: up.body.url, number: '17', amount: total } });
    expect(doc.status).toBe(201);
    expect(doc.body.sellerId).toBe(sellerId);

    const seen = await req(`/orders/${orderId}/documents`, { token: seller });
    expect(seen.body.map((d: { kind: string }) => d.kind)).toEqual(['PAYMENT_ORDER']);
    const file = await fetch(`${BASE}/orders/${orderId}/documents/${doc.body.id}/file`, { headers: { Authorization: `Bearer ${seller}` } });
    expect([file.status, file.headers.get('content-type')]).toEqual([200, 'application/pdf']);

    const other = await login('seller@vetglobal.com', 'seller123');
    expect((await req(`/orders/${orderId}/documents/${doc.body.id}/file`, { token: other })).status).toBe(403);
    expect((await req(`/orders/${orderId}/documents/${doc.body.id}/file`)).status).toBe(401);
    expect((await req(`/orders/${orderId}/pay-to`, { token: buyer })).body[0].paymentOrderAt).not.toBeNull();
  });

  it('продавец подтверждает оплату и прикладывает счёт-фактуру; покупатель её видит', async () => {
    const paid = await req(`/orders/${orderId}/transfer-paid`, { method: 'POST', token: seller, body: {} });
    expect(paid.status).toBe(201);
    expect((await req(`/orders/${orderId}/pay-to`, { token: buyer })).body[0].paidAt).not.toBeNull();

    const notMine = await req(`/orders/${orderId}/documents`, { method: 'POST', token: seller, body: { kind: 'PAYMENT_ORDER', fileUrl: (await upload(seller)).body.url } });
    expect(notMine.status).toBe(403);
    const sf = await req(`/orders/${orderId}/documents`, { method: 'POST', token: seller, body: { kind: 'INVOICE_FACTURA', fileUrl: (await upload(seller)).body.url, number: 'СФ-5' } });
    expect(sf.status).toBe(201);

    const list = await req(`/orders/${orderId}/documents`, { token: buyer });
    expect(list.body.map((d: { kind: string }) => d.kind)).toEqual(['PAYMENT_ORDER', 'INVOICE_FACTURA']);
    // Удалить чужой документ нельзя, свой — можно.
    expect((await req(`/orders/${orderId}/documents/${sf.body.id}`, { method: 'DELETE', token: buyer })).status).toBe(403);
    expect((await req(`/orders/${orderId}/documents/${sf.body.id}`, { method: 'DELETE', token: seller })).status).toBe(200);
  });
});
