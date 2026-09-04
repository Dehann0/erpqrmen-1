"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Clock,
  Coffee,
  Flame,
  Info,
  Instagram,
  MapPinned,
  MessageCircle,
  Search,
  Star,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { themeVars } from "@/lib/license";
import {
  formatBadgeLabel,
  getBadgeClass,
  inferMainCategory,
  validImageUrl,
} from "@/lib/menu-mapper";
import { resolveBackgroundVideo } from "@/lib/video-url";
import type { MenuProduct, TenantBundle } from "@/types/tenant";

type View = "home" | "menu";
type MainCat = "YİYECEKLER" | "İÇECEKLER";

type Props = {
  bundle: TenantBundle;
};

function isValidActionUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  const v = value.trim();
  if (!v) return false;
  return /^https?:\/\//i.test(v) || v.startsWith("mailto:") || v.startsWith("tel:");
}

function isNonEmptySetting(value: string | null | undefined): value is string {
  return !!value && value.trim().length > 0;
}

function toWhatsAppMeHref(phone: string): string {
  const digits = phone.trim().replace(/\D/g, "");
  return `https://wa.me/${digits || phone.trim()}`;
}

function ProductImage({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ececea] text-[#4A5D4E]/70 ${className || ""}`}
      >
        <span className="text-lg font-semibold tracking-widest">G.</span>
        <span className="mt-1 text-[10px] font-medium text-neutral-400">
          Görsel Hazırlanıyor
        </span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt={alt}
      className={`object-cover ${className || ""}`}
      loading="lazy"
      decoding="async"
    />
  );
}

