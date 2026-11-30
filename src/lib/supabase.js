import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || "";

export const SUPABASE_BUCKET =
  import.meta.env.VITE_SUPABASE_BUCKET?.trim() || "report-evidence";

const SESSION_TOKEN_KEY = "silapor_session_token_v1";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function getSessionToken() {
  try {
    return (
      sessionStorage.getItem(SESSION_TOKEN_KEY) ||
      localStorage.getItem(SESSION_TOKEN_KEY) ||
      ""
    );
  } catch {
    return "";
  }
}

export function setSessionToken(token, rememberMe = true) {
  try {
    if (!token) {
      clearSessionToken();
      return;
    }
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    if (rememberMe) {
      localStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearSessionToken() {
  try {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    localStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

function customSupabaseFetch(input, init = {}) {
  const baseHeaders =
    init?.headers ?? (input instanceof Request ? input.headers : undefined);
  const headers = new Headers(baseHeaders);
  const token = getSessionToken();

  if (token) {
    headers.set("x-silapor-session", token);
  }

  return fetch(input, { ...init, headers });
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
      },
      global: {
        fetch: customSupabaseFetch,
      },
    })
  : null;
