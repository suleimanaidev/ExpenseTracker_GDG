import { createSupabaseModel } from '../utils/supabaseModel.js';
import { User } from './User.js';

export const AiUsage = createSupabaseModel({
  table: 'ai_usage',
  fieldMap: {
    user: 'user_id',
    type: 'type',
    model: 'model',
    tokens: 'tokens',
    success: 'success',
    latencyMs: 'latency_ms',
    createdAt: 'created_at',
  },
  defaults: {
    model: 'gemini-3.5-flash',
    tokens: null,
  },
  populateConfig: {
    user: { model: () => User },
  },
});
