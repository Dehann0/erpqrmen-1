export type ResolvedBackgroundVideo =
  | { kind: "file"; src: string }
  | { kind: "embed"; src: string };

const LOCAL_VIDEO_DIR = "/assets/videos";
const DEFAULT_VIDEO = `${LOCAL_VIDEO_DIR}/hero.mp4`;

const DIRECT_VIDEO_EXT = /\.(mp4|webm|ogg|ogv|mov|m4v)(?:[?#]|$)/i;

/** Supabase Storage / uzak URL / dosya adından yerel public yoluna çevir */
function toLocalAssetsVideoSrc(raw: string): string {
  const input = String(raw || "").trim();
  if (!input) return DEFAULT_VIDEO;

  let fileName = "";
  try {
    const u = new URL(input);
    fileName = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() || "");
  } catch {
    const cleaned = input.replace(/^\.\//, "").replace(/^\/+/, "");
    fileName = decodeURIComponent(cleaned.split("/").pop() || cleaned);
  }

  fileName = fileName.split(/[?#]/)[0].trim();
  if (!fileName) return DEFAULT_VIDEO;
  if (!DIRECT_VIDEO_EXT.test(fileName)) {
    // DB'de uzantısız isim tutulmuş olabilir
    if (/^[\w.\- ()ğüşıöçĞÜŞİÖÇ]+$/i.test(fileName)) {
      fileName = `${fileName}.mp4`;
    } else {
      return DEFAULT_VIDEO;
    }
  }

  return encodeURI(`${LOCAL_VIDEO_DIR}/${fileName}`);
}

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

/** settings.video_url → arka plan için yerel file veya embed kaynağı */
export function resolveBackgroundVideo(
  videoUrl: string | null | undefined,
): ResolvedBackgroundVideo {
  const raw = String(videoUrl || "").trim();
  if (!raw) return { kind: "file", src: DEFAULT_VIDEO };

  // YouTube / Vimeo embed korunur
  const yt = youtubeIdFromUrl(raw);
  if (yt) return { kind: "embed", src: buildYouTubeEmbed(yt) };

  const vim = vimeoIdFromUrl(raw);
  if (vim) return { kind: "embed", src: buildVimeoEmbed(vim) };

  // Hazır embed player URL'leri (youtube/vimeo dışı)
  try {
    const u = new URL(raw);
    const path = u.pathname.toLowerCase();
    const host = u.hostname.toLowerCase();
    const isFileOnHost =
      DIRECT_VIDEO_EXT.test(u.pathname) ||
      host.includes("supabase.co") ||
      path.includes("/storage/");
    if (!isFileOnHost) {
      if (
        path.includes("/embed") ||
        path.includes("/player") ||
        host.includes("player.")
      ) {
        return { kind: "embed", src: ensureEmbedAutoplayParams(raw) };
      }
    }
  } catch {
    // not an absolute URL
  }

  // Supabase Storage, uzak .mp4, göreli yol veya dosya adı → public/assets/videos
  return { kind: "file", src: toLocalAssetsVideoSrc(raw) };
}
