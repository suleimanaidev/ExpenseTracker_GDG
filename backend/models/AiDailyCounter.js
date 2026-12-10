import { createSupabaseModel } from '../utils/supabaseModel.js';

export const AiDailyCounter = createSupabaseModel({
  table: 'ai_daily_counters',
  fieldMap: {
    key: 'key',
    scope: 'scope',
    user: 'user_id',
    day: 'day',
    count: 'count',
    expiresAt: 'expires_at',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  dateFields: ['expiresAt'],
  defaults: {
    user: null,
    count: 0,
  },
});
