import { createSupabaseModel } from '../utils/supabaseModel.js';
import { User } from './User.js';

export const AuditLog = createSupabaseModel({
  table: 'audit_logs',
  fieldMap: {
    actor: 'actor_id',
    action: 'action',
    targetType: 'target_type',
    targetId: 'target_id',
    metadata: 'metadata',
    ip: 'ip',
    userAgent: 'user_agent',
    createdAt: 'created_at',
  },
  defaults: {
    targetId: null,
    metadata: {},
    ip: null,
    userAgent: null,
  },
  populateConfig: {
    actor: { model: () => User },
  },
});
