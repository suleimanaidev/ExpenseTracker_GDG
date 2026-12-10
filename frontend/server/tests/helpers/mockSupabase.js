import crypto from 'node:crypto';

const TABLE_DEFAULTS = {
  users: {
    full_name: '',
    is_admin: false,
    is_suspended: false,
    last_login_at: null,
    failed_login_count: 0,
    lock_until: null,
    password_reset_token_hash: null,
    password_changed_at: null,
    password_reset_expires_at: null,
    ai_daily_limit: 100,
    monthly_budget: 50000,
    currency: 'PKR',
  },
  categories: {
    color: '#00A19B',
    icon: '📦',
  },
  expenses: {
    note: '',
  },
  bills: {
    currency: 'PKR',
    tax_minor: 0,
    discount_minor: 0,
    items: [],
    status: 'unpaid',
    file: {},
    source: 'manual',
    notes: '',
  },
  counters: {
    seq: 0,
  },
  conversations: {
    title: 'New chat',
    messages: [],
  },
  ai_usage: {
    model: 'gemini-3.5-flash',
    tokens: null,
  },
  ai_daily_counters: {
    count: 0,
  },
  audit_logs: {
    metadata: {},
  },
  platform_settings: {
    key: 'default',
    allow_new_signups: true,
    maintenance_mode: false,
    default_ai_daily_limit: 10,
    max_upload_size_bytes: 4194304,
  },
};

function checkUniqueConstraints(tableName, rows, candidate, ignoreId = null) {
  const others = ignoreId ? rows.filter((r) => r.id !== ignoreId) : rows;
  if (tableName === 'users' && candidate.email !== undefined) {
    if (others.some((r) => r.email === candidate.email)) {
      return {
        code: '23505',
        message: 'duplicate key value violates unique constraint "users_email_key"',
      };
    }
  }
  if (tableName === 'categories') {
    if (others.some((r) => r.user_id === candidate.user_id && r.name === candidate.name)) {
      return {
        code: '23505',
        message: 'duplicate key value violates unique constraint "categories_user_id_name_key"',
      };
    }
  }
  if (tableName === 'bills' && candidate.invoice_number != null) {
    if (
      others.some(
        (r) =>
          r.user_id === candidate.user_id &&
          r.vendor === candidate.vendor &&
          r.invoice_number === candidate.invoice_number
      )
    ) {
      return {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "idx_bills_user_vendor_invoice_unique"',
      };
    }
  }
  if (tableName === 'counters') {
    if (others.some((r) => r.user_id === candidate.user_id && r.year === candidate.year)) {
      return {
        code: '23505',
        message: 'duplicate key value violates unique constraint "counters_user_id_year_key"',
      };
    }
  }
  if (tableName === 'ai_daily_counters') {
    if (others.some((r) => r.key === candidate.key)) {
      return {
        code: '23505',
        message: 'duplicate key value violates unique constraint "ai_daily_counters_key_key"',
      };
    }
  }
  if (tableName === 'platform_settings') {
    if (others.some((r) => r.key === candidate.key)) {
      return {
        code: '23505',
        message: 'duplicate key value violates unique constraint "platform_settings_key_key"',
      };
    }
  }
  return null;
}

