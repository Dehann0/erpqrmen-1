import { createClient } from "@supabase/supabase-js";

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  return { url, anonKey, ok: Boolean(url && anonKey) };
}

export function createSupabaseBrowser() {
  const { url, anonKey, ok } = getSupabaseEnv();
  if (!ok) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY");
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createSupabaseServer() {
  return createSupabaseBrowser();
}
