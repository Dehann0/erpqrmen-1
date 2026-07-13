import type { CSSProperties } from "react";
import type { LicenseStatus, RestaurantSettings } from "@/types/tenant";

const MS_DAY = 24 * 60 * 60 * 1000;

export function normalizeSlug(slug: string): string {
  return String(slug || "")
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
}

export function evaluateLicense(settings: RestaurantSettings, now = new Date()): LicenseStatus {
  if (settings.is_active === false) return { state: "inactive" };

  const endRaw = settings.license_end_date;
  if (!endRaw) return { state: "ok", daysRemaining: null, warnExpiring: false };

  const end = new Date(endRaw);
  if (Number.isNaN(end.getTime())) {
    return { state: "ok", daysRemaining: null, warnExpiring: false };
  }

  // End of calendar day in local time for inclusive expiry
  const endDay = new Date(end);
  endDay.setHours(23, 59, 59, 999);

  if (now.getTime() > endDay.getTime()) {
    return { state: "expired", endedAt: end.toISOString() };
  }

  const daysRemaining = Math.ceil((endDay.getTime() - now.getTime()) / MS_DAY);
  return {
    state: "ok",
    daysRemaining,
    warnExpiring: daysRemaining <= 15,
  };
}

export function themeVars(settings: RestaurantSettings): CSSProperties {
  const primary = settings.primary_color?.trim() || "#4c7a70";
  const secondary = settings.secondary_color?.trim() || "#4A5D4E";
  return {
    ["--primary" as string]: primary,
    ["--secondary" as string]: secondary,
    ["--bnav-green" as string]: primary,
    ["--brand" as string]: secondary,
  };
}