function matchLike(value, pattern) {
  if (value == null) return false;
  const str = String(value);
  // Convert SQL/PostgREST LIKE pattern (% and *) to regex
  const normalized = pattern.replace(/\*/g, '%');
  let regexStr = '^';
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    if (ch === '\\' && i + 1 < normalized.length) {
      regexStr += normalized[i + 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      i += 1;
    } else if (ch === '%') {
      regexStr += '.*';
    } else if (ch === '_') {
      regexStr += '.';
    } else {
      regexStr += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  regexStr += '$';
  return new RegExp(regexStr, 'is').test(str);
}

function parseOrClause(orString) {
  // Splits top-level comma-separated conditions like "vendor.ilike.*foo*,notes.ilike.*bar*"
  return orString.split(',').map((part) => {
    const firstDot = part.indexOf('.');
    const secondDot = part.indexOf('.', firstDot + 1);
    const col = part.slice(0, firstDot);
    const op = part.slice(firstDot + 1, secondDot);
    const val = part.slice(secondDot + 1);
    return (row) => {
      if (op === 'ilike') return matchLike(row[col], val);
      if (op === 'eq') return String(row[col]) === val;
      if (op === 'neq') return String(row[col]) !== val;
      if (op === 'gte') return row[col] != null && row[col] >= val;
      if (op === 'gt') return row[col] != null && row[col] > val;
      if (op === 'lte') return row[col] != null && row[col] <= val;
      if (op === 'lt') return row[col] != null && row[col] < val;
      if (op === 'is' && val === 'null') return row[col] == null;
      return false;
    };
  });
}

function cloneRow(row) {
  return JSON.parse(JSON.stringify(row));
}

export function createMockSupabase() {
  const tables = {
    users: [],
    categories: [],
    expenses: [],
    bills: [],
    counters: [],
    conversations: [],
    ai_usage: [],
    ai_daily_counters: [],
    audit_logs: [],
    platform_settings: [
      {
        id: crypto.randomUUID(),
        key: 'default',
        allow_new_signups: true,
        maintenance_mode: false,
        default_ai_daily_limit: 10,
        max_upload_size_bytes: 4194304,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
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
      single: false,
    };

    const matchRow = (row) => state.filters.every((fn) => fn(row));

    const execute = async () => {
      if (!tables[tableName]) tables[tableName] = [];
      const rows = tables[tableName];

      if (state.op === 'insert') {
        const list = Array.isArray(state.payload) ? state.payload : [state.payload];
        const inserted = [];
        for (const item of list) {
          const now = new Date().toISOString();
          const record = {
            id: crypto.randomUUID(),
            created_at: now,
            updated_at: now,
            ...(TABLE_DEFAULTS[tableName] || {}),
            ...cloneRow(item),
          };
          const dupErr = checkUniqueConstraints(tableName, [...rows, ...inserted], record);
          if (dupErr) return { data: null, error: dupErr };
          inserted.push(record);
        }
        rows.push(...inserted);
        const result = inserted.map(cloneRow);
        return { data: state.single ? result[0] : result, error: null };
      }

      if (state.op === 'update') {
        const matched = rows.filter(matchRow);
        for (const r of matched) {
          const next = { ...r, ...cloneRow(state.payload), updated_at: new Date().toISOString() };
          const dupErr = checkUniqueConstraints(tableName, rows, next, r.id);
          if (dupErr) return { data: null, error: dupErr };
          Object.assign(r, next);
        }
        const result = matched.map(cloneRow);
        if (state.single) {
          if (result.length === 0) {
            return {
              data: null,
              error: {
                code: 'PGRST116',
                message: 'JSON object requested, multiple (or no) rows returned',
              },
            };
          }
          return { data: result[0], error: null };
        }
        return { data: result, error: null };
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
          if (av == null) return ord.ascending ? -1 : 1;
          if (bv == null) return ord.ascending ? 1 : -1;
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
      if (state.single) {
        if (filtered.length === 0) {
          return {
            data: null,
            error: {
              code: 'PGRST116',
              message: 'JSON object requested, multiple (or no) rows returned',
            },
          };
        }
        return { data: cloneRow(filtered[0]), error: null };
      }
      return {
        data: state.head ? null : filtered.map(cloneRow),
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
        state.filters.push((r) => (val === null ? r[col] == null : r[col] === val));
        return builder;
      },
      not(col, op, val) {
        if (op === 'is' && val === null) {
          state.filters.push((r) => r[col] != null);
        } else if (op === 'in') {
          const inner = String(val).replace(/^\(|\)$/g, '');
          const excluded = inner ? inner.split(',').map((s) => s.trim()) : [];
          state.filters.push((r) => !excluded.includes(String(r[col])));
        } else {
          state.filters.push((r) => r[col] !== val);
        }
        return builder;
      },
      in(col, vals) {
        state.filters.push((r) => vals.includes(r[col]));
        return builder;
      },
      ilike(col, pattern) {
        state.filters.push((r) => matchLike(r[col], pattern));
        return builder;
      },
      or(orString) {
        const matchers = parseOrClause(orString);
        state.filters.push((r) => matchers.some((fn) => fn(r)));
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
      maybeSingle() {
        return execute().then((res) => {
          if (res.error?.code === 'PGRST116') return { data: null, error: null };
          return res;
        });
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };
    return builder;
  };

  return {
    from: (tableName) => makeBuilder(tableName),
    async rpc(fnName, params = {}) {
      if (fnName === 'next_invoice_number') {
        const { p_user_id, p_year } = params;
        const existing = tables.counters.find((c) => c.user_id === p_user_id && c.year === p_year);
        if (existing) {
          existing.seq += 1;
          existing.updated_at = new Date().toISOString();
          return { data: existing.seq, error: null };
        }
        const created = {
          id: crypto.randomUUID(),
          user_id: p_user_id,
          year: p_year,
          seq: 1,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        tables.counters.push(created);
        return { data: 1, error: null };
      }

      if (fnName === 'reserve_ai_daily_counter') {
        const { p_key, p_scope, p_user_id, p_day, p_limit, p_expires_at } = params;
        if (p_limit <= 0) return { data: false, error: null };
        const existing = tables.ai_daily_counters.find((c) => c.key === p_key);
        if (existing) {
          if (existing.count < p_limit) {
            existing.count += 1;
            existing.updated_at = new Date().toISOString();
            return { data: true, error: null };
          }
          return { data: false, error: null };
        }
        tables.ai_daily_counters.push({
          id: crypto.randomUUID(),
          key: p_key,
          scope: p_scope,
          user_id: p_user_id,
          day: p_day,
          count: 1,
          expires_at: p_expires_at,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        return { data: true, error: null };
      }

      if (fnName === 'release_ai_daily_counter') {
        const { p_key } = params;
        const existing = tables.ai_daily_counters.find((c) => c.key === p_key);
        if (existing && existing.count > 0) {
          existing.count = Math.max(0, existing.count - 1);
          existing.updated_at = new Date().toISOString();
        }
        return { data: null, error: null };
      }

      return { data: null, error: { message: `Unknown RPC function: ${fnName}` } };
    },
    storage: {
      from: () => ({
        async upload(objectPath, buffer, opts) {
          if (storageFiles.has(objectPath)) {
            return { data: null, error: { message: 'The resource already exists' } };
          }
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
