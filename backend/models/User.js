import bcrypt from 'bcryptjs';
import { createSupabaseModel } from '../utils/supabaseModel.js';

export const User = createSupabaseModel({
  table: 'users',
  fieldMap: {
    email: 'email',
    passwordHash: 'password_hash',
    fullName: 'full_name',
    isAdmin: 'is_admin',
    isSuspended: 'is_suspended',
    lastLoginAt: 'last_login_at',
    failedLoginCount: 'failed_login_count',
    lockUntil: 'lock_until',
    passwordResetTokenHash: 'password_reset_token_hash',
    passwordChangedAt: 'password_changed_at',
    passwordResetExpiresAt: 'password_reset_expires_at',
    aiDailyLimit: 'ai_daily_limit',
    monthlyBudget: 'monthly_budget',
    currency: 'currency',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  dateFields: ['lastLoginAt', 'lockUntil', 'passwordChangedAt', 'passwordResetExpiresAt'],
  hiddenFields: ['passwordHash', 'passwordResetTokenHash', 'passwordResetExpiresAt'],
  defaults: {
    fullName: '',
    isAdmin: false,
    isSuspended: false,
    lastLoginAt: null,
    failedLoginCount: 0,
    lockUntil: null,
    passwordResetTokenHash: null,
    passwordChangedAt: null,
    passwordResetExpiresAt: null,
    aiDailyLimit: 100,
    monthlyBudget: 50000,
    currency: 'PKR',
  },
  beforeSave: (data) => {
    if (typeof data.email === 'string') {
      data.email = data.email.trim().toLowerCase();
    }
    if (typeof data.fullName === 'string') {
      data.fullName = data.fullName.trim();
    }
    if (data.monthlyBudget !== undefined) {
      data.monthlyBudget = Number(data.monthlyBudget);
    }
  },
  methods: {
    async matchPassword(enteredPassword) {
      return bcrypt.compare(enteredPassword, this.passwordHash);
    },
  },
  statics: {
    async hashPassword(password) {
      const salt = await bcrypt.genSalt(12);
      return bcrypt.hash(password, salt);
    },
  },
  toJSONTransform: (doc, ret) => {
    ret.id = String(doc.id);
    ret.monthlyBudget = Number(ret.monthlyBudget ?? 50000);
    delete ret.failedLoginCount;
    delete ret.lockUntil;
    delete ret.passwordChangedAt;
    // Frontend compatibility aliases
    ret.full_name = ret.fullName;
    ret.monthly_budget = ret.monthlyBudget;
    ret.is_admin = ret.isAdmin;
    ret.joined_at = ret.createdAt;
    return ret;
  },
});
