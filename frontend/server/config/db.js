import { createClient } from '@supabase/supabase-js';

let supabaseClient = null;
let connected = false;

export const getSupabase = () => {
  if (supabaseClient) return supabaseClient;

  const url = process.env.SUPABASE_URL?.trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();

  if (!url || !key) return null;

  supabaseClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return supabaseClient;
};

/** Allows tests to inject a mock/in-memory Supabase-compatible client. */
export const setSupabaseClient = (client) => {
  supabaseClient = client;
  connected = Boolean(client);
};

export const connectDB = async () => {
  const client = getSupabase();
  if (!client) {
    connected = false;
    console.warn('⚠️ Supabase warning: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set.');
    return null;
  }

  try {
    const { error } = await client.from('platform_settings').select('key').limit(1);
    if (error) {
      connected = false;
      console.warn(`⚠️ Supabase connection warning: ${error.message}`);
      return null;
    }
    connected = true;
    console.log(`⚡ Supabase Connected: ${process.env.SUPABASE_URL}`);
    return client;
  } catch (error) {
    connected = false;
    console.warn(`⚠️ Supabase connection warning: ${error.message}`);
    return null;
  }
};

export const isDBConnected = () => {
  return connected && Boolean(getSupabase());
};

export const pingDB = async () => {
  const client = getSupabase();
  if (!client) {
    connected = false;
    return {
      ok: false,
      error: 'Database not configured (missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)',
    };
  }
  try {
    const { error } = await client.from('platform_settings').select('key').limit(1);
    if (error) {
      connected = false;
      return { ok: false, error: error.message };
    }
    connected = true;
    return { ok: true };
  } catch (err) {
    connected = false;
    return { ok: false, error: err.message };
  }
};
