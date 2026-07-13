import { TenantMenuClient } from "@/components/TenantMenuClient";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

/**
 * Always load tenant data in the browser.
 * Netlify serverless → Supabase often throws TypeError: fetch failed;
 * the anon key is public by design and RLS protects the data.
 */
export default async function TenantMenuPage({ params }: PageProps) {
  const { slug } = await params;
  return <TenantMenuClient slug={slug} />;
}
