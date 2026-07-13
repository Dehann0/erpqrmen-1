import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function cleanEnv(value: string | undefined): string {
  return String(value || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/$/, "");
}

export function getSupabaseEnv() {
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  let host = "";
  let urlOk = false;
  try {
    const parsed = new URL(url);
    host = parsed.hostname;
    urlOk = parsed.protocol === "https:" && Boolean(host);
  } catch {
    urlOk = false;
  }

  return {
    url,
    anonKey,
    host,
    ok: Boolean(urlOk && anonKey),
  };
}

async function resilientFetch(input: RequestInfo | URL, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    return await fetch(input, {
      ...init,
      signal: init?.signal ?? controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function createSupabaseClient(): SupabaseClient {
  const { url, anonKey, ok, host } = getSupabaseEnv();
  if (!ok) {
    throw new Error(
      `Missing/invalid Supabase env (host=${host || "empty"}). Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY on Netlify.`,
    );
  }

  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: resilientFetch },
  });
}

export function createSupabaseBrowser() {
  return createSupabaseClient();
}

export function createSupabaseServer() {
  return createSupabaseClient();
}
