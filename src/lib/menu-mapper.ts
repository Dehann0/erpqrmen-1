import type { MenuCategory, MenuProduct } from "@/types/tenant";

function isBlank(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  const s = String(v).trim();
  return !s || s.toLowerCase() === "null" || s.toLowerCase() === "undefined";
}

function isTruthyFlag(v: unknown): boolean {
  if (v === true || v === 1) return true;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "true" || s === "1" || s === "t" || s === "yes";
  }
  return false;
}

export function formatPrice(v: unknown): string {
  if (v === null || v === undefined || v === "") return "";
  const s = String(v).trim();
  if (/[₺]/.test(s)) return s;
  if (/tl/i.test(s)) return s.replace(/\s*tl/i, "₺");
  const n = parseFloat(s.replace(",", ".").replace(/[^\d.-]/g, ""));
  if (Number.isNaN(n)) return s;
  return (Number.isInteger(n) ? n : n.toFixed(2)) + "₺";
}

function extractNumeric(value: unknown): string {
  const m = String(value || "").match(/(\d+(?:[.,]\d+)?)/);
  return m ? m[1].replace(",", ".") : "";
}

export function formatCaloriesDisplay(value: unknown): string {
  if (isBlank(value)) return "";
  const s = String(value).trim();
  if (/kcal/i.test(s)) return s.replace(/\s+/g, " ");
  const n = extractNumeric(s);
  return n ? `${n} kcal` : "";
}

export function formatPrepTimeDisplay(value: unknown): string {
  if (isBlank(value)) return "";
  const s = String(value).trim();
  if (/dk/i.test(s)) return s.replace(/\s+/g, " ").toLowerCase();
  const n = extractNumeric(s);
  return n ? `${n} dk` : "";
}

