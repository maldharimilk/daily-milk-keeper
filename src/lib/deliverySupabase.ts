import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

/**
 * Supabase client for /delivery/:token pages.
 * Sends x-access-token on every request so RLS can validate the delivery link.
 */
export const createDeliverySupabaseClient = (accessToken: string) => {
  const token = accessToken.trim();
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        "x-access-token": token,
      },
      fetch: (url, options = {}) => {
        const headers = new Headers(options.headers as HeadersInit | undefined);
        headers.set("x-access-token", token);
        if (supabaseAnonKey && !headers.has("apikey")) {
          headers.set("apikey", supabaseAnonKey);
        }
        return fetch(url, { ...options, headers });
      },
    },
  });
};
