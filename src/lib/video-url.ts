export type ResolvedBackgroundVideo =
  | { kind: "file"; src: string }
  | { kind: "embed"; src: string };

const DEFAULT_VIDEO = "/assets/videos/hero.mp4";

const DIRECT_VIDEO_EXT = /\.(mp4|webm|ogg|ogv|mov|m4v)(?:[?#]|$)/i;

function youtubeIdFromUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id ? id.replace(/[^a-zA-Z0-9_-]/g, "") : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const v = u.searchParams.get("v");
      if (v) return v.replace(/[^a-zA-Z0-9_-]/g, "");

      const parts = u.pathname.split("/").filter(Boolean);
      const embedIdx = parts.findIndex((p) =>
        ["embed", "shorts", "live", "v"].includes(p.toLowerCase()),
      );
      if (embedIdx >= 0 && parts[embedIdx + 1]) {
        return parts[embedIdx + 1].replace(/[^a-zA-Z0-9_-]/g, "");
      }
    }
  } catch {
    return null;
  }
  return null;
}

function vimeoIdFromUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "vimeo.com" && host !== "player.vimeo.com") return null;

    const parts = u.pathname.split("/").filter(Boolean);
    if (host === "player.vimeo.com" && parts[0] === "video" && parts[1]) {
      return parts[1].replace(/\D/g, "") || null;
    }
    const id = parts.find((p) => /^\d+$/.test(p));
    return id || null;
  } catch {
    return null;
  }
}

function buildYouTubeEmbed(id: string): string {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    muted: "1",
    controls: "0",
    loop: "1",
    playlist: id,
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
    showinfo: "0",
    iv_load_policy: "3",
    disablekb: "1",
    fs: "0",
  });
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

function buildVimeoEmbed(id: string): string {
  const params = new URLSearchParams({
    background: "1",
    autoplay: "1",
    loop: "1",
    muted: "1",
    autopause: "0",
    title: "0",
    byline: "0",
    portrait: "0",
  });
  return `https://player.vimeo.com/video/${id}?${params.toString()}`;
}

function ensureEmbedAutoplayParams(src: string): string {
  try {
    const u = new URL(src);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("youtube")) {
      if (!u.searchParams.has("autoplay")) u.searchParams.set("autoplay", "1");
      if (!u.searchParams.has("mute")) u.searchParams.set("mute", "1");
      if (!u.searchParams.has("muted")) u.searchParams.set("muted", "1");
      if (!u.searchParams.has("controls")) u.searchParams.set("controls", "0");
      if (!u.searchParams.has("loop")) u.searchParams.set("loop", "1");
      if (!u.searchParams.has("playsinline")) u.searchParams.set("playsinline", "1");
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (id && !u.searchParams.get("playlist")) u.searchParams.set("playlist", id);
    } else if (host.includes("vimeo")) {
      if (!u.searchParams.has("autoplay")) u.searchParams.set("autoplay", "1");
      if (!u.searchParams.has("muted")) u.searchParams.set("muted", "1");
      if (!u.searchParams.has("loop")) u.searchParams.set("loop", "1");
      if (!u.searchParams.has("background")) u.searchParams.set("background", "1");
    }
    return u.toString();
  } catch {
    return src;
  }
}

/** settings.video_url → arka plan için file veya embed kaynağı */
export function resolveBackgroundVideo(
  videoUrl: string | null | undefined,
): ResolvedBackgroundVideo {
  const raw = String(videoUrl || "").trim();
  if (!raw) return { kind: "file", src: DEFAULT_VIDEO };

  // Relative / local asset paths → HTML5 video
  if (
    raw.startsWith("/") ||
    raw.startsWith("./") ||
    raw.startsWith("assets/") ||
    raw.startsWith("/assets/")
  ) {
    const src = raw.startsWith("./")
      ? `/${raw.slice(2)}`
      : raw.startsWith("assets/")
        ? `/${raw}`
        : raw;
    return { kind: "file", src };
  }

  const yt = youtubeIdFromUrl(raw);
  if (yt) return { kind: "embed", src: buildYouTubeEmbed(yt) };

  const vim = vimeoIdFromUrl(raw);
  if (vim) return { kind: "embed", src: buildVimeoEmbed(vim) };

  if (DIRECT_VIDEO_EXT.test(raw) || raw.startsWith("blob:") || raw.startsWith("data:video")) {
    return { kind: "file", src: raw };
  }

  // Hazır embed / player URL'leri
  try {
    const u = new URL(raw);
    const path = u.pathname.toLowerCase();
    if (
      path.includes("/embed") ||
      path.includes("/player") ||
      u.hostname.toLowerCase().includes("player.")
    ) {
      return { kind: "embed", src: ensureEmbedAutoplayParams(raw) };
    }
    // Bilinmeyen harici http(s) → iframe dene
    if (u.protocol === "http:" || u.protocol === "https:") {
      return { kind: "embed", src: ensureEmbedAutoplayParams(raw) };
    }
  } catch {
    // fall through
  }

  return { kind: "file", src: raw || DEFAULT_VIDEO };
}
