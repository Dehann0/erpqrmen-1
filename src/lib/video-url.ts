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
  // YouTube arayüzünü mümkün olduğunca gizle; loop için playlist zorunlu
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    controls: "0",
    disablekb: "1",
    fs: "0",
    loop: "1",
    playlist: id,
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
    showinfo: "0",
    iv_load_policy: "3",
    cc_load_policy: "0",
    color: "white",
    autohide: "1",
    enablejsapi: "0",
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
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
    controls: "0",
  });
  return `https://player.vimeo.com/video/${id}?${params.toString()}`;
}

function applyYouTubeChromeHideParams(u: URL, videoId?: string | null) {
  const set = (k: string, v: string) => u.searchParams.set(k, v);
  set("autoplay", "1");
  set("mute", "1");
  set("controls", "0");
  set("disablekb", "1");
  set("fs", "0");
  set("loop", "1");
  set("playsinline", "1");
  set("rel", "0");
  set("modestbranding", "1");
  set("showinfo", "0");
  set("iv_load_policy", "3");
  set("cc_load_policy", "0");
  set("color", "white");
  set("autohide", "1");
  set("enablejsapi", "0");
  const id =
    videoId ||
    u.searchParams.get("playlist") ||
    u.pathname.split("/").filter(Boolean).pop() ||
    "";
  if (id) set("playlist", id);
}

function ensureEmbedAutoplayParams(src: string): string {
  try {
    const u = new URL(src);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("youtube")) {
      applyYouTubeChromeHideParams(u);
      // nocookie tercih et
      if (host.includes("youtube.com") && !host.includes("nocookie")) {
        u.hostname = "www.youtube-nocookie.com";
      }
    } else if (host.includes("vimeo")) {
      u.searchParams.set("autoplay", "1");
      u.searchParams.set("muted", "1");
      u.searchParams.set("loop", "1");
      u.searchParams.set("background", "1");
      u.searchParams.set("controls", "0");
      u.searchParams.set("title", "0");
      u.searchParams.set("byline", "0");
      u.searchParams.set("portrait", "0");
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
