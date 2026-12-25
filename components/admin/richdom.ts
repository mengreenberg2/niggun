import { safeHref, type Block, type Run } from "@/lib/richtext";

type Marks = Omit<Run, "text">;
type Kind = Block["kind"];
const SKIP = new Set(["SCRIPT", "STYLE", "TITLE", "META", "LINK", "HEAD", "TEMPLATE", "IFRAME", "SVG", "IMG"]);
const BLOCKS = new Set(["P", "DIV", "SECTION", "ARTICLE", "TR", "TABLE", "TBODY", "PRE", "FIGURE", "HEADER", "FOOTER", "MAIN"]);

/** Reads formatted text from the page (typed or pasted), keeping only the formatting we support. */
export function readBlocks(root: Node): Block[] {
  const out: Block[] = [];
  let runs: Run[] = [];
  let list: Element | null = null;

  function flush(kind: Kind, from: Element | null) {
    const line = tidy(runs);
    runs = [];
    if (!line.length) return;
    if (kind === "ul" || kind === "ol") {
      const last = out.at(-1);
      if (last && "items" in last && list === from) last.items.push(line);
      else out.push({ kind, items: [line] });
      list = from;
    } else {
      out.push({ kind, runs: line });
      list = null;
    }
  }

  function walk(node: Node, marks: Marks, kind: Kind, from: Element | null) {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        runs.push({ ...marks, text: (child.textContent ?? "").replace(/[\s\u00a0]+/g, " ") });
        continue;
      }
      if (!(child instanceof Element) && (child as Element).nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as HTMLElement;
      const tag = el.tagName.toUpperCase();
      if (SKIP.has(tag)) continue;
      if (tag === "BR") { runs.push({ text: "\n" }); continue; }

      const next: Marks = { ...marks };
      if (tag === "B" || tag === "STRONG") next.b = true;
      if (tag === "I" || tag === "EM") next.i = true;
      if (tag === "U" || tag === "INS") next.u = true;
      const { fontWeight, fontStyle, textDecoration, textDecorationLine } = el.style ?? {};
      if (fontWeight) next.b = fontWeight === "bold" || fontWeight === "bolder" || Number(fontWeight) >= 600 || undefined;
      if (fontStyle) next.i = fontStyle === "italic" || undefined;
      if (/underline/.test(`${textDecoration} ${textDecorationLine}`) && tag !== "A") next.u = true;
      if (tag === "A") next.href = safeHref(el.getAttribute("href") ?? "") ?? undefined;

      const heading = /^H[1-6]$/.test(tag);
      if (tag === "UL" || tag === "OL") {
        flush(kind, from);
        walk(el, next, tag === "UL" ? "ul" : "ol", el);
        flush(tag === "UL" ? "ul" : "ol", el);
      } else if (heading || tag === "BLOCKQUOTE" || tag === "LI" || BLOCKS.has(tag)) {
        const inner: Kind = heading ? "h" : tag === "BLOCKQUOTE" ? "quote" : kind;
        flush(kind, from);
        walk(el, next, inner, from);
        flush(inner, from);
      } else {
        walk(el, next, kind, from);
      }
    }
  }

  walk(root, {}, "p", null);
  flush("p", null);
  return out;
}

/** Joins neighbours with the same formatting and trims the ends. */
function tidy(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const run of runs) {
    const last = out.at(-1);
    if (last && (run.text === "\n" || (!last.b === !run.b && !last.i === !run.i && !last.u === !run.u && last.href === run.href))) last.text += run.text;
    else out.push({ ...run });
  }
  while (out.length && !(out[0].text = out[0].text.trimStart())) out.shift();
  while (out.length && !(out.at(-1)!.text = out.at(-1)!.text.trimEnd())) out.pop();
  return out;
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function runsToHtml(runs: Run[]): string {
  return runs.map((r) => {
    let html = escape(r.text).replace(/\n/g, "<br>");
    if (r.u) html = `<u>${html}</u>`;
    if (r.i) html = `<i>${html}</i>`;
    if (r.b) html = `<b>${html}</b>`;
    return r.href ? `<a href="${escape(r.href)}">${html}</a>` : html;
  }).join("");
}

export function blocksToHtml(blocks: Block[]): string {
  const tags = { p: "p", h: "h3", quote: "blockquote" };
  return blocks.map((b) =>
    "runs" in b
      ? `<${tags[b.kind]}>${runsToHtml(b.runs)}</${tags[b.kind]}>`
      : `<${b.kind}>${b.items.map((r) => `<li>${runsToHtml(r)}</li>`).join("")}</${b.kind}>`,
  ).join("");
}
