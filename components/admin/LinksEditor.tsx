"use client";

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import type { BottomLink } from "@/lib/schema";
import { Field } from "./Field";

const IDEAS: Pick<BottomLink, "label" | "kind">[] = [
  { label: "The Teaching Behind the Melody", kind: "link" },
  { label: "Explore Full Archive", kind: "link" },
  { label: "Reflect & Journal", kind: "link" },
  { label: "Share This Collection", kind: "share" },
];

type Props = { links: BottomLink[]; onChange: (links: BottomLink[]) => void; onMove: (i: number, by: -1 | 1) => void };

export function LinksEditor({ links, onChange, onMove }: Props) {
  const add = (link: Pick<BottomLink, "label" | "kind">) =>
    onChange([...links, { id: crypto.randomUUID(), url: "", newTab: true, ...link }]);
  const set = (i: number, changes: Partial<BottomLink>) => onChange(links.map((l, n) => (n === i ? { ...l, ...changes } : l)));
  const ideas = IDEAS.filter((idea) => !links.some((l) => l.label === idea.label));

  return (
    <div className="text-left">
      {links.length > 0 && (
        <ul>
          {links.map((link, i) => (
            <li key={link.id} className="border-b border-rule py-4">
              <div className="flex items-center gap-2">
                <Field label="Link label" value={link.label} onChange={(label) => set(i, { label })} className="text-[15px]" />
                <button type="button" className="icon-btn" disabled={i === 0} onClick={() => onMove(i, -1)} aria-label={`Move ${link.label} earlier`}><ArrowUp className="size-[18px]" strokeWidth={1.5} /></button>
                <button type="button" className="icon-btn" disabled={i === links.length - 1} onClick={() => onMove(i, 1)} aria-label={`Move ${link.label} later`}><ArrowDown className="size-[18px]" strokeWidth={1.5} /></button>
                <button type="button" className="icon-btn" onClick={() => onChange(links.filter((_, n) => n !== i))} aria-label={`Remove ${link.label}`}><X className="size-[18px]" strokeWidth={1.5} /></button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
                <select aria-label={`What ${link.label} does`} value={link.kind} onChange={(e) => set(i, { kind: e.target.value as BottomLink["kind"] })} className="h-10 rounded-sm border border-gold bg-parchment px-2">
                  <option value="link">Opens a page</option>
                  <option value="share">Shares a page</option>
                </select>
                <input className="field min-h-10 min-w-0 flex-1 basis-56" inputMode="url" spellCheck={false} aria-label={`Web address for ${link.label}`}
                  placeholder={link.kind === "share" ? "Address to share (empty = this listening room)" : "https://"}
                  value={link.url} onChange={(e) => set(i, { url: e.target.value.trim() })} />
                {link.kind === "link" && (
                  <label className="inline-flex min-h-10 items-center gap-2">
                    <input type="checkbox" className="size-4 accent-[#7d6431]" checked={link.newTab} onChange={(e) => set(i, { newTab: e.target.checked })} /> New tab
                  </label>
                )}
              </div>
              {link.kind === "link" && !link.url && <p className="mt-1 text-[13px]">Hidden from visitors until you add a web address.</p>}
            </li>
          ))}
        </ul>
      )}
      {links.length < 12 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {ideas.map((idea) => (
            <button key={idea.label} type="button" className="btn" onClick={() => add(idea)}><Plus className="size-4" strokeWidth={1.5} />{idea.label}</button>
          ))}
          <button type="button" className="btn" onClick={() => add({ label: "", kind: "link" })}><Plus className="size-4" strokeWidth={1.5} />Another link</button>
        </div>
      )}
    </div>
  );
}
