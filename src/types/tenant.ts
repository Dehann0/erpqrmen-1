export type RestaurantSettings = {
  id: number | string;
  business_id: number | string;
  slug: string;
  name: string | null;
  location_label: string | null;
  logo_url: string | null;
  video_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  is_active: boolean | null;
  license_end_date: string | null;
  phone: string | null;
  address: string | null;
  wifi_password: string | null;
  description: string | null;
  instagram_url: string | null;
  yoltarifi_url: string | null;
  degerlendirme_url: string | null;
  whatsapp_complaint_phone: string | null;
};

export type MenuProduct = {
  id: number | string;
  name: string;
  price: string;
  desc: string;
  tags: string[];
  tag: string;
  calories: string;
  prepTime: string;
  category: string;
  imageUrl: string | null;
  isChefChoice: boolean;
  raw: Record<string, unknown>;
};

export type MenuCategory = {
  id: number | string;
  name: string;
  imageUrl: string | null;
};

export type LicenseStatus =
  | { state: "ok"; daysRemaining: number | null; warnExpiring: boolean }
  | { state: "inactive" }
  | { state: "expired"; endedAt: string };

export type TenantBundle = {
  settings: RestaurantSettings;
  license: LicenseStatus;
  products: MenuProduct[];
  categories: MenuCategory[];
};
