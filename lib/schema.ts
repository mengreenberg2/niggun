import { z } from "zod";
import { blockSchema, plainText } from "./richtext";
import { DEFAULT_BACKGROUND } from "./theme";
import { toEmbedUrl } from "./youtube";

/** Suggested accent colors, in the order new niggunim receive them. */
export const SWATCHES = [
  { name: "Warm gold", value: "#B89B5E" },
  { name: "Dusty sage", value: "#83957A" },
  { name: "Slate blue", value: "#6B7F9B" },
  { name: "Soft terracotta", value: "#BC7A60" },
  { name: "Muted lavender", value: "#9286AB" },
  { name: "Antique amber", value: "#B07D2B" },
  { name: "Deep teal", value: "#3E7376" },
] as const;

const text = (max: number) => z.string().trim().max(max);

const isWeb = (v: string) => /^https?:\/\/\S+$/i.test(v) || /^\/(?!\/)\S*$/.test(v);
const mediaUrl = text(2000).refine((v) => v === "" || isWeb(v), "must be a full web address starting with https://");
const linkUrl = text(2000).refine(
  (v) => v === "" || isWeb(v) || /^(mailto:|tel:|#)\S+$/i.test(v),
  "must be a full web address starting with https://",
);

export const niggunSchema = z.object({
  id: z.string().min(1).max(80),
  title: text(160).min(1, "needs a title"),
  hook: text(400).default(""),
  // "rich" is the formatted story; "story" keeps the same words as plain text.
  story: text(40000).default(""),
  rich: z.array(blockSchema).max(400).default([]),
  tags: z.array(z.object({ label: text(60), value: text(200) })).max(12).default([]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a color like #B89B5E"),
  audioUrl: mediaUrl.default(""),
  allowDownload: z.boolean().default(true),
  imageUrl: mediaUrl.default(""),
  imageAlt: text(300).default(""),
  chabadVideo: z.string().regex(/^((aid|iid)=[1-9]\d{0,11})?$/, "isn't a Chabad.org video").default(""),
  youtubeUrl: text(500)
    .default("")
    .transform((v, ctx) => {
      if (!v) return "";
      const embed = toEmbedUrl(v);
      if (!embed) ctx.addIssue({ code: "custom", message: "doesn't point to a YouTube or Chabad.org video" });
      return embed ?? "";
    }),
}).transform((n) => (n.rich.length ? { ...n, story: plainText(n.rich) } : n));

export const linkSchema = z.object({
  id: z.string().min(1).max(80),
  label: text(120).min(1, "needs a label"),
  kind: z.enum(["link", "share"]).default("link"),
  url: linkUrl.default(""),
  newTab: z.boolean().default(true),
});

export const contentSchema = z.object({
  siteName: text(120).default(""),
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a color like #F7F4EF").default(DEFAULT_BACKGROUND),
  darkMode: z.boolean().default(true),
  banner: z.object({ enabled: z.boolean(), imageUrl: mediaUrl, darkImageUrl: mediaUrl.default(""), alt: text(300).default("") }),
  hero: z.object({ title: text(200).min(1, "needs a title"), subtitle: text(400), intro: text(1000) }),
  numerals: z.enum(["roman", "arabic"]).default("roman"),
  niggunim: z.array(niggunSchema).max(100),
  links: z.array(linkSchema).max(12).default([]),
  closing: z.object({ title: text(200), text: text(2000) }).default({ title: "", text: "" }),
  tagline: text(200).default(""),
});

export type SiteContent = z.output<typeof contentSchema>;
export type Niggun = SiteContent["niggunim"][number];
export type BottomLink = SiteContent["links"][number];

/** Turns a validation failure into one sentence an editor can act on. */
export function explainIssue(error: z.ZodError, content: unknown): string {
  const issue = error.issues[0];
  const [section, index, field] = issue.path as [string, number, string];
  const c = content as Partial<SiteContent> | null;
  const names: Record<string, string> = {
    title: "title", hook: "summary", story: "story", rich: "story", color: "color", audioUrl: "audio link", imageUrl: "picture link", imageAlt: "picture description",
    youtubeUrl: "video link", chabadVideo: "video link", url: "web address", label: "label", tags: "tags",
  };
  const problem = issue.code === "too_big" ? "is too long" : issue.message;
  const phrase = problem.startsWith("needs") ? problem : `${names[field] ?? field ?? ""} ${problem}`.trim();
  if (section === "niggunim" && typeof index === "number") {
    const title = c?.niggunim?.[index]?.title?.trim();
    return `Niggun ${index + 1}${title ? ` (${title})` : ""}: ${phrase}.`;
  }
  if (section === "links" && typeof index === "number") return `Bottom link ${index + 1}: ${phrase}.`;
  if (section === "banner") return `Banner image: ${problem}.`;
  if (section === "hero") return `Page heading: ${problem}.`;
  return `Something in the page couldn't be saved: ${issue.path.join(" ")} ${problem}.`;
}

const ROMAN: [number, string][] = [
  [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function numeral(position: number, style: SiteContent["numerals"]): string {
  if (style === "arabic") return String(position).padStart(2, "0");
  let n = position;
  let out = "";
  for (const [value, glyph] of ROMAN) while (n >= value) { out += glyph; n -= value; }
  return out;
}
