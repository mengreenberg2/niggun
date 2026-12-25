"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { THEME_KEY } from "@/lib/theme";

const SIZE = 48;
const GAP = 16;

/** The floating light/dark switch. */
export function ThemeButton() {
  const [dark, setDark] = useState(false);
  const top = useFloatInFrame();

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.dataset.theme === "dark");
    read();
    const watch = new MutationObserver(read);
    watch.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => watch.disconnect();
  }, []);

  function toggle() {
    const next = dark ? "light" : "dark";
    const device = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      // Choosing what the device already uses means following it again.
      if (next === device) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch { /* Storage can be blocked; the choice then lasts for this visit. */ }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? "Switch to light" : "Switch to dark"}
      className={`theme-button right-4 z-20 flex items-center justify-center rounded-full border border-gold bg-parchment text-ink ${top === null ? "fixed bottom-4" : "absolute top-0"}`}
      style={{ width: SIZE, height: SIZE, transform: top === null ? undefined : `translateY(${top}px)` }}
    >
      <Moon className="when-light size-5" strokeWidth={1.6} aria-hidden="true" />
      <Sun className="when-dark size-5" strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}

/**
 * Inside a self-resizing frame the whole page is "on screen" as far as the frame knows, so a fixed
 * button would sit at the very bottom. A strip of markers tells us which part the visitor can really
 * see. Returns the button's position, or null when ordinary fixed positioning works.
 */
function useFloatInFrame(): number | null {
  const [top, setTop] = useState<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const room = document.getElementById("room");
    if (!room || window.parent === window) return;
    const STEP = 80;
    let strip: HTMLElement | null = null;
    let seen: IntersectionObserver | null = null;

    function build() {
      if (!room || !root.hasAttribute("data-autosize")) return;
      const height = room.offsetHeight;
      if (strip?.dataset.height === String(height)) return;
      seen?.disconnect();
      strip?.remove();
      strip = document.createElement("div");
      strip.dataset.height = String(height);
      strip.setAttribute("aria-hidden", "true");
      strip.style.cssText = `position:absolute;top:0;left:0;width:1px;height:${height}px;overflow:hidden;pointer-events:none`;
      const bottoms = new Map<Element, number>();
      seen = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) bottoms.set(e.target, e.intersectionRect.bottom);
          else bottoms.delete(e.target);
        }
        if (bottoms.size) setTop(Math.max(GAP, Math.min(height, Math.max(...bottoms.values())) - SIZE - GAP));
      }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
      for (let y = 0; y < height; y += STEP) {
        const mark = document.createElement("div");
        mark.style.height = `${Math.min(STEP, height - y)}px`;
        strip.append(mark);
        seen.observe(mark);
      }
      document.body.append(strip);
    }

    // Rebuild once the height settles, not on every frame of an opening row.
    let wait: ReturnType<typeof setTimeout>;
    const later = () => { clearTimeout(wait); wait = setTimeout(build, 150); };
    const size = new ResizeObserver(later);
    size.observe(room);
    const attrs = new MutationObserver(build);
    attrs.observe(root, { attributes: true, attributeFilter: ["data-autosize"] });
    build();
    return () => { clearTimeout(wait); size.disconnect(); attrs.disconnect(); seen?.disconnect(); strip?.remove(); };
  }, []);

  return top;
}
