import type { BottomLink, SiteContent } from "./schema";

/** The section at the foot of the page, as it first appears. Everything here can be changed in /admin. */
export const CLOSING: SiteContent["closing"] = {
  title: "Continue Your Musical Journey",
  text: "Every melody carries a story. Every niggun opens a window into the soul. Discover more Chassidic melodies, their fascinating histories and timeless messages.",
};

export const CLOSING_LINKS: BottomLink[] = [
  { id: "explore-melodies", label: "Explore the Melodies", kind: "link", url: "https://www.chabad.org/1168661", newTab: true },
  { id: "listen-nigunim", label: "Listen to Chabad Nigunim", kind: "link", url: "https://www.chabad.org/3560524", newTab: true },
  { id: "power-of-music", label: "Discover the Spiritual Power of Music", kind: "link", url: "https://www.chabad.org/67814", newTab: true },
];

/** Content saved before this section existed gets it once, after any links already there. */
export function addClosing(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || "closing" in raw) return raw;
  const links: BottomLink[] = "links" in raw && Array.isArray(raw.links) ? raw.links : [];
  const page = (url: string) => url.split("?")[0];
  const fresh = CLOSING_LINKS.filter((l) => !links.some((old) => page(old.url ?? "") === l.url));
  return { ...raw, closing: CLOSING, links: [...links, ...fresh].slice(0, 12) };
}
