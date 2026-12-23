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

/** Page colors worked out from the background. On a dark one, the text turns light. */
export function themeCss(background: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(background)) return "";
  const vars: Record<string, string> = { parchment: background };
  if (background.toLowerCase() !== DEFAULT_BACKGROUND.toLowerCase()) {
    vars.vellum = `color-mix(in srgb, ${background} 88%, #b89b5e)`;
    vars.rule = `color-mix(in srgb, ${background} 62%, #b89b5e)`;
  }
  if (luminance(background) < 0.18) {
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
  return `:root{${Object.entries(vars).map(([k, v]) => `--color-${k}:${v}`).join(";")}}`;
}
