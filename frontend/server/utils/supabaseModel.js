import { getSupabase } from '../config/db.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isValidId = (value) => {
  if (!value) return false;
  return UUID_REGEX.test(String(value));
};

const requireClient = () => {
  const client = getSupabase();
  if (!client) {
    throw new Error('Supabase client is not configured');
  }
  return client;
};

const normalizeDbError = (error) => {
  if (!error) return null;
  const err = new Error(error.message || 'Database error');
  if (error.code === '23505') {
    err.code = 11000;
  } else if (error.code) {
    err.code = error.code;
  }
  return err;
};

const toColumn = (fieldMap, key) => {
  if (key === '_id' || key === 'id') return 'id';
  return fieldMap[key] || key;
};

const toJsKey = (reverseMap, col) => {
  if (col === 'id') return 'id';
  return reverseMap[col] || col;
};

const serializeValue = (val) => {
  if (val instanceof Date) return val.toISOString();
  if (
    val &&
    typeof val === 'object' &&
    typeof val.toString === 'function' &&
    val.id &&
    !Array.isArray(val)
  ) {
    return val.id;
  }
  return val;
};

const parseSort = (sortSpec, fieldMap) => {
  if (!sortSpec) return [];
  if (typeof sortSpec === 'string') {
    return sortSpec
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => {
        const desc = part.startsWith('-');
        const key = desc ? part.slice(1) : part;
        return { column: toColumn(fieldMap, key), ascending: !desc };
      });
  }
  return Object.entries(sortSpec).map(([key, dir]) => ({
    column: toColumn(fieldMap, key),
    ascending: dir !== -1 && dir !== 'desc' && dir !== false,
  }));
};

const escapeLike = (str) => String(str).replace(/[%_\\]/g, '\\$&');

const regexSourceToLike = (source) => {
  let s = String(source);
  const anchoredStart = s.startsWith('^');
  const anchoredEnd = s.endsWith('$') && !s.endsWith('\\$');
  if (anchoredStart) s = s.slice(1);
  if (anchoredEnd) s = s.slice(0, -1);
  s = s.replace(/\\([.*+?^${}()|[\]\\])/g, '$1');
  const escaped = escapeLike(s);
  return `${anchoredStart ? '' : '%'}${escaped}${anchoredEnd ? '' : '%'}`;
};

const formatOrCondition = (fieldMap, clause) => {
  const parts = [];
  for (const [key, cond] of Object.entries(clause)) {
    const col = toColumn(fieldMap, key);
    if (cond && typeof cond === 'object' && !(cond instanceof Date) && !(cond instanceof RegExp)) {
      if (cond.$regex !== undefined) {
        const pattern = cond.$regex instanceof RegExp ? cond.$regex.source : String(cond.$regex);
        parts.push(`${col}.ilike.${regexSourceToLike(pattern).replace(/%/g, '*')}`);
      } else {
        if (cond.$eq !== undefined) parts.push(`${col}.eq.${serializeValue(cond.$eq)}`);
        if (cond.$neq !== undefined || cond.$ne !== undefined)
          parts.push(`${col}.neq.${serializeValue(cond.$neq ?? cond.$ne)}`);
        if (cond.$gte !== undefined) parts.push(`${col}.gte.${serializeValue(cond.$gte)}`);
        if (cond.$gt !== undefined) parts.push(`${col}.gt.${serializeValue(cond.$gt)}`);
        if (cond.$lte !== undefined) parts.push(`${col}.lte.${serializeValue(cond.$lte)}`);
        if (cond.$lt !== undefined) parts.push(`${col}.lt.${serializeValue(cond.$lt)}`);
      }
    } else if (cond instanceof RegExp) {
      parts.push(`${col}.ilike.${regexSourceToLike(cond.source).replace(/%/g, '*')}`);
    } else if (cond === null) {
      parts.push(`${col}.is.null`);
    } else {
      parts.push(`${col}.eq.${serializeValue(cond)}`);
    }
  }
  return parts.join(',');
};

