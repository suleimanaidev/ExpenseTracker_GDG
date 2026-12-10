import { getSupabase } from '../config/db.js';
import { createSupabaseModel } from '../utils/supabaseModel.js';

export const Counter = createSupabaseModel({
  table: 'counters',
  fieldMap: {
    user: 'user_id',
    year: 'year',
    seq: 'seq',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  defaults: {
    seq: 0,
  },
});

/**
 * Returns the next invoice number for a user, e.g. "INV-2026-0007",
 * using an atomic Postgres RPC function.
 */
export const nextInvoiceNumber = async (userId, at = new Date()) => {
  const year = at.getFullYear();
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase client is not configured');

  const { data, error } = await supabase.rpc('next_invoice_number', {
    p_user_id: String(userId),
    p_year: year,
  });

  if (error) {
    throw new Error(`Failed to generate invoice number: ${error.message}`);
  }

  return `INV-${year}-${String(data).padStart(4, '0')}`;
};
