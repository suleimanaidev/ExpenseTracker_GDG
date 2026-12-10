import { createSupabaseModel } from '../utils/supabaseModel.js';

export const PlatformSettings = createSupabaseModel({
  table: 'platform_settings',
  fieldMap: {
    key: 'key',
    allowNewSignups: 'allow_new_signups',
    maintenanceMode: 'maintenance_mode',
    defaultAiDailyLimit: 'default_ai_daily_limit',
    maxUploadSizeBytes: 'max_upload_size_bytes',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  defaults: {
    key: 'default',
    allowNewSignups: true,
    maintenanceMode: false,
    defaultAiDailyLimit: 10,
    maxUploadSizeBytes: 4 * 1024 * 1024,
  },
});
