"use client";

import { ArrowDown, ArrowUp, Check, ChevronDown, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { SWATCHES, type Niggun } from "@/lib/schema";
import { storyBlocks } from "@/lib/richtext";
import type { StorageMode } from "@/lib/store";
import { toEmbedUrl } from "@/lib/youtube";
import { Field } from "./Field";
import { MediaField } from "./MediaField";
import { StoryEditor } from "./StoryEditor";

type Props = {
  item: Niggun;
  number: string;
  open: boolean;
  first: boolean;
  last: boolean;
  storage: StorageMode;
  onOpen: () => void;
  onChange: (changes: Partial<Niggun>) => void;
  onMove: (by: -1 | 1) => void;
  onDelete: () => void;
  onBusy: (busy: boolean) => void;
};

export function NiggunEditor({ item, number, open, first, last, storage, onOpen, onChange, onMove, onDelete, onBusy }: Props) {
  const [confirming, setConfirming] = useState(false);
  const name = item.title || `niggun ${number}`;
  const videoBad = item.youtubeUrl !== "" && !toEmbedUrl(item.youtubeUrl);
  const setTag = (i: number, changes: Partial<Niggun["tags"][number]>) =>
    onChange({ tags: item.tags.map((t, n) => (n === i ? { ...t, ...changes } : t)) });

  return (
    <li className="row" data-open={open || undefined} data-lit={open || undefined} style={{ "--accent": item.color } as React.CSSProperties}>
      <div className="row-head flex flex-wrap items-center gap-x-2 px-4 py-2 sm:flex-nowrap sm:pr-2">
        <span className="self-start pt-1 font-serif text-[23px] leading-tight font-semibold sm:text-[25px]">{number}.</span>
        <div className="min-w-0 flex-1 basis-[75%] gap-4 sm:flex sm:basis-0 sm:items-baseline">
          <Field label="Title" value={item.title} onChange={(title) => onChange({ title })}
            className="font-serif text-[23px] leading-tight font-semibold sm:!w-[42%] sm:flex-none sm:text-[25px]" />
          <Field label="One or two line summary" value={item.hook} onChange={(hook) => onChange({ hook })} className="text-[14.5px] leading-snug" />
        </div>
        <div className="ml-auto flex">
          <button type="button" className="icon-btn" disabled={first} onClick={() => onMove(-1)} aria-label={`Move ${name} up`}><ArrowUp className="size-[18px]" strokeWidth={1.5} /></button>
          <button type="button" className="icon-btn" disabled={last} onClick={() => onMove(1)} aria-label={`Move ${name} down`}><ArrowDown className="size-[18px]" strokeWidth={1.5} /></button>
          <button type="button" className="icon-btn" onClick={() => setConfirming(true)} aria-label={`Delete ${name}`}><Trash2 className="size-[18px]" strokeWidth={1.5} /></button>
          <button type="button" className="icon-btn" onClick={onOpen} aria-expanded={open} aria-label={`${open ? "Close" : "Edit"} ${name}`}>
            <ChevronDown className={`size-6 transition-transform duration-300 ${open ? "rotate-180" : ""}`} strokeWidth={1.4} />
          </button>
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-label="Confirm delete" className="flex flex-wrap items-center gap-3 border-t border-rule px-4 py-3 text-[15px]">
          <span className="mr-auto">Delete “{name}”?</span>
          <button type="button" className="btn" autoFocus onClick={() => setConfirming(false)}>Keep it</button>
          <button type="button" className="btn btn-solid" onClick={onDelete}>Delete</button>
        </div>
      )}

      {open && (
        <div className="grid gap-8 px-5 pt-5 pb-8 md:grid-cols-2 md:gap-0">
          <div className="md:pr-8">
            <p className="text-[13px] text-ink-soft">Story. Visitors see the first sentence or two, then “Read more”. Select words, then use the buttons to format them.</p>
            <StoryEditor blocks={storyBlocks(item)} onChange={(rich, story) => onChange({ rich, story })} />
            <p className="mt-6 text-[13px] text-ink-soft">Tags, shown after “Read more”. Empty ones stay hidden.</p>
            {item.tags.map((tag, i) => (
              <div key={i} className="flex items-center gap-3">
                <input className="field min-h-10 !w-28 flex-none text-[14px]" aria-label={`Tag ${i + 1} name`} placeholder="Name" value={tag.label} onChange={(e) => setTag(i, { label: e.target.value })} />
                <input className="field min-h-10 min-w-0 text-[14px]" aria-label={`Tag ${i + 1} text`} placeholder="Text" value={tag.value} onChange={(e) => setTag(i, { value: e.target.value })} />
                <button type="button" className="icon-btn" aria-label={`Remove tag ${tag.label || i + 1}`} onClick={() => onChange({ tags: item.tags.filter((_, n) => n !== i) })}><X className="size-4" strokeWidth={1.5} /></button>
              </div>
            ))}
            {item.tags.length < 12 && (
              <button type="button" className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-[14px]" onClick={() => onChange({ tags: [...item.tags, { label: "", value: "" }] })}>
                <Plus className="size-4" strokeWidth={1.5} /> Add a tag
              </button>
            )}
          </div>

          <div className="space-y-7 md:border-l md:border-rule md:pl-8">
            <div>
              <MediaField kind="audio" label="Recording (.mp3)" value={item.audioUrl} storage={storage} onBusy={onBusy} onChange={(audioUrl) => onChange({ audioUrl })} />
              {item.audioUrl.startsWith("/audio/sample-") && <p className="mt-2 text-[13px]">This is a placeholder tone. Upload your own recording to replace it.</p>}
              {item.audioUrl && <audio key={item.audioUrl} controls preload="none" src={item.audioUrl} className="mt-3 h-10 w-full" />}
              <label className="mt-2 inline-flex min-h-10 cursor-pointer items-center gap-2 text-[14px]">
                <input type="checkbox" className="size-4 accent-[#7d6431]" checked={item.allowDownload} onChange={(e) => onChange({ allowDownload: e.target.checked })} />
                Let visitors download this recording
              </label>
            </div>

            <div>
              <label htmlFor={`${item.id}-video`} className="text-[13px] text-ink-soft">YouTube video (optional), shown on the left</label>
              <input id={`${item.id}-video`} className="field mt-1 min-h-10 text-[14px]" inputMode="url" spellCheck={false} placeholder="Paste a YouTube link"
                value={item.youtubeUrl} aria-invalid={videoBad}
                onChange={(e) => onChange({ youtubeUrl: e.target.value.trim() })}
                onBlur={() => { const embed = toEmbedUrl(item.youtubeUrl); if (embed) onChange({ youtubeUrl: embed }); }} />
              {videoBad && <p role="alert" className="mt-2 text-sm text-alert">That doesn’t look like a YouTube video link.</p>}
            </div>

            <div>
              <MediaField kind="picture" label="Picture (optional), shown on the left when there’s no video" value={item.imageUrl} storage={storage} onBusy={onBusy} onChange={(imageUrl) => onChange({ imageUrl })} />
              {item.imageUrl && (
                <div className="mt-3 flex items-start gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={item.imageAlt} className="max-h-28 max-w-[40%] rounded-sm" />
                  <Field label="Describe the picture" value={item.imageAlt} onChange={(imageAlt) => onChange({ imageAlt })} className="text-[14px]" />
                </div>
              )}
              {item.imageUrl && item.youtubeUrl && <p className="mt-2 text-[13px]">The video is showing instead. Clear the YouTube link to show this picture.</p>}
            </div>

            <fieldset>
              <legend className="text-[13px] text-ink-soft">Highlight color</legend>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {SWATCHES.map((s) => {
                  const on = s.value.toLowerCase() === item.color.toLowerCase();
                  return (
                    <button key={s.value} type="button" title={s.name} aria-label={s.name} aria-pressed={on} onClick={() => onChange({ color: s.value })}
                      className="flex size-9 items-center justify-center rounded-full text-white" style={{ background: s.value }}>
                      {on && <Check className="size-4" strokeWidth={2.5} />}
                    </button>
                  );
                })}
                <label className="ml-1 inline-flex min-h-10 cursor-pointer items-center gap-2 text-[14px]">
                  <input type="color" value={item.color} onChange={(e) => onChange({ color: e.target.value })} className="size-9 cursor-pointer rounded-sm border border-rule bg-transparent p-0.5" />
                  Any color
                </label>
              </div>
            </fieldset>
          </div>
        </div>
      )}
    </li>
  );
}
