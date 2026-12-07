import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import "react-native-url-polyfill/auto";

const configuredSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

if (!configuredSupabaseUrl || !supabaseKey) {
  throw new Error(
    "Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY before starting BoardPoint.",
  );
}

function getJwtRole(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const decode = (globalThis as { atob?: (data: string) => string }).atob;
  if (typeof decode !== 'function') return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(decode(padded)) as { role?: unknown };
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

const clientKeyRole = getJwtRole(supabaseKey);
if (supabaseKey.startsWith('sb_secret_') || clientKeyRole === 'service_role') {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_ANON_KEY is a secret/service-role key. Browser and mobile clients must use the anon or publishable key. Replace it with the publishable key from Supabase, then restart Expo with `npx expo start -c`.',
  );
}

let parsedSupabaseUrl: URL;
try {
  parsedSupabaseUrl = new URL(configuredSupabaseUrl);
} catch {
  throw new Error('EXPO_PUBLIC_SUPABASE_URL must be a valid absolute URL.');
}
const normalizedPath = parsedSupabaseUrl.pathname.replace(/\/+$/, '');
if (normalizedPath === '/rest/v1') {
  console.warn(
    'EXPO_PUBLIC_SUPABASE_URL should be the project root, not the REST endpoint. Removing /rest/v1.',
  );
  parsedSupabaseUrl.pathname = '';
} else if (normalizedPath !== '') {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL must be the Supabase project root URL (without an API path).',
  );
}
if (
  parsedSupabaseUrl.search
  || parsedSupabaseUrl.hash
  || parsedSupabaseUrl.username
  || parsedSupabaseUrl.password
) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL must not contain credentials, a query, or a fragment.',
  );
}
const supabaseUrl = parsedSupabaseUrl.origin;

let persistAuthSession = true;
const transientSessions = new Map<string, string>();

const authStorage = {
  async getItem(key: string) {
    if (!persistAuthSession) return transientSessions.get(key) ?? null;
    return (await AsyncStorage.getItem(key)) ?? transientSessions.get(key) ?? null;
  },
  async setItem(key: string, value: string) {
    if (persistAuthSession) {
      await AsyncStorage.setItem(key, value);
    } else {
      transientSessions.set(key, value);
    }
  },
  async removeItem(key: string) {
    transientSessions.delete(key);
    await AsyncStorage.removeItem(key);
  },
};

export function setAuthPersistence(rememberMe: boolean): void {
  persistAuthSession = rememberMe;
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    // PKCE binds the OAuth authorization code to this client. On web the
    // library must consume the `?code=` returned to /auth/callback; on native
    // the code is exchanged manually from the deep link.
    flowType: 'pkce',
    detectSessionInUrl: Platform.OS === 'web',
  },
});
