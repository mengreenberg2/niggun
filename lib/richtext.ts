import { z } from "zod";

const href = z.string().trim().max(2000).regex(/^(https?:\/\/|mailto:|tel:|\/(?!\/))\S+$/i);

const run = z.object({
  text: z.string().max(20000),
  b: z.boolean().optional(),
  i: z.boolean().optional(),
  u: z.boolean().optional(),
  // A link that isn't a real address just becomes ordinary text.
  href: href.optional().catch(undefined),
});

export const blockSchema = z.union([
  z.object({ kind: z.enum(["p", "h", "quote"]), runs: z.array(run).max(1000) }),
  z.object({ kind: z.enum(["ul", "ol"]), items: z.array(z.array(run).max(1000)).max(200) }),
]);

export type Run = z.output<typeof run>;
export type Block = z.output<typeof blockSchema>;

const textOf = (runs: Run[]) => runs.map((r) => r.text).join("");

export function plainText(blocks: Block[]): string {
  return blocks.map((b) => ("runs" in b ? textOf(b.runs) : b.items.map((r) => `• ${textOf(r)}`).join("\n"))).join("\n\n");
}

/** A niggun's story with its formatting. Stories saved before formatting existed are plain text. */
export function storyBlocks(item: { story: string; rich: Block[] }): Block[] {
  if (item.rich.length) return item.rich;
  return item.story.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((text) => ({ kind: "p", runs: [{ text }] }));
}

export function safeHref(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const full = /^(https?:\/\/|mailto:|tel:|\/)/i.test(raw) ? raw : /^[^\s@/]+@[^\s@/]+\.\S+$/.test(raw) ? `mailto:${raw}` : `https://${raw}`;
  return href.safeParse(full).success && (/^https?:/i.test(full) ? /^https?:\/\/[^\s/]+\.[^\s]+/i.test(full) : true) ? full : null;
}
