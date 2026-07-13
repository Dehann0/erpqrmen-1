import { createSupabaseServer } from "@/lib/supabase";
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
  | { ok: false; reason: "not_found" | "inactive" | "expired"; settings?: RestaurantSettings; endedAt?: string };

function sortKey(row: Record<string, unknown>): number | string {
  const order = row.sort_order;
  if (order !== null && order !== undefined && order !== "") return order as number | string;
  return (row.id as number | string) ?? 0;
}

export async function loadTenantBySlug(rawSlug: string): Promise<TenantLoadResult> {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return { ok: false, reason: "not_found" };

  const sb = createSupabaseServer();

  // Step A — restaurant_settings by slug
  const { data: settingsRow, error: settingsError } = await sb
    .from("restaurant_settings")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (settingsError) {
    console.error("[tenant] restaurant_settings", settingsError.message);
  }

  if (!settingsRow) return { ok: false, reason: "not_found" };

  const settings = settingsRow as RestaurantSettings;
  const license = evaluateLicense(settings);

  // Step B — license guardrails
  if (license.state === "inactive") {
    return { ok: false, reason: "inactive", settings };
  }
  if (license.state === "expired") {
    return { ok: false, reason: "expired", settings, endedAt: license.endedAt };
  }

  const businessId = Number(settings.business_id);
  if (!Number.isInteger(businessId) || businessId < 1) {
    return { ok: false, reason: "not_found", settings };
  }

  let productRows: Record<string, unknown>[] | null = null;
  let productError: { message: string } | null = null;

  {
    const first = await sb
      .from("products")
      .select("*")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (first.error) {
      const fallback = await sb
        .from("products")
        .select("*")
        .eq("business_id", businessId)
        .eq("is_active", true);
      productRows = (fallback.data as Record<string, unknown>[] | null) || null;
      productError = fallback.error;
    } else {
      productRows = (first.data as Record<string, unknown>[] | null) || null;
    }
  }

  const { data: categoryRows, error: categoryError } = await sb
    .from("categories")
    .select("*")
    .eq("business_id", businessId)
    .eq("is_active", true);

  if (productError) console.error("[tenant] products", productError.message);
  if (categoryError) {
    console.warn("[tenant] categories", categoryError.message);
  }

  const categories: MenuCategory[] = (categoryRows || [])
    .map((r) => mapCategory(r as Record<string, unknown>))
    .filter((c): c is MenuCategory => Boolean(c));

  const catMap: Record<string, string> = {};
  for (const c of categories) catMap[String(c.id)] = c.name;

  const products: MenuProduct[] = (productRows || [])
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
