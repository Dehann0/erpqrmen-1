import { createSupabaseServer, getSupabaseEnv } from "@/lib/supabase";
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

export async function loadTenantBySlug(rawSlug: string): Promise<TenantLoadResult> {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return { ok: false, reason: "not_found" };

  const env = getSupabaseEnv();
  if (!env.ok) {
    return {
      ok: false,
      reason: "config_error",
      detail: "NEXT_PUBLIC_SUPABASE_URL / ANON_KEY eksik (Netlify Environment Variables).",
    };
  }

  const sb = createSupabaseServer();

  // Step A — restaurant_settings by slug (exact, then ilike fallback)
  let settingsRow: Record<string, unknown> | null = null;
  let settingsError: { message: string; code?: string } | null = null;

  {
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
  }

  if (settingsError) {
    console.error("[tenant] restaurant_settings", settingsError.message);
    return {
      ok: false,
      reason: "config_error",
      detail: `Supabase: ${settingsError.message}. Tabloya anon SELECT RLS politikası ekle; Netlify env doğru projeyi (debox-sync) göstersin.`,
    };
  }

  if (!settingsRow) {
    return {
      ok: false,
      reason: "not_found",
      detail: `slug="${slug}" için satır gelmedi. Env farklı Supabase projesine bakıyor olabilir veya RLS anon okumayı engelliyor.`,
    };
  }

  const settings = normalizeSettings(settingsRow);
  const license = evaluateLicense(settings);

  // Step B — license guardrails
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

  // Step C — products + categories (business_id may be int or text)
  let productRows: Record<string, unknown>[] = [];
  let categoryRows: Record<string, unknown>[] = [];

  for (const bid of idVariants) {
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
    } else {
      const cats2 = await sb
        .from("categories")
        .select("*")
        .eq("business_id", bid)
        .eq("is_active", true);
      if (!cats2.error && cats2.data) categoryRows = cats2.data as Record<string, unknown>[];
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
