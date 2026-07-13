import { redirect } from "next/navigation";

/** Default tenant for this deployment — QR / ana URL doğrudan menüyü açar */
const DEFAULT_SLUG = process.env.NEXT_PUBLIC_DEFAULT_SLUG?.trim() || "tamara-han-sofrasi";

export default function HomePage() {
  redirect(`/${DEFAULT_SLUG}`);
}
