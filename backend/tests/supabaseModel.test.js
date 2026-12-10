import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import crypto from 'node:crypto';
import { setSupabaseClient } from '../config/db.js';
import { isValidId } from '../utils/supabaseModel.js';
import { User } from '../models/User.js';
import { Expense } from '../models/Expense.js';
import { storeBillFile, openBillFile, deleteBillFile } from '../services/billStorageService.js';

function createMockSupabase() {
  const tables = {
    users: [],
    expenses: [],
    platform_settings: [{ id: crypto.randomUUID(), key: 'default', maintenance_mode: false }],
  };
  const storageFiles = new Map();

  const makeBuilder = (tableName) => {
    const state = {
      op: 'select',
      filters: [],
      orders: [],
      rangeArgs: null,
      limitCount: null,
      payload: null,
      selectCols: '*',
      head: false,
      countMode: false,
    };

    const matchRow = (row) =>
      state.filters.every((fn) => fn(row));

    const execute = async () => {
      const rows = tables[tableName] || [];
      if (state.op === 'insert') {
        const list = Array.isArray(state.payload) ? state.payload : [state.payload];
        const inserted = list.map((item) => ({
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...item,
        }));
        rows.push(...inserted);
        return { data: state.single ? inserted[0] : inserted, error: null };
      }

      if (state.op === 'update') {
        const matched = rows.filter(matchRow);
        for (const r of matched) Object.assign(r, state.payload);
        return { data: state.single ? matched[0] || null : matched, error: null };
      }

      if (state.op === 'delete') {
        tables[tableName] = rows.filter((r) => !matchRow(r));
        return { data: null, error: null };
      }

      let filtered = rows.filter(matchRow);
      for (const ord of state.orders) {
        filtered = [...filtered].sort((a, b) => {
          const av = a[ord.col];
          const bv = b[ord.col];
          if (av === bv) return 0;
          const cmp = av < bv ? -1 : 1;
          return ord.ascending ? cmp : -cmp;
        });
      }
      const totalCount = filtered.length;
      if (state.rangeArgs) {
        filtered = filtered.slice(state.rangeArgs[0], state.rangeArgs[1] + 1);
      } else if (state.limitCount !== null) {
        filtered = filtered.slice(0, state.limitCount);
      }
      return {
        data: state.head ? null : filtered.map((r) => ({ ...r })),
        count: state.countMode ? totalCount : undefined,
        error: null,
      };
    };

    const builder = {
      select(cols, opts = {}) {
        state.selectCols = cols;
        if (opts.head) state.head = true;
        if (opts.count) state.countMode = true;
        return builder;
      },
      insert(payload) {
        state.op = 'insert';
        state.payload = payload;
        return builder;
      },
      update(payload) {
        state.op = 'update';
        state.payload = payload;
        return builder;
      },
      delete() {
        state.op = 'delete';
        return builder;
      },
      eq(col, val) {
        state.filters.push((r) => r[col] === val);
        return builder;
      },
      neq(col, val) {
        state.filters.push((r) => r[col] !== val);
        return builder;
      },
      gte(col, val) {
        state.filters.push((r) => r[col] >= val);
        return builder;
      },
      gt(col, val) {
        state.filters.push((r) => r[col] > val);
        return builder;
      },
      lte(col, val) {
        state.filters.push((r) => r[col] <= val);
        return builder;
      },
      lt(col, val) {
        state.filters.push((r) => r[col] < val);
        return builder;
      },
      is(col, val) {
        state.filters.push((r) => r[col] === val);
        return builder;
      },
      in(col, vals) {
        state.filters.push((r) => vals.includes(r[col]));
        return builder;
      },
      order(col, { ascending = true } = {}) {
        state.orders.push({ col, ascending });
        return builder;
      },
      limit(n) {
        state.limitCount = n;
        return builder;
      },
      range(from, to) {
        state.rangeArgs = [from, to];
        return builder;
      },
      single() {
        state.single = true;
        return execute();
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };
    return builder;
  };

  return {
    from: (tableName) => makeBuilder(tableName),
    storage: {
      from: () => ({
        async upload(objectPath, buffer, opts) {
          storageFiles.set(objectPath, { buffer: Buffer.from(buffer), type: opts?.contentType });
          return { data: { path: objectPath }, error: null };
        },
        async download(objectPath) {
          const item = storageFiles.get(objectPath);
          if (!item) return { data: null, error: { message: 'Not found' } };
          return {
            data: {
              type: item.type,
              async arrayBuffer() {
                return item.buffer.buffer.slice(
                  item.buffer.byteOffset,
                  item.buffer.byteOffset + item.buffer.byteLength
                );
              },
            },
            error: null,
          };
        },
        async remove(paths) {
          for (const p of paths) storageFiles.delete(p);
          return { data: null, error: null };
        },
      }),
    },
  };
}

describe('Supabase model & storage adapter', () => {
  beforeEach(() => {
    setSupabaseClient(createMockSupabase());
  });

  afterEach(() => {
    setSupabaseClient(null);
  });

  it('validates UUIDs via isValidId', () => {
    expect(isValidId(crypto.randomUUID())).toBe(true);
    expect(isValidId('not-a-uuid')).toBe(false);
    expect(isValidId('')).toBe(false);
  });

  it('creates, queries, updates, and serializes User and Expense records', async () => {
    const hash = await User.hashPassword('Password123!');
    const user = await User.create({
      email: 'Test@Example.com',
      passwordHash: hash,
      fullName: 'Test User',
    });

    expect(user.email).toBe('test@example.com');
    expect(await user.matchPassword('Password123!')).toBe(true);
    expect(user.toJSON().passwordHash).toBeUndefined();
    expect(user.toJSON().full_name).toBe('Test User');

    const exp = await Expense.create({
      user: user.id,
      category: 'Food & Dining',
      amountMinor: 12550,
      note: 'Lunch',
    });
    expect(exp.toJSON().amount).toBe(125.5);

    const fetched = await Expense.find({ user: user.id }).sort({ date: -1 });
    expect(fetched).toHaveLength(1);
    expect(fetched[0].note).toBe('Lunch');
  });

  it('stores, reads, and deletes bill files via Supabase Storage', async () => {
    const uid = crypto.randomUUID();
    const stored = await storeBillFile({
      buffer: Buffer.from('hello pdf'),
      mimeType: 'application/pdf',
      originalName: '../receipt.pdf',
      userId: uid,
    });

    expect(stored.storageKey.startsWith(`${uid}/`)).toBe(true);
    expect(stored.originalName).toBe('receipt.pdf');

    const opened = await openBillFile(stored.storageKey, stored);
    const chunks = [];
    for await (const c of opened.stream) chunks.push(c);
    expect(Buffer.concat(chunks).toString()).toBe('hello pdf');
    expect(opened.mimeType).toBe('application/pdf');

    await deleteBillFile(stored.storageKey);
    await expect(openBillFile(stored.storageKey)).rejects.toThrow('Attachment not found');
  });
});
