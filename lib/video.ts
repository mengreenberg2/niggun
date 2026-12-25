import { toEmbedUrl } from "./youtube";

/** A video is kept as either a YouTube address or a Chabad.org reference such as "aid=3901923". */
export type VideoRef = { youtubeUrl: string; chabadVideo: string };

export const NO_VIDEO: VideoRef = { youtubeUrl: "", chabadVideo: "" };

/**
 * Understands a YouTube link, a Chabad.org video page, or the embed code from either site.
 * Embed code is only read for its video number; none of the code itself is kept or run.
 */
export function readVideo(input: string): VideoRef | null {
  const text = input.trim().replace(/&amp;/g, "&");
  if (!text) return NO_VIDEO;
  const address = text.includes("<") ? (/\ssrc\s*=\s*["']?([^"'\s>]+)/i.exec(text)?.[1] ?? "") : text;

  let url: URL;
  try {
    url = new URL(address.replace(/^(?:https?:)?\/\//i, "https://").replace(/^(?!https:)/i, "https://"));
  } catch {
    return null;
  }
  if (/(^|\.)chabad\.org$/i.test(url.hostname)) {
    for (const key of ["aid", "iid"]) {
      const id = url.searchParams.get(key);
      if (id && /^[1-9]\d{0,11}$/.test(id)) return { youtubeUrl: "", chabadVideo: `${key}=${id}` };
    }
    const page = /^\/([1-9]\d{3,11})\/?$/.exec(url.pathname) ?? /\/aid\/([1-9]\d{0,11})(?:\/|$)/i.exec(url.pathname);
    return page ? { youtubeUrl: "", chabadVideo: `aid=${page[1]}` } : null;
  }
  const youtubeUrl = toEmbedUrl(url.href);
  return youtubeUrl ? { youtubeUrl, chabadVideo: "" } : null;
}

export const chabadEmbedUrl = (video: string) =>
  `https://embed.chabad.org/multimedia/mediaplayer/embedded/embed.asp?${video}&autostart=False&width=100%25&initialHeight=auto&HideVideoInfo=True`;

/** How a saved video is shown back in the admin box. */
export function showVideo({ youtubeUrl, chabadVideo }: VideoRef): string {
  if (chabadVideo.startsWith("aid=")) return `https://www.chabad.org/${chabadVideo.slice(4)}`;
  return chabadVideo ? chabadEmbedUrl(chabadVideo) : youtubeUrl;
}
