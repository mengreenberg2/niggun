/**
 * Opens the phone's share menu, or copies the link where there isn't one.
 * Returns a short note to show, or "" when the share menu took care of it.
 */
export async function shareLink(title: string, url: string): Promise<string> {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return "";
    } catch (error) {
      if ((error as DOMException).name === "AbortError") return "";
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "Link copied";
  } catch {
    return url; // Copying is blocked here, so show the address instead.
  }
}

/** How to offer a recording as a download, depending on where it is kept. */
export function downloadLink(audioUrl: string, title: string): { href: string; download?: string; target?: string } {
  if (audioUrl.startsWith("/")) return { href: audioUrl, download: `${title.replace(/[\\/:*?"<>|]+/g, " ").trim()}.mp3` };
  const url = new URL(audioUrl);
  if (url.hostname.endsWith(".blob.vercel-storage.com")) {
    url.searchParams.set("download", "1"); // Vercel Blob then sends it as a file to save.
    return { href: url.href };
  }
  return { href: audioUrl, target: "_blank" }; // Other sites decide for themselves; most open a player with a save option.
}
