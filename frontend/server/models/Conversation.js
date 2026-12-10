import { createSupabaseModel } from '../utils/supabaseModel.js';

export const Conversation = createSupabaseModel({
  table: 'conversations',
  fieldMap: {
    user: 'user_id',
    title: 'title',
    messages: 'messages',
    lastMessageAt: 'last_message_at',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
  dateFields: ['lastMessageAt'],
  defaults: () => ({
    title: 'New chat',
    messages: [],
    lastMessageAt: new Date(),
  }),
  beforeSave: (data) => {
    if (typeof data.title === 'string') {
      data.title = data.title.trim();
    }
  },
});
