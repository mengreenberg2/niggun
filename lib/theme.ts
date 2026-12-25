export const DEFAULT_BACKGROUND = "#F7F4EF";

export const BACKGROUNDS = [
  { name: "Parchment", value: DEFAULT_BACKGROUND },
  { name: "White", value: "#FFFFFF" },
  { name: "Warm sand", value: "#EFE6D6" },
  { name: "Soft sage", value: "#E9EDE4" },
  { name: "Pale blue", value: "#E8EDF2" },
  { name: "Blush", value: "#F5EAE5" },
  { name: "Midnight ink", value: "#1E222A" },
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const DARK_BACKGROUND = "#1A1D24";
const isDark = (background: string) => luminance(background) < 0.18;

/** Dark mode makes no sense on a page whose own background is already dark. */
export const offersDark = (background: string, enabled: boolean) => enabled && !isDark(background);

/** The page's own colors, plus a dark set that applies while <html data-theme="dark">. */
export function pageCss(background: string, dark: boolean): string {
  if (!offersDark(background, dark)) return themeCss(background);
  return `${themeCss(background)}${themeCss(DARK_BACKGROUND, ':root[data-theme="dark"]')}:root[data-theme="dark"]{color-scheme:dark}`;
}

export const THEME_KEY = "soul-song-theme";

/**
 * Runs before the page is drawn, so it never flashes the wrong colors. It follows the
 * visitor's device, and keeps following it, until they choose for themselves.
 */
export const THEME_SCRIPT = `(function () {
  var root = document.documentElement, device = window.matchMedia("(prefers-color-scheme: dark)");
  function chosen() { try { return localStorage.getItem("${THEME_KEY}"); } catch (e) { return null; } }
  function apply() { root.setAttribute("data-theme", chosen() || (device.matches ? "dark" : "light")); }
  device.addEventListener("change", apply);
  apply();
})();`;

/** Page colors worked out from the background. On a dark one, the text turns light. */
export function themeCss(background: string, selector = ":root"): string {
  if (!/^#[0-9a-f]{6}$/i.test(background)) return "";
  const vars: Record<string, string> = { parchment: background };
  if (background.toLowerCase() !== DEFAULT_BACKGROUND.toLowerCase()) {
    vars.vellum = `color-mix(in srgb, ${background} 88%, #b89b5e)`;
    vars.rule = `color-mix(in srgb, ${background} 62%, #b89b5e)`;
  }
  if (isDark(background)) {
    Object.assign(vars, {
      ink: "#f7f4ef",
      "ink-soft": `color-mix(in srgb, #f7f4ef 80%, ${background})`,
      "gold-deep": "#d3b87c",
      paper: `color-mix(in srgb, ${background} 90%, white)`,
      alert: "#f2b3a3",
    });
  } else if (luminance(background) < 0.6) {
    // Mid tones need the strongest dark text there is.
    Object.assign(vars, { ink: "#0b0d11", "ink-soft": "#0b0d11", "gold-deep": "#0b0d11", alert: "#4a120a" });
  }
  return `${selector}{${Object.entries(vars).map(([k, v]) => `--color-${k}:${v}`).join(";")}}`;
}
