"use client";

import { Bold, Heading, Italic, Link, List, ListOrdered, Quote, RemoveFormatting, Underline } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { plainText, safeHref, type Block } from "@/lib/richtext";
import { blocksToHtml, readBlocks, runsToHtml } from "./richdom";

type Props = { blocks: Block[]; onChange: (blocks: Block[], plain: string) => void };

const run = (command: string, value?: string) => document.execCommand(command, false, value);

type Spot = { at: number; lineStart: boolean };

/** Where a selection end is, counted in letters from the start of the story. */
function spotOf(root: Node, node: Node, offset: number): Spot | null {
  if (node.nodeType !== Node.TEXT_NODE) return null;
  let at = offset;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n && n !== node; n = walker.nextNode()) at += n.textContent!.length;
  return { at, lineStart: offset === 0 };
}

function findSpot(root: Node, { at, lineStart }: Spot): [Node, number] | null {
  let seen = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const length = n.textContent!.length;
    if (length && (lineStart ? seen === at : at <= seen + length)) return [n, at - seen];
    seen += length;
  }
  return null;
}

/** Changes the kind of line (list, heading, quote) and keeps the cursor on the same letter; Chrome can lose it. */
function reshape(root: Node, command: string, value?: string) {
  const selection = window.getSelection();
  const from = selection?.anchorNode && spotOf(root, selection.anchorNode, selection.anchorOffset);
  const to = selection?.focusNode && spotOf(root, selection.focusNode, selection.focusOffset);
  run(command, value);
  const start = from && findSpot(root, from);
  const end = to && findSpot(root, to);
  if (start && end) selection!.setBaseAndExtent(...start, ...end);
}

/** The story, edited as it will look, with a small formatting bar. */
export function StoryEditor({ blocks, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef(blocks);
  const range = useRef<Range | null>(null);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [linking, setLinking] = useState(false);
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");

  // The browser owns the text while you type; it is filled in once, when the editor opens.
  useEffect(() => {
    box.current!.innerHTML = blocksToHtml(start.current) || "<p><br></p>";
    run("defaultParagraphSeparator", "p");
    run("styleWithCSS", "false");
  }, []);

  useEffect(() => {
    function look() {
      const spot = window.getSelection()?.anchorNode;
      if (!spot || !box.current?.contains(spot)) return;
      const el = spot instanceof Element ? spot : spot.parentElement;
      const within = (selector: string) => { const hit = el?.closest(selector); return Boolean(hit && box.current!.contains(hit)); };
      setOn({
        bold: document.queryCommandState("bold") && !within("h3"),
        italic: document.queryCommandState("italic"), underline: document.queryCommandState("underline"),
        h3: within("h3"), blockquote: within("blockquote"), ul: within("ul"), ol: within("ol"), link: within("a"),
      });
    }
    document.addEventListener("selectionchange", look);
    return () => document.removeEventListener("selectionchange", look);
  }, []);

  function changed() {
    const next = readBlocks(box.current!);
    onChange(next, plainText(next));
  }

  function act(command: string, value?: string) {
    box.current!.focus();
    if (/^(formatBlock|insert(Un)?[Oo]rderedList)$/.test(command)) reshape(box.current!, command, value);
    else run(command, value);
    changed();
    document.dispatchEvent(new Event("selectionchange"));
  }

  function turnInto(tag: "h3" | "blockquote") {
    if (on.ul) reshape(box.current!, "insertUnorderedList");
    if (on.ol) reshape(box.current!, "insertOrderedList");
    act("formatBlock", on[tag] ? "p" : tag);
  }

  function openLink() {
    const selection = window.getSelection();
    setNote("");
    if (on.link) {
      const node = selection?.anchorNode;
      const a = (node instanceof Element ? node : node?.parentElement)?.closest("a");
      if (a) selection!.selectAllChildren(a);
      return act("unlink");
    }
    if (!selection?.rangeCount || selection.isCollapsed || !box.current!.contains(selection.anchorNode)) {
      setNote("Select the words you want to turn into a link first.");
      return;
    }
    range.current = selection.getRangeAt(0).cloneRange();
    setUrl("");
    setLinking(true);
  }

  function addLink() {
    const href = safeHref(url);
    if (!href || !range.current) return setNote("That doesn’t look like a web address.");
    box.current!.focus();
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range.current);
    act("createLink", href);
    setLinking(false);
    setNote("");
  }

  function clear() {
    const selection = window.getSelection();
    if (selection?.isCollapsed) return setNote("Select the words you want to make plain first.");
    setNote("");
    run("removeFormat");
    run("unlink");
    if (on.h3 || on.blockquote) run("formatBlock", "p");
    act("removeFormat");
  }

  function paste(event: React.ClipboardEvent) {
    event.preventDefault();
    const html = event.clipboardData.getData("text/html");
    const plain = event.clipboardData.getData("text/plain");
    const pasted: Block[] = html
      ? readBlocks(new DOMParser().parseFromString(html, "text/html").body)
      : plain.replace(/\r/g, "").split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean).map((text) => ({ kind: "p", runs: [{ text }] }));
    if (!pasted.length) return;
    const [only] = pasted;
    act("insertHTML", pasted.length === 1 && only.kind === "p" ? runsToHtml(only.runs) : blocksToHtml(pasted));
  }

  const tools = [
    { key: "bold", label: "Bold", icon: Bold, go: () => act("bold") },
    { key: "italic", label: "Italic", icon: Italic, go: () => act("italic") },
    { key: "underline", label: "Underline", icon: Underline, go: () => act("underline") },
    { key: "h3", label: "Heading", icon: Heading, go: () => turnInto("h3") },
    { key: "ul", label: "Bulleted list", icon: List, go: () => act("insertUnorderedList") },
    { key: "ol", label: "Numbered list", icon: ListOrdered, go: () => act("insertOrderedList") },
    { key: "blockquote", label: "Quote", icon: Quote, go: () => turnInto("blockquote") },
    { key: "link", label: on.link ? "Remove link" : "Link", icon: Link, go: openLink },
    { key: "clear", label: "Clear formatting", icon: RemoveFormatting, go: clear },
  ];

  return (
    <div className="mt-2 rounded-sm border border-rule focus-within:border-gold-deep">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap border-b border-rule p-0.5">
        {tools.map(({ key, label, icon: Icon, go }) => (
          <button key={key} type="button" title={label} aria-label={label} aria-pressed={key === "clear" ? undefined : Boolean(on[key])}
            className="icon-btn aria-pressed:bg-ink aria-pressed:!text-parchment" onMouseDown={(e) => e.preventDefault()} onClick={go}>
            <Icon className="size-[18px]" strokeWidth={1.8} />
          </button>
        ))}
      </div>
      {linking && (
        <div className="flex flex-wrap items-center gap-2 border-b border-rule p-2">
          <input autoFocus className="field min-h-10 min-w-0 flex-1 basis-40 text-[14px]" inputMode="url" aria-label="Link address" placeholder="Paste a web address"
            value={url} onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } if (e.key === "Escape") setLinking(false); }} />
          <button type="button" className="btn" onClick={addLink}>Add link</button>
          <button type="button" className="min-h-10 px-2 text-[14px]" onClick={() => { setLinking(false); setNote(""); }}>Cancel</button>
        </div>
      )}
      {note && <p role="status" className="border-b border-rule px-3 py-2 text-[13px]">{note}</p>}
      <div ref={box} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Full story"
        className="story min-h-40 bg-paper/50 px-3 py-3 text-[15px] leading-[1.65] !outline-none" onInput={changed} onPaste={paste} onDrop={(e) => e.preventDefault()} />
    </div>
  );
}
