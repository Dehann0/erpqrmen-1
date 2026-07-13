import { loadTenantBySlug } from "@/lib/tenant";
import { MenuApp } from "@/components/MenuApp";
import { RestaurantNotFound } from "@/components/RestaurantNotFound";
import { LicenseLockedScreen } from "@/components/LicenseLockedScreen";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function TenantMenuPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadTenantBySlug(slug);

  if (!result.ok && (result.reason === "not_found" || result.reason === "config_error")) {
    return <RestaurantNotFound slug={slug} detail={result.detail} />;
  }

  if (!result.ok && (result.reason === "inactive" || result.reason === "expired")) {
    return (
      <LicenseLockedScreen
        restaurantName={result.settings?.name}
        reason={result.reason}
      />
    );
  }

  if (!result.ok) {
    return <RestaurantNotFound slug={slug} detail={result.detail} />;
  }

  return <MenuApp bundle={result.data} />;
}