export function validImageUrl(url: unknown): string | null {
  if (isBlank(url)) return null;
  const src = String(url).trim();

  // Supabase görsellerini yerel Vercel köprüsüne yönlendirir
  const supabasePrefix = "https://qpinyoszwdtcaxxbdnmm.supabase.co/storage/v1/object/public/";
  if (src.startsWith(supabasePrefix)) {
    return src.replace(supabasePrefix, "/resim-proxy/");
  }

  // Eğer yukarıdaki uymuyorsa eski orijinal mantık aynen çalışır (Sıfır Risk Fallback)
  if (/^https?:\/\//i.test(src)) return src;
  if (/^(?:\.\/)?assets\//i.test(src) || src.startsWith("/assets/")) {
    return src.replace(/^\.\//, "").startsWith("/")
      ? src.replace(/^\.\//, "")
      : `/${src.replace(/^\.\//, "")}`;
  }
  return null;
}

function normalizeTags(row: Record<string, unknown>): string[] {
  const tags: string[] = [];
  if (isTruthyFlag(row.is_chef_choice)) tags.push("Şef Önerisi");

  const candidates = [row.tag, row.tags, row.etiket, row.ETIKET];
  for (const raw of candidates) {
    let list: string[] = [];
    if (Array.isArray(raw)) list = raw.map((t) => String(t).trim()).filter(Boolean);
    else if (typeof raw === "string" && raw.trim() && raw.trim().toLowerCase() !== "null") {
      list = raw.split(/[,|;]/).map((t) => t.trim()).filter(Boolean);
    }
    for (const t of list) {
      const key = t.toLocaleUpperCase("tr-TR");
      const isChefLike =
        key.includes("ŞEF") ||
        key.includes("SEF") ||
        key.includes("TERCİH") ||
        key.includes("TERCIH") ||
        key.includes("ÖNERİ") ||
        key.includes("ONERI");
      if (isChefLike && tags.some((x) => /şef|sef/i.test(x))) continue;
      if (!tags.some((x) => x.toLocaleUpperCase("tr-TR") === key)) tags.push(t);
    }
    if (list.length) break;
  }
  return tags;
}

export function mapProduct(
  row: Record<string, unknown>,
  catMap: Record<string, string>,
): MenuProduct | null {
  const name = isBlank(row.name) ? "" : String(row.name).trim();
  if (!name) return null;

  const tags = normalizeTags(row);
  let category = !isBlank(row.category) ? String(row.category).trim() : "";
  if (!category && row.category_id != null && catMap[String(row.category_id)]) {
    category = catMap[String(row.category_id)];
  }
  if (!category) category = "Diğer";

  return {
    id: (row.id as number | string) ?? name,
    name,
    price: formatPrice(row.price),
    desc: isBlank(row.description) ? "" : String(row.description).trim(),
    tags,
    tag: tags[0] || "",
    calories: formatCaloriesDisplay(row.calories ?? row.kalori),
    prepTime: formatPrepTimeDisplay(
      row.prep_time ?? row.hazirlanma_suresi ?? row["hazırlanma_süresi"],
    ),
    category,
    imageUrl: validImageUrl(row.image_url ?? row.resim),
    isChefChoice: isTruthyFlag(row.is_chef_choice),
    raw: row,
  };
}

export function mapCategory(row: Record<string, unknown>): MenuCategory | null {
  const name = isBlank(row.name) ? "" : String(row.name).trim();
  if (!name) return null;
  return {
    id: (row.id as number | string) ?? name,
    name,
    imageUrl: validImageUrl(row.image_url),
  };
}

/**
 * Ana sekme (YİYECEKLER / İÇECEKLER) yalnızca ürünün Supabase `category`
 * alanından çıkarılır. Ürün adına keyword matching YAPILMAZ.
 * Alt sekmeler zaten `category` string'inin birebir değeriyle gruplanır.
 */
const DRINK_CATEGORY_TOKENS = [
  "İÇECEK",
  "İÇECEKLER",
  "ICECEK",
  "ICECEKLER",
  "SIKMA",
  "SIKMALAR",
  "MILKSHAKE",
  "MILKSHAKELER",
  "KAHVE",
  "KAHVELER",
  "ÇAY",
  "CAY",
  "ÇAYLAR",
  "CAYLAR",
  "SICAK İÇECEK",
  "SICAK ICECEK",
  "SICAK İÇECEKLER",
  "SICAK ICECEKLER",
  "SOĞUK İÇECEK",
  "SOGUK ICECEK",
  "SOĞUK İÇECEKLER",
  "SOGUK ICECEKLER",
  "SMOOTHIE",
  "SMOOTHİE",
  "SMOOTHIES",
  "SMOOTHİELER",
  "LIMONATA",
  "LİMONATA",
  "AYRAN",
  "KOKTEYL",
  "KOKTEYLLER",
  "COCKTAIL",
  "MEŞRUBAT",
  "MESRUBAT",
  "GAZOZ",
  "ESPRESSO",
  "LATTE",
  "MOCHA",
  "AMERICANO",
  "FRAPPE",
  "NARGİLE",
  "NARGILE",
] as const;

const FOOD_CATEGORY_TOKENS = [
  "YİYECEK",
  "YİYECEKLER",
  "YIYECEK",
  "YIYECEKLER",
  "YEMEK",
  "YEMEKLER",
  "DÜRÜM",
  "DURUM",
  "DÜRÜMLER",
  "DURUMLER",
  "TATLI",
  "TATLILAR",
  "PASTA",
  "PASTALAR",
  "WAFFLE",
  "KÜNEFE",
  "KUNEFE",
  "PIZZA",
  "BURGER",
  "SALATA",
  "SALATALAR",
  "KAHVALTI",
  "BRUNCH",
  "TOST",
  "SANDVİÇ",
  "SANDVIC",
  "BAŞLANGIÇ",
  "BASLANGIC",
  "ANA YEMEK",
  "ANA YEMEKLER",
  "BÖREK",
  "BOREK",
  "PIDE",
  "LAHMACUN",
  "IZGARA",
  "IZGARALAR",
  "MAKARNA",
  "ÇORBA",
  "CORBA",
] as const;

function normalizeCategoryKey(category: string): string {
  return String(category || "")
    .trim()
    .toLocaleUpperCase("tr-TR")
    .replace(/\s+/g, " ");
}

function categoryMatchesToken(categoryKey: string, token: string): boolean {
  const t = token.toLocaleUpperCase("tr-TR");
  if (!t) return false;
  if (categoryKey === t) return true;
  // "SICAK İÇECEKLER" gibi tam ifadeler ve tekil kökler (KAHVE ⊂ KAHVELER)
  return categoryKey.includes(t);
}

export function inferMainCategory(
  category: string,
  _productName?: string,
): "YİYECEKLER" | "İÇECEKLER" {
  const key = normalizeCategoryKey(category);
  if (!key) return "YİYECEKLER";

  // Açık ana etiketler önce
  if (
    key === "YİYECEKLER" ||
    key === "YIYECEKLER" ||
    key === "YİYECEK" ||
    key === "YIYECEK"
  ) {
    return "YİYECEKLER";
  }
  if (
    key === "İÇECEKLER" ||
    key === "ICECEKLER" ||
    key === "İÇECEK" ||
    key === "ICECEK"
  ) {
    return "İÇECEKLER";
  }

  // İçecek türevi kategori adları (ürün adına bakılmaz)
  for (const token of DRINK_CATEGORY_TOKENS) {
    if (categoryMatchesToken(key, token)) return "İÇECEKLER";
  }

  for (const token of FOOD_CATEGORY_TOKENS) {
    if (categoryMatchesToken(key, token)) return "YİYECEKLER";
  }

  // Bilinmeyen ama geçerli kategoriler kaybolmasın; varsayılan yiyecek sekmesi
  return "YİYECEKLER";
}

export function formatBadgeLabel(label: string): string {
  const key = String(label || "").trim().toLocaleUpperCase("tr-TR");
  if (key === "İNDİRİMLİ" || key === "INDIRIMLI") return "Popüler";
  if (
    key.includes("ŞEF") ||
    key.includes("SEF") ||
    key.includes("TERCİH") ||
    key.includes("TERCIH") ||
    key.includes("ÖNERİ") ||
    key.includes("ONERI")
  ) {
    return "Şef Önerisi";
  }
  if (key === "YENİ" || key === "YENI") return "Yeni";
  if (key === "POPÜLER" || key === "POPULER") return "Popüler";
  return String(label || "").trim();
}

export function getBadgeClass(label: string): string {
  const key = String(label || "").trim().toLocaleUpperCase("tr-TR");
  if (key === "YENİ" || key === "YENI") return "badge-yeni";
  if (key === "İNDİRİMLİ" || key === "INDIRIMLI" || key === "POPÜLER" || key === "POPULER") {
    return "badge-populer";
  }
  if (
    key.includes("ŞEF") ||
    key.includes("SEF") ||
    key.includes("TERCİH") ||
    key.includes("TERCIH") ||
    key.includes("ÖNERİ") ||
    key.includes("ONERI")
  ) {
    return "badge-sef";
  }
  return "badge-default";
}
