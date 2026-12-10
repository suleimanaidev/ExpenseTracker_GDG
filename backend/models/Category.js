import { createSupabaseModel } from '../utils/supabaseModel.js';
import { User } from './User.js';

export const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', color: '#E07A5F', icon: '🍕' },
  { name: 'Drinks & Milk', color: '#4EA8DE', icon: '🥛' },
  { name: 'Shopping', color: '#F2CC8F', icon: '🛍️' },
  { name: 'Housing', color: '#81B29A', icon: '🏠' },
  { name: 'Utilities', color: '#3D405B', icon: '⚡' },
  { name: 'Transport', color: '#6B705C', icon: '🚗' },
  { name: 'Entertainment', color: '#9B5DE5', icon: '🎬' },
  { name: 'Health', color: '#00A19B', icon: '💊' },
  { name: 'Other', color: '#747982', icon: '📦' },
];

export const Category = createSupabaseModel({
  table: 'categories',
  fieldMap: {
    user: 'user_id',
    name: 'name',
    color: 'color',
    icon: 'icon',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  defaults: {
    color: '#00A19B',
    icon: '📦',
  },
  beforeSave: (data) => {
    if (typeof data.name === 'string') {
      data.name = data.name.trim();
    }
  },
  populateConfig: {
    user: { model: () => User },
  },
  toJSONTransform: (doc, ret) => {
    ret.id = String(doc.id);
    ret.emoji = ret.icon;
    ret.user_id = ret.user ? String(ret.user) : null;
    return ret;
  },
});
