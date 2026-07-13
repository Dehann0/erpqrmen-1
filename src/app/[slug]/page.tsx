import { loadTenantBySlug } from "@/lib/tenant";
import { MenuApp } from "@/components/MenuApp";
import { RestaurantNotFound } from "@/components/RestaurantNotFound";
import { LicenseLockedScreen } from "@/components/LicenseLockedScreen";
import { TenantMenuClient } from "@/components/TenantMenuClient";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function TenantMenuPage({ params }: PageProps) {
  const { slug } = await params;

  // Prefer SSR; if Netlify→Supabase network fetch fails, fall back to browser fetch
  try {
    const result = await loadTenantBySlug(slug);

    if (result.ok) return <MenuApp bundle={result.data} />;

    if (result.reason === "inactive" || result.reason === "expired") {
      return (
        <LicenseLockedScreen
          restaurantName={result.settings?.name}
          reason={result.reason}
        />
      );
    }

    const isNetwork =
      result.reason === "config_error" &&
      /ulaşamadı|fetch failed|Failed to fetch|bağlantı/i.test(result.detail || "");

    if (isNetwork) {
      return <TenantMenuClient slug={slug} />;
    }

    return <RestaurantNotFound slug={slug} detail={result.detail} />;
  } catch {
    return <TenantMenuClient slug={slug} />;
  }
}
