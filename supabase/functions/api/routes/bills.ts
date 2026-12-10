import { Hono } from 'hono';
import { BILL_BUCKET, getSupabase, requireAuth, UUID_RE, type AppEnv } from '../lib/supabase.ts';

const billsRouter = new Hono<AppEnv>();
const SUPPORTED_CURRENCIES = ['PKR', 'USD', 'EUR', 'GBP', 'INR'];

function toMinor(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null;
  const cleaned = String(val).replace(/[^0-9.-]/g, '');
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

function toMajor(minor: unknown): number | null {
  if (minor === undefined || minor === null) return null;
  return Math.round(Number(minor)) / 100;
}

function resolveBillStatus(b: Record<string, unknown>, now = new Date()): string {
  if (b.status === 'paid') return 'paid';
  if (b.due_date) {
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (new Date(String(b.due_date)).getTime() < startToday) return 'overdue';
  }
  return 'unpaid';
}

function serializeBill(b: Record<string, unknown>) {
  const file = (b.file || {}) as Record<string, unknown>;
  const items = Array.isArray(b.items) ? b.items : [];
  return {
    id: b.id,
    _id: b.id,
    expenseId: b.expense_id ?? null,
    vendor: b.vendor,
    invoiceNumber: b.invoice_number ?? null,
    issueDate: b.issue_date,
    dueDate: b.due_date ?? null,
    currency: b.currency ?? 'PKR',
    subtotal: toMajor(b.subtotal_minor),
    tax: toMajor(b.tax_minor) ?? 0,
    taxRatePercent: b.tax_rate_percent ?? null,
    discount: toMajor(b.discount_minor) ?? 0,
    total: toMajor(b.total_minor) ?? 0,
    items: items.map((i: Record<string, unknown>) => ({
      description: i.description,
      quantity: i.quantity ?? 1,
      unitPrice: toMajor(i.unitPriceMinor ?? i.unit_price_minor) ?? 0,
      lineTotal: toMajor(i.lineTotalMinor ?? i.line_total_minor) ?? 0,
    })),
    category: b.category,
    status: resolveBillStatus(b),
    paidAt: b.paid_at ?? null,
    hasFile: Boolean(file.storageKey),
    fileName: file.originalName ?? null,
    source: b.source ?? 'manual',
    confidence: b.confidence ?? null,
    notes: b.notes ?? '',
    createdAt: b.created_at,
  };
}

billsRouter.get('/bills/summary', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const db = getSupabase();
  const { data: bills, error } = await db
    .from('bills')
    .select('*')
    .eq('user_id', user.id)
    .order('issue_date', { ascending: false });
  if (error) return c.json({ error: error.message }, 500);

  const now = new Date();
  const rows = bills || [];
  let total = 0;
  let totalPaid = 0;
  let totalUnpaid = 0;
  let totalOverdue = 0;
  const counts = { paid: 0, unpaid: 0, overdue: 0 };
  const upcoming: ReturnType<typeof serializeBill>[] = [];

  for (const b of rows) {
    const amt = toMajor(b.total_minor) || 0;
    const st = resolveBillStatus(b, now);
    total += amt;
    if (st === 'paid') {
      totalPaid += amt;
      counts.paid += 1;
    } else if (st === 'overdue') {
      totalOverdue += amt;
      counts.overdue += 1;
      upcoming.push(serializeBill(b));
    } else {
      totalUnpaid += amt;
      counts.unpaid += 1;
      upcoming.push(serializeBill(b));
    }
  }

  return c.json({
    summary: { billCount: rows.length, total, totalPaid, totalUnpaid, totalOverdue, counts },
    upcoming: upcoming.slice(0, 10),
    dueSoonAlerts: [],
  });
});