const applyFilter = (query, filter, fieldMap) => {
  if (!filter || typeof filter !== 'object') return query;

  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined) continue;

    if (key === '$or' && Array.isArray(value)) {
      const orParts = value.map((clause) => formatOrCondition(fieldMap, clause)).filter(Boolean);
      if (orParts.length > 0) {
        query = query.or(orParts.join(','));
      }
      continue;
    }

    const col = toColumn(fieldMap, key);

    if (value === null) {
      query = query.is(col, null);
      continue;
    }

    if (value instanceof RegExp) {
      query = query.ilike(col, regexSourceToLike(value.source));
      continue;
    }

    if (typeof value === 'object' && !(value instanceof Date) && !Array.isArray(value)) {
      if (value.$gte !== undefined) query = query.gte(col, serializeValue(value.$gte));
      if (value.$gt !== undefined) query = query.gt(col, serializeValue(value.$gt));
      if (value.$lte !== undefined) query = query.lte(col, serializeValue(value.$lte));
      if (value.$lt !== undefined) query = query.lt(col, serializeValue(value.$lt));
      if (value.$ne !== undefined) {
        if (value.$ne === null) query = query.not(col, 'is', null);
        else query = query.neq(col, serializeValue(value.$ne));
      }
      if (Array.isArray(value.$in)) {
        const ids = value.$in.map(serializeValue);
        if (ids.length === 0) return query.in(col, ['00000000-0000-0000-0000-000000000000']);
        query = query.in(col, ids);
      }
      if (Array.isArray(value.$nin) && value.$nin.length > 0) {
        const ids = value.$nin.map(serializeValue);
        query = query.not(col, 'in', `(${ids.join(',')})`);
      }
      if (value.$regex !== undefined) {
        const pattern = value.$regex instanceof RegExp ? value.$regex.source : String(value.$regex);
        query = query.ilike(col, regexSourceToLike(pattern));
      }
      continue;
    }

    query = query.eq(col, serializeValue(value));
  }

  return query;
};

/**
 * Creates a Mongoose-like model backed by a Supabase PostgreSQL table.
 */