export function MenuApp({ bundle }: Props) {
  const { settings, products, license } = bundle;
  const [view, setView] = useState<View>("home");
  const [mainCat, setMainCat] = useState<MainCat | null>(null);
  const [subCat, setSubCat] = useState<string>("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MenuProduct | null>(null);

  const brandName = settings.name?.trim() || "Menü";
  const location = settings.location_label?.trim() || "";
  const logo = validImageUrl(settings.logo_url) || "/assets/images/logo.png";
  const wifi = settings.wifi_password || "";
  const bgVideo = useMemo(
    () => resolveBackgroundVideo(settings.video_url),
    [settings.video_url],
  );

  const actionLinks = useMemo(() => {
    const items: Array<{
      key: string;
      label: string;
      href: string;
      Icon: typeof Instagram;
    }> = [];
    if (isValidActionUrl(settings.instagram_url)) {
      items.push({
        key: "instagram",
        label: "Instagram",
        href: settings.instagram_url.trim(),
        Icon: Instagram,
      });
    }
    if (isValidActionUrl(settings.yoltarifi_url)) {
      items.push({
        key: "yoltarifi",
        label: "Yol Tarifi",
        href: settings.yoltarifi_url.trim(),
        Icon: MapPinned,
      });
    }
    if (isValidActionUrl(settings.degerlendirme_url)) {
      items.push({
        key: "degerlendirme",
        label: "Değerlendir",
        href: settings.degerlendirme_url.trim(),
        Icon: Star,
      });
    }
    if (isNonEmptySetting(settings.whatsapp_complaint_phone)) {
      items.push({
        key: "whatsapp_complaint",
        label: "WhatsApp Şikayet Hattı",
        href: toWhatsAppMeHref(settings.whatsapp_complaint_phone),
        Icon: MessageCircle,
      });
    }
    return items;
  }, [
    settings.instagram_url,
    settings.yoltarifi_url,
    settings.degerlendirme_url,
    settings.whatsapp_complaint_phone,
  ]);

  const enriched = useMemo(
    () =>
      products.map((p) => ({
        ...p,
        mainCategory: inferMainCategory(p.category),
      })),
    [products],
  );

  const subsForMain = useMemo(() => {
    if (!mainCat) return [] as string[];
    const set = new Set<string>();
    for (const p of enriched) {
      if (p.mainCategory === mainCat) set.add(p.category);
    }
    return Array.from(set);
  }, [enriched, mainCat]);

  const visibleProducts = useMemo(() => {
    if (!mainCat) return [] as typeof enriched;
    return enriched.filter(
      (p) => p.mainCategory === mainCat && (!subCat || p.category === subCat),
    );
  }, [enriched, mainCat, subCat]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    if (!q) return enriched.slice(0, 8);
    return enriched.filter(
      (p) =>
        p.name.toLocaleLowerCase("tr-TR").includes(q) ||
        p.desc.toLocaleLowerCase("tr-TR").includes(q),
    );
  }, [enriched, query]);

  function openMain(cat: MainCat) {
    setMainCat(cat);
    const first = (() => {
      const set = new Set<string>();
      for (const p of enriched) if (p.mainCategory === cat) set.add(p.category);
      return Array.from(set)[0] || "";
    })();
    setSubCat(first);
    setView("menu");
    setSearchOpen(false);
    setInfoOpen(false);
  }

  function goHome() {
    setView("home");
    setMainCat(null);
    setSubCat("");
    setSelected(null);
    setSearchOpen(false);
    setInfoOpen(false);
  }

  async function copyWifi() {
    if (!wifi) return;
    try {
      await navigator.clipboard.writeText(wifi);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="app-shell" style={themeVars(settings)}>
      {license.state === "ok" && license.warnExpiring ? (
        <div className="absolute left-0 right-0 top-0 z-[200] bg-amber-500 px-3 py-2 text-center text-xs font-semibold text-amber-950">
          Lisansınızın bitmesine {license.daysRemaining} gün kaldı
        </div>
      ) : null}

      {/* Video */}
      <div
        className={`menu-bg-video z-0 transition-opacity duration-500 ${
          view === "menu" ? "opacity-0" : "opacity-100"
        }`}
        aria-hidden
      >
        {bgVideo.kind === "file" ? (
          <video
            className="menu-bg-video__file"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            src={bgVideo.src}
          />
        ) : (
          <div className="menu-bg-video__embed-wrap">
            <iframe
              title="Menü arka plan videosu"
              src={bgVideo.src}
              className="menu-bg-video__embed"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen={false}
              loading="eager"
              tabIndex={-1}
            />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 z-[1] bg-black/45" />
      </div>

      {/* Landing */}
      <main
        className={`absolute inset-0 z-[1] flex flex-col px-4 pb-[calc(var(--nh)+8px)] pt-10 transition-opacity ${
          view === "home" ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="mx-auto flex h-[7.5rem] w-[7.5rem] items-center justify-center overflow-hidden rounded-full border-4 border-white/20 bg-white/95 shadow-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt={brandName} className="h-[6.5rem] w-[6.5rem] object-contain" />
        </div>

        <div className="mt-auto mb-4 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-4">
            {(
              [
                { key: "YİYECEKLER" as const, Icon: UtensilsCrossed },
                { key: "İÇECEKLER" as const, Icon: Coffee },
              ] as const
            ).map(({ key, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => openMain(key)}
                className="flex aspect-[1.05] flex-col items-center justify-center rounded-2xl border border-white/10 bg-neutral-900/40 px-4 py-6 backdrop-blur-md transition active:scale-[0.97]"
              >
                <Icon className="mb-4 h-10 w-10 text-white" strokeWidth={1.5} />
                <span className="text-center text-sm font-bold tracking-[0.12em] text-white">
                  {key}
                </span>
              </button>
            ))}
          </div>

          {actionLinks.length > 0 ? (
            <div className="flex flex-wrap justify-center gap-3">
              {actionLinks.map(({ key, label, href, Icon }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-[7.5rem] flex-1 basis-[30%] flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-neutral-900/40 px-3 py-3.5 backdrop-blur-md transition active:scale-[0.97] sm:flex-none sm:min-w-[8.5rem]"
                >
                  <Icon className="h-5 w-5 text-white" strokeWidth={1.6} />
                  <span className="text-center text-[11px] font-bold tracking-[0.08em] text-white">
                    {label}
                  </span>
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </main>

      {/* Menu page */}
      <section
        className={`absolute inset-0 z-[110] overflow-y-auto bg-[var(--menu-bg)] text-[#2d3748] transition-transform duration-[420ms] ${
          view === "menu" ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ paddingBottom: "calc(var(--nh) + env(safe-area-inset-bottom))" }}
      >
        <header className="sticky top-0 z-5 flex items-center justify-between gap-3 bg-[var(--primary)] px-4 py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative flex h-[3.75rem] w-[3.75rem] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="" className="h-12 w-12 object-contain" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[1.15rem] font-semibold uppercase leading-none tracking-[0.32em] text-white">
                {brandName}
              </p>
              {location ? (
                <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.45em] text-white/75">
                  {location}
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={goHome}
            className="flex h-10 w-10 items-center justify-center text-2xl leading-none text-white"
            aria-label="Ana menüye dön"
          >
            ‹
          </button>
        </header>

        <div className="sticky top-[88px] z-4 border-b border-gray-100 bg-[#F9F9F9]/95 backdrop-blur-md">
          <div className="hide-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
            {subsForMain.map((tab) => {
              const active = tab === subCat;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSubCat(tab)}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[var(--secondary)] text-white shadow-sm"
                      : "bg-[#EDEDED] text-gray-700"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {visibleProducts[0] ? (
          <div className="relative mx-4 mt-3 h-[200px] overflow-hidden rounded-2xl bg-neutral-800">
            <ProductImage
              src={visibleProducts[0].imageUrl}
              alt={subCat || mainCat || ""}
              className="absolute inset-0 h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
              <h2 className="text-[22px] font-bold tracking-wide">{subCat || mainCat}</h2>
              <p className="mt-1 text-xs text-white/85">Lezzetli seçeneklerimizi keşfedin.</p>
              <p className="mt-1 text-[11px] text-white/65">{visibleProducts.length} ürün</p>
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 px-4 py-4">
          {visibleProducts.map((p) => {
            const badge = p.tag;
            return (
              <button
                key={String(p.id)}
                type="button"
                onClick={() => setSelected(p)}
                className="flex w-full gap-3.5 rounded-2xl border border-gray-100/50 bg-white p-3.5 text-left shadow-sm"
              >
                <ProductImage
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-24 w-24 shrink-0 rounded-xl sm:h-28 sm:w-28"
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {badge ? (
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${getBadgeClass(badge)}`}
                        >
                          {formatBadgeLabel(badge)}
                        </span>
                      ) : (
                        <span />
                      )}
                    </div>
                    <span className="shrink-0 text-base font-bold text-[var(--secondary)]">
                      {p.price}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold leading-snug text-[#2D3748]">
                    {p.name}
                  </h3>
                  {p.desc ? (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">
                      {p.desc}
                    </p>
                  ) : null}
                  {p.calories || p.prepTime ? (
                    <div className="mt-auto flex flex-wrap gap-2 pt-2.5">
                      {p.calories ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600">
                          <Flame className="h-3 w-3 text-amber-500" strokeWidth={2} />
                          {p.calories}
                        </span>
                      ) : null}
                      {p.prepTime ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600">
                          <Clock className="h-3 w-3 text-[var(--secondary)]" strokeWidth={2} />
                          {p.prepTime}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
          {!visibleProducts.length ? (
            <p className="py-10 text-center text-sm text-neutral-500">
              Bu kategoride ürün yok
            </p>
          ) : null}
        </div>
      </section>

      {/* Bottom nav */}
      <nav className="pointer-events-none absolute bottom-0 left-0 right-0 z-[120]">
        <div className="relative">
          <svg
            viewBox="0 0 390 88"
            className="absolute bottom-full left-0 right-0 mb-[-1px] h-14 w-full drop-shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              d="M0 32 Q97.5 8 195 32 Q292.5 56 390 32 L390 88 L0 88 Z"
              fill="white"
              fillOpacity="0.95"
            />
          </svg>
          <div className="pointer-events-auto relative flex items-end justify-between bg-white/95 px-7 pb-[calc(14px+env(safe-area-inset-bottom))] pt-2 backdrop-blur-md">
            <div className="flex items-center gap-3 pb-1">
              <button
                type="button"
                onClick={() => {
                  setInfoOpen(true);
                  setSearchOpen(false);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600"
                aria-label="Bilgi"
              >
                <Info className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  setInfoOpen(false);
                  setQuery("");
                }}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600"
                aria-label="Ara"
              >
                <Search className="h-5 w-5" />
              </button>
            </div>

            <div className="absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
              <button
                type="button"
                onClick={goHome}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-xl"
                aria-label="Menü"
              >
                <BookOpen className="h-7 w-7" />
              </button>
              <span className="mt-1 text-[10px] font-semibold tracking-[0.15em] text-neutral-800">
                MENU
              </span>
              <a
                href="tel:05446988842"
                className="eniac-premium mt-1.5 inline-flex items-center justify-center rounded-full border border-[#d4af37]/35 bg-neutral-900/80 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#f3e6b8] backdrop-blur-md transition hover:border-[#d4af37]/55 hover:text-[#fff1c4]"
                aria-label="Eniac Bilişim ara"
              >
                Eniac Bilişim
              </a>
            </div>

            <div className="w-[92px]" aria-hidden />
          </div>
        </div>
      </nav>

      {/* Search */}
      {searchOpen ? (
        <div className="absolute inset-0 z-[140] flex flex-col bg-neutral-100/95 backdrop-blur-md">
          <div className="flex items-center gap-3 border-b border-neutral-200 px-4 py-4">
            <div className="relative flex flex-1 items-center rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <Search className="h-5 w-5 shrink-0 text-neutral-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent pl-3 text-base text-neutral-900 outline-none"
                placeholder="Ürün ara"
                aria-label="Ürün ara"
              />
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="shrink-0 text-sm font-semibold text-[var(--primary)]"
            >
              Kapat
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-8 pt-6">
            <h2 className="mb-4 text-center text-xs font-semibold tracking-[0.2em] text-neutral-400">
              {query.trim() ? "SONUÇLAR" : "ÖNERİLEN ÜRÜNLER"}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {searchResults.map((p) => (
                <button
                  key={String(p.id)}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setSearchOpen(false);
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-neutral-100 bg-white p-2 text-left shadow-sm"
                >
                  <ProductImage
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-14 w-14 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-neutral-900">{p.name}</h3>
                    <p className="mt-0.5 text-xs font-medium text-[var(--primary)]">{p.price}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Info sheet */}
      {infoOpen ? (
        <>
          <button
            type="button"
            className="absolute inset-0 z-[125] bg-black/45 backdrop-blur-sm"
            aria-label="Kapat"
            onClick={() => setInfoOpen(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 z-[130] flex max-h-[68dvh] flex-col overflow-hidden rounded-t-[32px] bg-white shadow-[0_-12px_40px_rgba(0,0,0,0.18)]">
            <div className="mx-auto mt-4 h-1.5 w-14 rounded-full bg-neutral-300" />
            <div className="flex items-center justify-between px-6 py-3">
              <h2 className="text-2xl font-bold text-neutral-900">Bilgi</h2>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)] text-white"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 pb-4">
              {settings.address ? (
                <div className="mb-4">
                  <p className="font-bold text-neutral-900">Adres</p>
                  <p className="mt-1 text-sm text-neutral-500">{settings.address}</p>
                  {settings.phone ? (
                    <a
                      href={`tel:${settings.phone.replace(/\s/g, "")}`}
                      className="mt-2 inline-block text-lg font-bold text-neutral-900"
                    >
                      {settings.phone}
                    </a>
                  ) : null}
                </div>
              ) : null}
              {wifi ? (
                <button
                  type="button"
                  onClick={copyWifi}
                  className="mb-3 flex w-full items-center justify-between rounded-2xl border border-neutral-100 bg-white p-4 text-left shadow-sm"
                >
                  <div>
                    <p className="text-sm font-bold text-neutral-900">Wi-Fi Şifresini Al</p>
                    <p className="text-xs text-neutral-400">Ücretsiz misafir interneti</p>
                  </div>
                  <span className="text-[var(--primary)]">⎘</span>
                </button>
              ) : null}
            </div>
            <div className="border-t border-neutral-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="w-full rounded-2xl bg-[var(--primary)] py-3.5 text-sm font-semibold text-white"
              >
                Kapat
              </button>
            </div>
          </div>
        </>
      ) : null}

      {/* Product detail */}
      {selected ? (
        <div
          className="absolute inset-0 z-[350] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
          role="presentation"
        >
          <div
            className="relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] border border-white/50 bg-[#fbf9f5]/92 shadow-2xl backdrop-blur-xl sm:rounded-[32px]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
          >
            <div className="relative h-[28vh] min-h-[160px] max-h-[220px] shrink-0 bg-neutral-100 sm:h-[42vh] sm:min-h-[240px] sm:max-h-[420px]">
              <ProductImage
                src={selected.imageUrl}
                alt={selected.name}
                className="h-full w-full"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/80 text-neutral-700 shadow-lg backdrop-blur-md"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 pb-28 text-neutral-800 sm:pb-6">
              {selected.tag ? (
                <span
                  className={`mb-3 inline-block rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide ${getBadgeClass(selected.tag)}`}
                >
                  {formatBadgeLabel(selected.tag)}
                </span>
              ) : null}
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-2xl font-bold leading-tight text-neutral-800">
                  {selected.name}
                </h2>
                <span className="shrink-0 text-2xl font-bold text-neutral-800">
                  {selected.price}
                </span>
              </div>
              {selected.desc ? (
                <p className="mt-4 text-base leading-relaxed text-neutral-700">{selected.desc}</p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {selected.calories ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-200/60 px-3 py-1.5 text-xs font-medium text-neutral-700">
                    <Flame className="h-3.5 w-3.5 text-amber-600" />
                    {selected.calories}
                  </span>
                ) : null}
                {selected.prepTime ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-200/60 px-3 py-1.5 text-xs font-medium text-neutral-700">
                    <Clock className="h-3.5 w-3.5 text-[var(--secondary)]" />
                    {selected.prepTime}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
