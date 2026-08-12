import { createSupabaseServer, getSupabaseEnv, createSupabaseClient } from "@/lib/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import { evaluateLicense, normalizeSlug } from "@/lib/license";
import { mapCategory, mapProduct } from "@/lib/menu-mapper";
import type {
  MenuCategory,
  MenuProduct,
  RestaurantSettings,
  TenantBundle,
} from "@/types/tenant";

export type TenantLoadResult =
  | { ok: true; data: TenantBundle }
  | {
      ok: false;
      reason: "not_found" | "inactive" | "expired" | "config_error";
      settings?: RestaurantSettings;
      endedAt?: string;
      detail?: string;
    };

function sortKey(row: Record<string, unknown>): number | string {
  const order = row.sort_order;
  if (order !== null && order !== undefined && order !== "") return order as number | string;
  return (row.id as number | string) ?? 0;
}

function pickString(row: Record<string, unknown>, keys: string[]): string | null {
  for (const k of keys) {
    const v = row[k];
    if (v !== null && v !== undefined && String(v).trim() !== "") return String(v).trim();
  }
  return null;
}

function pickBool(row: Record<string, unknown>, keys: string[]): boolean | null {
  for (const k of keys) {
    if (!(k in row)) continue;
    const v = row[k];
    if (v === null || v === undefined) return null;
    if (typeof v === "boolean") return v;
    if (v === 1 || v === "1" || v === "true" || v === "t") return true;
    if (v === 0 || v === "0" || v === "false" || v === "f") return false;
  }
  return null;
}

/** Map real Supabase columns (restaurant_name, etc.) into our settings shape */
export function normalizeSettings(row: Record<string, unknown>): RestaurantSettings {
  return {
    id: (row.id as number | string) ?? "",
    business_id: (row.business_id as number | string) ?? "",
    slug: String(row.slug || "").trim(),
    name:
      pickString(row, ["name", "restaurant_name", "business_name", "title"]) ||
      null,
    location_label: pickString(row, ["location_label", "city", "location", "il"]),
    logo_url: pickString(row, ["logo_url", "logo", "logoUrl"]),
    video_url: pickString(row, ["video_url", "hero_video_url", "video", "videoUrl"]),
    primary_color: pickString(row, ["primary_color", "primaryColor", "theme_primary"]),
    secondary_color: pickString(row, [
      "secondary_color",
      "secondaryColor",
      "theme_secondary",
    ]),
    is_active: pickBool(row, ["is_active", "active", "license_active"]),
    license_end_date: pickString(row, [
      "license_end_date",
      "license_expires_at",
      "expires_at",
      "end_date",
    ]),
    phone: pickString(row, ["phone", "telefon", "phone_number"]),
    address: pickString(row, ["address", "adres"]),
    wifi_password: pickString(row, ["wifi_password", "wifi", "wifi_pass"]),
    description: pickString(row, ["description", "aciklama", "desc"]),
    instagram_url: pickString(row, [
      "instagram_url",
      "instagram",
      "instagramUrl",
      "ig_url",
    ]),
    yoltarifi_url: pickString(row, [
      "yoltarifi_url",
      "yol_tarifi_url",
      "maps_url",
      "directions_url",
      "google_maps_url",
    ]),
    degerlendirme_url: pickString(row, [
      "değerlendirme_url",
      "degerlendirme_url",
      "review_url",
      "google_review_url",
      "rating_url",
    ]),
    whatsapp_complaint_phone: pickString(row, [
      "whatsapp_complaint_phone",
      "whatsapp_sikayet",
      "whatsapp_complaint",
    ]),
  };
}

function businessIdVariants(raw: number | string): Array<number | string> {
  const s = String(raw).trim();
  const n = Number(s);
  const out: Array<number | string> = [];
  if (Number.isFinite(n) && n >= 1) out.push(n);
  if (s) out.push(s);
  return out.length ? out : [raw];
}