billsRouter.get('/bills', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const db = getSupabase();
  const status = c.req.query('status');
  const vendor = c.req.query('vendor');
  const search = c.req.query('search');
  const page = Math.max(1, Number.parseInt(c.req.query('page') || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(c.req.query('limit') || '20', 10) || 20));

  let q = db.from('bills').select('*').eq('user_id', user.id).order('issue_date', { ascending: false });
  if (vendor) q = q.ilike('vendor', vendor);
  if (search) q = q.or(`vendor.ilike.*${search}*,invoice_number.ilike.*${search}*,notes.ilike.*${search}*`);

  const { data, error } = await q;
  if (error) return c.json({ error: error.message }, 500);

  let rows = data || [];
  if (status) {
    rows = rows.filter((b) => resolveBillStatus(b) === status);
  }
  const total = rows.length;
  const paged = rows.slice((page - 1) * limit, page * limit).map(serializeBill);

  return c.json({
    bills: paged,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

billsRouter.post('/bills/scan', requireAuth, async (c) => {
  const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!apiKey) return c.json({ error: 'GEMINI_API_KEY is not configured on the server' }, 503);

  const formData = await c.req.raw.formData().catch(() => null);
  const file = formData?.get('bill');
  if (!(file instanceof File)) return c.json({ error: 'Bill file is required' }, 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  const b64 = btoa(binary);

  const prompt =
    'Extract invoice/receipt details as strict JSON with keys: isBillDocument (boolean), vendor (string), invoiceNumber (string|null), issueDate (YYYY-MM-DD|null), dueDate (YYYY-MM-DD|null), currency (PKR|USD|EUR|GBP|INR), subtotal (number|null), tax (number|null), discount (number|null), total (number), category (string), items (array of {description, quantity, unitPrice, lineTotal}).';

  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  const res = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inlineData: { mimeType: file.type || 'image/png', data: b64 } },
          ],
        },
      ],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  if (!res.ok) return c.json({ error: `Gemini returned ${res.status}` }, 502);
  const payload = await res.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  try {
    const parsed = JSON.parse(text);
    return c.json({ extracted: parsed });
  } catch {
    return c.json({ error: 'Could not parse AI bill scan output' }, 422);
  }
});

billsRouter.post('/bills', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const db = getSupabase();

  let body: Record<string, unknown> = {};
  let uploadedFile: File | null = null;
  const contentType = c.req.header('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    const form = await c.req.raw.formData();
    for (const [k, v] of form.entries()) {
      if (v instanceof File) {
        if (k === 'bill') uploadedFile = v;
      } else {
        body[k] = v;
      }
    }
    if (typeof body.items === 'string') {
      try {
        body.items = JSON.parse(body.items);
      } catch {
        body.items = [];
      }
    }
  } else {
    body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  }

  const vendor = String(body.vendor || '').trim();
  const totalMinor = toMinor(body.total);
  if (!vendor) return c.json({ error: 'Vendor is required' }, 400);
  if (totalMinor === null) return c.json({ error: 'A valid total is required' }, 400);

  const currency = SUPPORTED_CURRENCIES.includes(String(body.currency || 'PKR').toUpperCase())
    ? String(body.currency || 'PKR').toUpperCase()
    : 'PKR';

  const category = String(body.category || 'Other').trim() || 'Other';
  const issueDate = body.issueDate ? new Date(String(body.issueDate)).toISOString() : new Date().toISOString();
  const dueDate = body.dueDate ? new Date(String(body.dueDate)).toISOString() : null;
  const invoiceNumber = body.invoiceNumber ? String(body.invoiceNumber).trim().slice(0, 120) : null;

  let fileMeta: Record<string, unknown> = {};
  if (uploadedFile && uploadedFile.size > 0) {
    const safeName = uploadedFile.name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 100) || 'bill';
    const objectPath = `${user.id}/${Date.now()}-${safeName}`;
    const bytes = new Uint8Array(await uploadedFile.arrayBuffer());
    const { error: upErr } = await db.storage.from(BILL_BUCKET).upload(objectPath, bytes, {
      contentType: uploadedFile.type || 'application/octet-stream',
      upsert: false,
    });
    if (upErr) return c.json({ error: `Failed to store attachment: ${upErr.message}` }, 500);
    fileMeta = {
      storageKey: objectPath,
      mimeType: uploadedFile.type || 'application/octet-stream',
      size: uploadedFile.size,
      originalName: safeName,
    };
  }

  const { data: exp } = await db
    .from('expenses')
    .insert({
      user_id: user.id,
      category,
      amount_minor: totalMinor,
      note: [vendor, invoiceNumber].filter(Boolean).join(' · ').slice(0, 500),
      date: issueDate,
    })
    .select('*')
    .single();

  const { data: bill, error } = await db
    .from('bills')
    .insert({
      user_id: user.id,
      expense_id: exp?.id ?? null,
      vendor,
      invoice_number: invoiceNumber,
      issue_date: issueDate,
      due_date: dueDate,
      currency,
      subtotal_minor: toMinor(body.subtotal) ?? totalMinor,
      tax_minor: toMinor(body.tax) ?? 0,
      discount_minor: toMinor(body.discount) ?? 0,
      total_minor: totalMinor,
      items: Array.isArray(body.items) ? body.items : [],
      category,
      status: body.status === 'paid' ? 'paid' : 'unpaid',
      paid_at: body.status === 'paid' ? new Date().toISOString() : null,
      file: fileMeta,
      source: body.source === 'scanned' ? 'scanned' : 'manual',
      notes: String(body.notes || ''),
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') return c.json({ error: 'A matching bill already exists.', code: 'DUPLICATE_BILL' }, 409);
    return c.json({ error: error.message }, 500);
  }

  return c.json({ bill: serializeBill(bill) }, 201);
});