export function createSupabaseModel({
  table,
  fieldMap = {},
  dateFields = [],
  defaults = {},
  hiddenFields = [],
  methods = {},
  statics = {},
  toJSONTransform = null,
  beforeSave = null,
  populateConfig = {},
}) {
  const reverseMap = Object.fromEntries(Object.entries(fieldMap).map(([js, col]) => [col, js]));
  const dateSet = new Set(['createdAt', 'updatedAt', ...dateFields]);
  const hiddenSet = new Set(hiddenFields);

  const mapRowToJs = (row, includeHidden = false) => {
    if (!row) return null;
    const obj = { id: row.id, _id: row.id };
    for (const [col, val] of Object.entries(row)) {
      if (col === 'id') continue;
      const jsKey = toJsKey(reverseMap, col);
      if (!includeHidden && hiddenSet.has(jsKey)) continue;
      if (dateSet.has(jsKey) && val) {
        obj[jsKey] = new Date(val);
      } else {
        obj[jsKey] = val;
      }
    }
    return obj;
  };

  const mapJsToRow = (data) => {
    const row = {};
    for (const [key, val] of Object.entries(data)) {
      if (key === '_id' || key === 'id' || val === undefined) continue;
      const col = toColumn(fieldMap, key);
      row[col] = serializeValue(val);
    }
    return row;
  };

  const wrapInstance = (row, includeHidden = false) => {
    if (!row) return null;
    const data = mapRowToJs(row, includeHidden);
    const instance = Object.assign({}, data);

    Object.defineProperty(instance, 'toObject', {
      enumerable: false,
      value() {
        return { ...this };
      },
    });

    Object.defineProperty(instance, 'toJSON', {
      enumerable: false,
      value() {
        const plain = { ...this };
        delete plain._id;
        for (const h of hiddenSet) delete plain[h];
        if (toJSONTransform) return toJSONTransform(this, plain);
        return plain;
      },
    });

    Object.defineProperty(instance, 'save', {
      enumerable: false,
      async value() {
        const payload = { ...this };
        if (beforeSave) beforeSave(payload);
        const row = mapJsToRow(payload);
        const client = requireClient();

        if (!this.id) {
          const { data: inserted, error } = await client
            .from(table)
            .insert(row)
            .select('*')
            .single();
          if (error) throw normalizeDbError(error);
          Object.assign(this, mapRowToJs(inserted, true));
          return this;
        }

        if (fieldMap.updatedAt || table !== 'ai_usage') {
          row.updated_at = new Date().toISOString();
        }
        const { data: updated, error } = await client
          .from(table)
          .update(row)
          .eq('id', this.id)
          .select('*')
          .single();
        if (error) throw normalizeDbError(error);
        Object.assign(this, mapRowToJs(updated, true));
        return this;
      },
    });

    for (const [fnName, fn] of Object.entries(methods)) {
      Object.defineProperty(instance, fnName, {
        enumerable: false,
        value: fn,
      });
    }

    return instance;
  };

  const buildColumns = (selectStr) => {
    if (!selectStr) return { columns: '*', includeHidden: false };
    const tokens = selectStr.trim().split(/\s+/).filter(Boolean);
    const plusFields = tokens.filter((t) => t.startsWith('+')).map((t) => t.slice(1));
    const minusFields = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1));
    const explicitFields = tokens.filter((t) => !t.startsWith('+') && !t.startsWith('-'));

    const includeHidden =
      plusFields.some((f) => hiddenSet.has(f)) || explicitFields.some((f) => hiddenSet.has(f));

    if (explicitFields.length > 0) {
      const cols = new Set(['id']);
      for (const f of explicitFields) cols.add(toColumn(fieldMap, f));
      for (const f of plusFields) cols.add(toColumn(fieldMap, f));
      return { columns: Array.from(cols).join(','), includeHidden };
    }

    return { columns: '*', includeHidden, excludeFields: minusFields };
  };

  class Query {
    constructor(mode, filter = {}) {
      this._mode = mode; // 'many' | 'one' | 'count'
      this._filter = filter;
      this._select = null;
      this._sort = null;
      this._limit = null;
      this._skip = null;
      this._lean = false;
      this._populates = [];
    }

    select(str) {
      this._select = str;
      return this;
    }

    sort(spec) {
      this._sort = spec;
      return this;
    }

    limit(n) {
      this._limit = n;
      return this;
    }

    skip(n) {
      this._skip = n;
      return this;
    }

    lean() {
      this._lean = true;
      return this;
    }

    populate(field, selectFields) {
      this._populates.push({ field, selectFields });
      return this;
    }

    async exec() {
      const client = requireClient();

      if (this._mode === 'count') {
        let q = client.from(table).select('id', { count: 'exact', head: true });
        q = applyFilter(q, this._filter, fieldMap);
        const { count, error } = await q;
        if (error) throw normalizeDbError(error);
        return count || 0;
      }

      const { columns, includeHidden, excludeFields } = buildColumns(this._select);
      let q = client.from(table).select(columns);
      q = applyFilter(q, this._filter, fieldMap);

      for (const s of parseSort(this._sort, fieldMap)) {
        q = q.order(s.column, { ascending: s.ascending });
      }

      if (this._skip !== null && this._limit !== null) {
        q = q.range(this._skip, this._skip + this._limit - 1);
      } else if (this._limit !== null) {
        q = q.limit(this._limit);
      } else if (this._mode === 'one') {
        q = q.limit(1);
      }

      const { data, error } = await q;
      if (error) throw normalizeDbError(error);

      const rows = data || [];
      const formatRow = (row) => {
        const obj = this._lean ? mapRowToJs(row, includeHidden) : wrapInstance(row, includeHidden);
        if (excludeFields && obj) {
          for (const f of excludeFields) delete obj[f];
        }
        return obj;
      };

      let result =
        this._mode === 'one' ? (rows[0] ? formatRow(rows[0]) : null) : rows.map(formatRow);

      if (result && this._populates.length > 0) {
        const items = Array.isArray(result) ? result : [result];
        for (const pop of this._populates) {
          const cfg = populateConfig[pop.field];
          if (!cfg) continue;
          const ids = [
            ...new Set(
              items
                .map((i) => i[pop.field])
                .filter(Boolean)
                .map(String)
            ),
          ];
          if (ids.length === 0) continue;
          const related = await cfg
            .model()
            .find({ id: { $in: ids } })
            .select(pop.selectFields || '')
            .lean();
          const byId = new Map(related.map((r) => [String(r.id), r]));
          for (const item of items) {
            const key = item[pop.field] ? String(item[pop.field]) : null;
            if (key && byId.has(key)) {
              item[pop.field] = byId.get(key);
            }
          }
        }
      }

      return result;
    }

    then(resolve, reject) {
      return this.exec().then(resolve, reject);
    }
  }

  function Model(initialData = {}) {
    const base = typeof defaults === 'function' ? defaults() : { ...defaults };
    const merged = { ...base, ...initialData };
    return wrapInstance(merged, true);
  }

  Object.assign(Model, {
    find(filter = {}) {
      return new Query('many', filter);
    },

    findOne(filter = {}) {
      return new Query('one', filter);
    },

    findById(id) {
      if (!isValidId(id)) return new Query('one', { id: '00000000-0000-0000-0000-000000000000' });
      return new Query('one', { id: String(id) });
    },

    countDocuments(filter = {}) {
      return new Query('count', filter);
    },

    async create(docOrDocs) {
      const client = requireClient();
      const isArray = Array.isArray(docOrDocs);
      const list = isArray ? docOrDocs : [docOrDocs];
      const rows = list.map((d) => {
        const base = typeof defaults === 'function' ? defaults() : { ...defaults };
        const merged = { ...base, ...d };
        if (beforeSave) beforeSave(merged);
        return mapJsToRow(merged);
      });

      const { data, error } = await client.from(table).insert(rows).select('*');
      if (error) throw normalizeDbError(error);
      const instances = (data || []).map((r) => wrapInstance(r, true));
      return isArray ? instances : instances[0];
    },

    async insertMany(docs) {
      return Model.create(docs);
    },

    async findOneAndUpdate(filter, update, options = {}) {
      const existing = await Model.findOne(filter).lean();
      if (!existing && !options.upsert) return null;

      const client = requireClient();
      const setPayload = { ...(update.$set || {}) };
      for (const [k, v] of Object.entries(update || {})) {
        if (!k.startsWith('$')) setPayload[k] = v;
      }

      if (!existing && options.upsert) {
        const insertData = {
          ...(typeof defaults === 'function' ? defaults() : defaults),
          ...filter,
          ...(update.$setOnInsert || {}),
          ...setPayload,
        };
        if (update.$inc) {
          for (const [k, v] of Object.entries(update.$inc)) {
            insertData[k] = (insertData[k] || 0) + v;
          }
        }
        return Model.create(insertData);
      }

      if (update.$inc) {
        for (const [k, v] of Object.entries(update.$inc)) {
          setPayload[k] = (existing[k] || 0) + v;
        }
      }
      if (update.$push) {
        for (const [k, v] of Object.entries(update.$push)) {
          const cur = Array.isArray(existing[k]) ? existing[k] : [];
          setPayload[k] = [...cur, v];
        }
      }

      if (beforeSave) beforeSave(setPayload);
      const row = mapJsToRow(setPayload);
      if (table !== 'ai_usage') row.updated_at = new Date().toISOString();

      const { data, error } = await client
        .from(table)
        .update(row)
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) throw normalizeDbError(error);
      return wrapInstance(data, false);
    },

    async findByIdAndUpdate(id, update, options = {}) {
      if (!isValidId(id)) return null;
      return Model.findOneAndUpdate({ id: String(id) }, update, options);
    },

    async updateOne(filter, update) {
      const updated = await Model.findOneAndUpdate(filter, update, { new: true });
      return { matchedCount: updated ? 1 : 0, modifiedCount: updated ? 1 : 0 };
    },

    async updateMany(filter, update) {
      const client = requireClient();
      const setPayload = { ...(update.$set || {}) };
      for (const [k, v] of Object.entries(update || {})) {
        if (!k.startsWith('$')) setPayload[k] = v;
      }
      const row = mapJsToRow(setPayload);
      let q = client.from(table).update(row);
      q = applyFilter(q, filter, fieldMap);
      const { error } = await q;
      if (error) throw normalizeDbError(error);
      return { acknowledged: true };
    },

    async findOneAndDelete(filter) {
      const client = requireClient();
      const existing = await Model.findOne(filter).lean();
      if (!existing) return null;
      const { error } = await client.from(table).delete().eq('id', existing.id);
      if (error) throw normalizeDbError(error);
      return wrapInstance(existing, false);
    },

    async findByIdAndDelete(id) {
      if (!isValidId(id)) return null;
      return Model.findOneAndDelete({ id: String(id) });
    },

    async deleteOne(filter) {
      const deleted = await Model.findOneAndDelete(filter);
      return { deletedCount: deleted ? 1 : 0 };
    },

    async replaceOne(filter, doc) {
      const client = requireClient();
      const existing = await Model.findOne(filter).lean();
      if (!existing) return { matchedCount: 0, modifiedCount: 0 };
      const payload = { ...doc };
      if (beforeSave) beforeSave(payload);
      const row = mapJsToRow(payload);
      if (table !== 'ai_usage') row.updated_at = new Date().toISOString();
      const { error } = await client.from(table).update(row).eq('id', existing.id);
      if (error) throw normalizeDbError(error);
      return { matchedCount: 1, modifiedCount: 1 };
    },

    async deleteMany(filter = {}) {
      const client = requireClient();
      let q = client.from(table).delete();
      const hasKeys = filter && Object.keys(filter).length > 0;
      if (hasKeys) {
        q = applyFilter(q, filter, fieldMap);
      } else {
        q = q.neq('id', '00000000-0000-0000-0000-000000000000');
      }
      const { error } = await q;
      if (error) throw normalizeDbError(error);
      return { acknowledged: true };
    },

    ...statics,
  });

  return Model;
}
