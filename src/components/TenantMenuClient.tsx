"use client";

import { useEffect, useState } from "react";
import { createSupabaseClient } from "@/lib/supabase";
import { loadTenantBySlug } from "@/lib/tenant";
import { MenuApp } from "@/components/MenuApp";
import { RestaurantNotFound } from "@/components/RestaurantNotFound";
import { LicenseLockedScreen } from "@/components/LicenseLockedScreen";
import type { TenantBundle } from "@/types/tenant";

export function TenantMenuClient({ slug }: { slug: string }) {
  const [bundle, setBundle] = useState<TenantBundle | null>(null);
  const [error, setError] = useState<{
    reason: "not_found" | "inactive" | "expired" | "config_error";
    detail?: string;
    name?: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const client = createSupabaseClient();
        const result = await loadTenantBySlug(slug, client);
        if (cancelled) return;

        if (!result.ok) {
          setError({
            reason: result.reason,
            detail: result.detail,
            name: result.settings?.name,
          });
          setBundle(null);
        } else {
          setBundle(result.data);
          setError(null);
        }
      } catch (err) {
        if (cancelled) return;
        setError({
          reason: "config_error",
          detail: err instanceof Error ? err.message : String(err),
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#0b1210] text-white">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#4c7a70] border-t-transparent" />
          <p className="mt-4 text-sm text-white/60">Menü yükleniyor…</p>
        </div>
      </main>
    );
  }

  if (error?.reason === "inactive" || error?.reason === "expired") {
    return <LicenseLockedScreen restaurantName={error.name} reason={error.reason} />;
  }

  if (error || !bundle) {
    return (
      <RestaurantNotFound
        slug={slug}
        detail={error?.detail || "Menü yüklenemedi."}
      />
    );
  }

  return <MenuApp bundle={bundle} />;
}