billsRouter.get('/bills/:id', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid bill id' }, 400);

  const db = getSupabase();
  const { data: bill } = await db.from('bills').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!bill) return c.json({ error: 'Bill not found' }, 404);
  return c.json({ bill: serializeBill(bill) });
});

billsRouter.patch('/bills/:id/status', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid bill id' }, 400);

  const body = await c.req.json().catch(() => null);
  if (body?.status !== 'paid' && body?.status !== 'unpaid') {
    return c.json({ error: 'Status must be paid or unpaid' }, 400);
  }

  const db = getSupabase();
  const { data: bill } = await db
    .from('bills')
    .update({ status: body.status, paid_at: body.status === 'paid' ? new Date().toISOString() : null })
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .maybeSingle();

  if (!bill) return c.json({ error: 'Bill not found' }, 404);
  return c.json({ bill: serializeBill(bill) });
});

billsRouter.put('/bills/:id', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid bill id' }, 400);

  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  if (body.vendor !== undefined) patch.vendor = String(body.vendor).trim();
  if (body.notes !== undefined) patch.notes = String(body.notes);
  if (body.status === 'paid' || body.status === 'unpaid') {
    patch.status = body.status;
    patch.paid_at = body.status === 'paid' ? new Date().toISOString() : null;
  }
  if (body.total !== undefined) {
    const m = toMinor(body.total);
    if (m === null) return c.json({ error: 'Invalid total' }, 400);
    patch.total_minor = m;
  }

  const db = getSupabase();
  const { data: bill } = await db.from('bills').update(patch).eq('id', id).eq('user_id', user.id).select('*').maybeSingle();
  if (!bill) return c.json({ error: 'Bill not found' }, 404);
  return c.json({ bill: serializeBill(bill) });
});

billsRouter.delete('/bills/:id', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid bill id' }, 400);

  const db = getSupabase();
  const { data: bill } = await db.from('bills').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!bill) return c.json({ error: 'Bill not found' }, 404);

  if (bill.file?.storageKey) {
    await db.storage.from(BILL_BUCKET).remove([bill.file.storageKey]);
  }
  if (bill.expense_id) {
    await db.from('expenses').delete().eq('id', bill.expense_id).eq('user_id', user.id);
  }
  await db.from('bills').delete().eq('id', id).eq('user_id', user.id);
  return c.json({ ok: true });
});

billsRouter.get('/bills/:id/file', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid bill id' }, 400);

  const db = getSupabase();
  const { data: bill } = await db.from('bills').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!bill) return c.json({ error: 'Bill not found' }, 404);
  if (!bill.file?.storageKey) return c.json({ error: 'This bill has no attached document' }, 404);

  const { data: blob, error } = await db.storage.from(BILL_BUCKET).download(bill.file.storageKey);
  if (error || !blob) return c.json({ error: 'Stored file not found' }, 404);

  const buf = await blob.arrayBuffer();
  const disp = c.req.query('download') === '1' ? 'attachment' : 'inline';
  return new Response(buf, {
    headers: {
      'content-type': bill.file.mimeType || 'application/octet-stream',
      'content-disposition': `${disp}; filename="${bill.file.originalName || 'bill'}"`,
      'x-content-type-options': 'nosniff',
    },
  });
});

export default billsRouter;