export async function loadTenantBySlug(
  rawSlug: string,
  client?: SupabaseClient,
): Promise<TenantLoadResult> {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return { ok: false, reason: "not_found" };

  const env = getSupabaseEnv();
  if (!env.ok) {
    return {
      ok: false,
      reason: "config_error",
      detail:
        "NEXT_PUBLIC_SUPABASE_URL / ANON_KEY eksik veya geçersiz (Netlify Environment Variables).",
    };
  }

  const sb = client || createSupabaseServer();

  let settingsRow: Record<string, unknown> | null = null;
  let settingsError: { message: string; code?: string } | null = null;

  try {
    const exact = await sb
      .from("restaurant_settings")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (exact.error) {
      settingsError = exact.error;
    } else if (exact.data) {
      settingsRow = exact.data as Record<string, unknown>;
    } else {
      const soft = await sb
        .from("restaurant_settings")
        .select("*")
        .ilike("slug", slug)
        .maybeSingle();
      if (soft.error) settingsError = soft.error;
      else if (soft.data) settingsRow = soft.data as Record<string, unknown>;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      reason: "config_error",
      detail: `Supabase bağlantı hatası (${env.host}): ${msg}. Netlify env URL/key = debox-sync Project Settings → API.`,
    };
  }

  if (settingsError) {
    console.error("[tenant] restaurant_settings", settingsError.message);
    const isFetch = /fetch failed|Failed to fetch|NetworkError|aborted/i.test(
      settingsError.message,
    );
    return {
      ok: false,
      reason: "config_error",
      detail: isFetch
        ? `Sunucu Supabase'e ulaşamadı (${env.host}). Netlify → Environment variables içinde NEXT_PUBLIC_SUPABASE_URL ve ANON_KEY değerlerini debox-sync projesinden aynen yapıştır; sonra Clear cache and deploy.`
        : `Supabase: ${settingsError.message}. Anon SELECT RLS politikası gerekebilir.`,
    };
  }

  if (!settingsRow) {
    return {
      ok: false,
      reason: "not_found",
      detail: `Proje bağlantısı OK (host=${env.host}) ama slug="${slug}" anon key ile BOŞ geldi. Table Editor'da satır görünüyorsa sebep %99 RLS: Authentication → Policies yok. Supabase SQL Editor'da supabase/FIX_RLS_NOW.sql dosyasını çalıştır. Ayrıca Vercel/Netlify'da ANON_KEY olarak Legacy JWT (eyJ... ile başlayan) kullan; sb_publishable_... değil.`,
    };
  }

  const settings = normalizeSettings(settingsRow);
  const license = evaluateLicense(settings);

  if (license.state === "inactive") {
    return { ok: false, reason: "inactive", settings };
  }
  if (license.state === "expired") {
    return { ok: false, reason: "expired", settings, endedAt: license.endedAt };
  }

  const idVariants = businessIdVariants(settings.business_id);
  if (!idVariants.length) {
    return {
      ok: false,
      reason: "config_error",
      settings,
      detail: "restaurant_settings.business_id boş veya geçersiz.",
    };
  }

  let productRows: Record<string, unknown>[] = [];
  let categoryRows: Record<string, unknown>[] = [];

  for (const bid of idVariants) {
    try {
      const first = await sb
        .from("products")
        .select("*")
        .eq("business_id", bid)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (!first.error && first.data) {
        productRows = first.data as Record<string, unknown>[];
      } else {
        const fallback = await sb.from("products").select("*").eq("business_id", bid);
        if (!fallback.error && fallback.data) {
          productRows = (fallback.data as Record<string, unknown>[]).filter((r) => {
            const a = r.is_active;
            return a === true || a === 1 || a === "true" || a == null;
          });
        }
      }

      const cats = await sb.from("categories").select("*").eq("business_id", bid);
      if (!cats.error && cats.data) {
        categoryRows = cats.data as Record<string, unknown>[];
      }
    } catch (err) {
      console.error("[tenant] menu fetch", err);
    }

    if (productRows.length || categoryRows.length) break;
  }

  const categories: MenuCategory[] = categoryRows
    .map((r) => mapCategory(r))
    .filter((c): c is MenuCategory => Boolean(c));

  const catMap: Record<string, string> = {};
  for (const c of categories) catMap[String(c.id)] = c.name;

  const products: MenuProduct[] = productRows
    .slice()
    .sort((a, b) => {
      const ka = sortKey(a);
      const kb = sortKey(b);
      if (ka < kb) return -1;
      if (ka > kb) return 1;
      return 0;
    })
    .map((r) => mapProduct(r, catMap))
    .filter((p): p is MenuProduct => Boolean(p));

  return {
    ok: true,
    data: {
      settings,
      license,
      products,
      categories,
    },
  };
}

export { createSupabaseClient };
