import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = isValidHttpUrl(rawUrl) && rawKey.length > 0;

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

const OFFLINE_ERROR = {
  message: 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to enable backend features.',
  code: 'SUPABASE_NOT_CONFIGURED',
  details: '',
  hint: '',
  name: 'SupabaseOfflineError',
};

function createOfflineQueryBuilder() {
  const result = {
    data: null,
    error: OFFLINE_ERROR,
    count: 0,
    status: 503,
    statusText: 'Service Unavailable',
  };

  const builder: Record<string | symbol, unknown> = {};
  const proxy = new Proxy(builder, {
    get(_target, prop) {
      if (prop === 'then') {
        return (resolve: (v: typeof result) => unknown, reject?: (e: unknown) => unknown) =>
          Promise.resolve(result).then(resolve, reject);
      }
      if (prop === 'catch') {
        return (onRejected: (e: unknown) => unknown) => Promise.resolve(result).catch(onRejected);
      }
      if (prop === 'finally') {
        return (onFinally: () => void) => Promise.resolve(result).finally(onFinally);
      }
      return () => proxy;
    },
  });

  return proxy;
}

function createOfflineChannel() {
  const channel = {
    on: () => channel,
    subscribe: (callback?: (status: string) => void) => {
      if (typeof callback === 'function') {
        queueMicrotask(() => callback('CLOSED'));
      }
      return channel;
    },
    unsubscribe: async () => 'ok',
    send: async () => 'error',
    track: async () => 'error',
    untrack: async () => 'ok',
  };
  return channel;
}

function createOfflineSupabaseClient(): SupabaseClient<Database> {
  if (typeof console !== 'undefined') {
    console.warn(
      '[Supabase] VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY is missing or malformed. Running in offline fallback mode.',
    );
  }

  const offlineAuthError = { ...OFFLINE_ERROR, status: 503, name: 'AuthError' };

  const client = {
    supabaseUrl: '',
    supabaseKey: '',
    from: () => createOfflineQueryBuilder(),
    schema: () => ({ from: () => createOfflineQueryBuilder(), rpc: () => createOfflineQueryBuilder() }),
    rpc: () => createOfflineQueryBuilder(),
    functions: {
      invoke: async () => ({ data: null, error: { ...OFFLINE_ERROR, name: 'FunctionsFetchError' } }),
      setAuth: () => {},
    },
    storage: {
      from: () => ({
        upload: async () => ({ data: null, error: OFFLINE_ERROR }),
        download: async () => ({ data: null, error: OFFLINE_ERROR }),
        remove: async () => ({ data: null, error: OFFLINE_ERROR }),
        list: async () => ({ data: [], error: OFFLINE_ERROR }),
        createSignedUrl: async () => ({ data: null, error: OFFLINE_ERROR }),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
      }),
    },
    channel: () => createOfflineChannel(),
    getChannels: () => [],
    removeChannel: async () => 'ok',
    removeAllChannels: async () => [],
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({
        data: {
          subscription: {
            id: 'offline-subscription',
            callback: () => {},
            unsubscribe: () => {},
          },
        },
      }),
      signInWithPassword: async () => ({ data: { user: null, session: null }, error: offlineAuthError }),
      signInWithOtp: async () => ({ data: { user: null, session: null }, error: offlineAuthError }),
      signInWithOAuth: async () => ({ data: { provider: null, url: null }, error: offlineAuthError }),
      signUp: async () => ({ data: { user: null, session: null }, error: offlineAuthError }),
      signOut: async () => ({ error: null }),
      resetPasswordForEmail: async () => ({ data: {}, error: offlineAuthError }),
      updateUser: async () => ({ data: { user: null }, error: offlineAuthError }),
      setSession: async () => ({ data: { user: null, session: null }, error: offlineAuthError }),
      refreshSession: async () => ({ data: { user: null, session: null }, error: offlineAuthError }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({
          data: { currentLevel: null, nextLevel: null, currentAuthenticationMethods: [] },
          error: null,
        }),
        listFactors: async () => ({ data: { all: [], totp: [], phone: [] }, error: null }),
        challenge: async () => ({ data: null, error: offlineAuthError }),
        verify: async () => ({ data: null, error: offlineAuthError }),
        enroll: async () => ({ data: null, error: offlineAuthError }),
        unenroll: async () => ({ data: null, error: offlineAuthError }),
      },
    },
  };

  return client as unknown as SupabaseClient<Database>;
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";
export const supabase: SupabaseClient<Database> = isSupabaseConfigured
  ? createClient<Database>(rawUrl, rawKey, {
      global: {
        fetch: createSupabaseFetch(rawKey),
      },
      auth: {
        storage: typeof localStorage !== 'undefined' ? localStorage : undefined,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : createOfflineSupabaseClient();
