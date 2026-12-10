import { createSupabaseModel } from '../utils/supabaseModel.js';
import { User } from './User.js';

export const Bill = createSupabaseModel({
  table: 'bills',
  fieldMap: {
    user: 'user_id',
    expense: 'expense_id',
    vendor: 'vendor',
    invoiceNumber: 'invoice_number',
    issueDate: 'issue_date',
    dueDate: 'due_date',
    currency: 'currency',
    subtotalMinor: 'subtotal_minor',
    taxMinor: 'tax_minor',
    taxRatePercent: 'tax_rate_percent',
    discountMinor: 'discount_minor',
    totalMinor: 'total_minor',
    items: 'items',
    category: 'category',
    categoryRef: 'category_ref',
    status: 'status',
    paidAt: 'paid_at',
    file: 'file',
    source: 'source',
    confidence: 'confidence',
    notes: 'notes',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  dateFields: ['issueDate', 'dueDate', 'paidAt'],
  defaults: () => ({
    expense: null,
    invoiceNumber: null,
    issueDate: new Date(),
    dueDate: null,
    currency: 'PKR',
    subtotalMinor: null,
    taxMinor: 0,
    taxRatePercent: null,
    discountMinor: 0,
    items: [],
    categoryRef: null,
    status: 'unpaid',
    paidAt: null,
    file: {},
    source: 'manual',
    confidence: null,
    notes: '',
  }),
  beforeSave: (data) => {
    if (typeof data.vendor === 'string') data.vendor = data.vendor.trim();
    if (typeof data.category === 'string') data.category = data.category.trim();
    if (typeof data.notes === 'string') data.notes = data.notes.trim();
    if (data.invoiceNumber !== undefined) {
      if (data.invoiceNumber === null) {
        data.invoiceNumber = null;
      } else {
        const trimmed = String(data.invoiceNumber).trim();
        data.invoiceNumber = trimmed === '' ? null : trimmed;
      }
    }
    if (data.totalMinor !== undefined) data.totalMinor = Number(data.totalMinor);
    if (data.subtotalMinor !== undefined && data.subtotalMinor !== null) {
      data.subtotalMinor = Number(data.subtotalMinor);
    }
    if (data.taxMinor !== undefined) data.taxMinor = Number(data.taxMinor);
    if (data.discountMinor !== undefined) data.discountMinor = Number(data.discountMinor);
  },
  populateConfig: {
    user: { model: () => User },
  },
  toJSONTransform: (doc, ret) => {
    const major = (m) => (m === null || m === undefined ? null : Number(m) / 100);

    ret.id = String(doc.id);
    ret.total = major(ret.totalMinor);
    ret.subtotal = major(ret.subtotalMinor);
    ret.tax = major(ret.taxMinor);
    ret.discount = major(ret.discountMinor);
    ret.amount = major(ret.totalMinor);

    ret.items = (ret.items || []).map((i) => ({
      description: i.description,
      quantity: i.quantity,
      unitPrice: major(i.unitPriceMinor),
      lineTotal: major(i.lineTotalMinor),
    }));

    const dateOnly = (value) => {
      if (!value) return null;
      const d = new Date(value);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    ret.issue_date = dateOnly(ret.issueDate);
    ret.due_date = dateOnly(ret.dueDate);
    ret.invoice_number = ret.invoiceNumber ?? null;
    ret.expense_id = ret.expense ? String(ret.expense) : null;
    ret.category_id = ret.categoryRef ? String(ret.categoryRef) : null;
    ret.user_id = ret.user && typeof ret.user === 'object' ? String(ret.user.id) : String(ret.user);
    ret.hasFile = Boolean(ret.file?.storageKey);

    return ret;
  },
});
