import { createSupabaseModel } from '../utils/supabaseModel.js';
import { User } from './User.js';

export const Expense = createSupabaseModel({
  table: 'expenses',
  fieldMap: {
    user: 'user_id',
    category: 'category',
    categoryRef: 'category_ref',
    amountMinor: 'amount_minor',
    note: 'note',
    date: 'date',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  dateFields: ['date'],
  defaults: () => ({
    note: '',
    categoryRef: null,
    date: new Date(),
  }),
  beforeSave: (data) => {
    if (typeof data.category === 'string') data.category = data.category.trim();
    if (typeof data.note === 'string') data.note = data.note.trim();
    if (data.amountMinor !== undefined) data.amountMinor = Number(data.amountMinor);
  },
  populateConfig: {
    user: { model: () => User },
  },
  toJSONTransform: (doc, ret) => {
    ret.id = String(doc.id);
    ret.amount = Number(ret.amountMinor) / 100;
    const d = ret.date ? new Date(ret.date) : ret.createdAt ? new Date(ret.createdAt) : null;
    ret.spent_at = d ? d.toISOString() : null;
    ret.user_id = ret.user && typeof ret.user === 'object' ? String(ret.user.id) : String(ret.user);
    ret.category_id = ret.categoryRef ? String(ret.categoryRef) : null;
    delete ret.amountMinor;
    delete ret.categoryRef;
    return ret;
  },
});
