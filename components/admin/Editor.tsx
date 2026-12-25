"use client";

import { Check, ExternalLink, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { embedSnippet } from "@/lib/embed";
import { numeral, SWATCHES, type Niggun, type SiteContent } from "@/lib/schema";
import type { StorageMode } from "@/lib/store";
import { BACKGROUNDS, offersDark, themeCss } from "@/lib/theme";
import { Flourish } from "../Flourish";
import { Field } from "./Field";
import { LinksEditor } from "./LinksEditor";
import { MediaField } from "./MediaField";
import { NiggunEditor } from "./NiggunEditor";

type Toast = { kind: "ok" | "error"; text: string };

function moved<T>(list: T[], i: number, by: number): T[] {
  const next = [...list];
  [next[i], next[i + by]] = [next[i + by], next[i]];
  return next;
}

export function Editor({ initial, storage }: { initial: SiteContent; storage: StorageMode }) {
  const router = useRouter();
  const [content, setContent] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dirty = JSON.stringify(content) !== JSON.stringify(saved);

  const patch = (changes: Partial<SiteContent>) => setContent((c) => ({ ...c, ...changes }));
  const patchNiggun = (id: string, changes: Partial<Niggun>) =>
    setContent((c) => ({ ...c, niggunim: c.niggunim.map((n) => (n.id === id ? { ...n, ...changes } : n)) }));
  const onBusy = (busy: boolean) => setUploads((n) => n + (busy ? 1 : -1));

  useEffect(() => {
    if (!dirty && !uploads) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploads]);

  function show(next: Toast) {
    clearTimeout(timer.current);
    setToast(next);
    if (next.kind === "ok") timer.current = setTimeout(() => setToast(null), 6000);
  }

  async function save() {
    const sent = content;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sent),
      });
      const data = await res.json();
      if (res.ok) {
        setSaved(data.content);
        // Keep anything typed while the save was on its way.
        setContent((now) => (now === sent ? data.content : now));
        show({ kind: "ok", text: "Saved. Your page is up to date." });
      } else {
        show({ kind: "error", text: data.error });
      }
    } catch {
      show({ kind: "error", text: "The save didn’t go through. Check your connection and try again." });
    }
    setSaving(false);
  }

  async function signOut() {
    if (dirty && !window.confirm("You have unsaved changes. Sign out and lose them?")) return;
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  function addNiggun() {
    const id = crypto.randomUUID();
    const used = content.niggunim.map((n) => n.color.toLowerCase());
    const color = SWATCHES.find((s) => !used.includes(s.value.toLowerCase())) ?? SWATCHES[content.niggunim.length % SWATCHES.length];
    patch({
      niggunim: [...content.niggunim, {
        id, title: "New niggun", hook: "", story: "", rich: [], color: color.value, audioUrl: "", allowDownload: true, imageUrl: "", imageAlt: "", youtubeUrl: "", chabadVideo: "",
        tags: [{ label: "Origin", value: "" }, { label: "Tempo", value: "" }, { label: "Moment", value: "" }],
      }],
    });
    setOpen(id);
  }

  const { banner, hero } = content;
  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: themeCss(content.background) }} />
      <div className="sticky top-0 z-20 border-b border-gold bg-parchment px-4 sm:px-8">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center gap-x-2 gap-y-1 py-2.5">
          <p className="mr-auto w-full text-[14px] sm:w-auto" role="status">
            {uploads ? "Uploading…" : dirty ? "You have unsaved changes" : "Everything is saved"}
          </p>
          <button type="button" className="min-h-10 px-2 text-[14px] text-ink-soft hover:text-ink" onClick={signOut}>Sign out</button>
          <a className="btn" href="/" target="_blank"><ExternalLink className="size-4" strokeWidth={1.5} />View page</a>
          <button type="button" className="btn btn-solid" onClick={save} disabled={!dirty || saving || uploads > 0 || storage === "none"}>
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      {storage === "none" && (
        <p className="border-b border-gold bg-vellum px-5 py-4 text-center text-[15px]">
          Saving is off until you connect a Public Vercel Blob store with its read-write token, then redeploy. The README shows how.
        </p>
      )}

      <main>
        <section className="border-b border-rule px-5 sm:px-8" aria-label="Banner">
          <div className="mx-auto max-w-[960px] py-5">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-3 text-[15px]">
              <input type="checkbox" role="switch" className="size-5 accent-[#7d6431]" checked={banner.enabled} onChange={(e) => patch({ banner: { ...banner, enabled: e.target.checked } })} />
              Show a banner image at the top
            </label>
            {banner.enabled && (
              <div className="mt-3 space-y-4">
                {banner.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={banner.imageUrl} alt={banner.alt} className="max-h-[300px] w-full object-cover" />
                ) : (
                  <p className="border border-dashed border-gold py-10 text-center text-[14px] text-ink-soft">No image yet. A wide one works best, about 2000 × 500.</p>
                )}
                <MediaField kind="banner" label={offersDark(content.background, content.darkMode) ? "Light mode banner" : "Banner image"} value={banner.imageUrl} storage={storage} onBusy={onBusy} onChange={(imageUrl) => setContent((c) => ({ ...c, banner: { ...c.banner, imageUrl } }))} />
                {offersDark(content.background, content.darkMode) && (
                  <div className="space-y-4">
                    {banner.darkImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={banner.darkImageUrl} alt={banner.alt} className="max-h-[300px] w-full object-cover" />
                    )}
                    <MediaField kind="banner" label="Dark mode banner (optional). Without one, the banner above shows in both." value={banner.darkImageUrl} storage={storage} onBusy={onBusy} onChange={(darkImageUrl) => setContent((c) => ({ ...c, banner: { ...c.banner, darkImageUrl } }))} />
                  </div>
                )}
                <Field label="Describe the image, for visitors who can’t see it" value={banner.alt} onChange={(alt) => patch({ banner: { ...banner, alt } })} className="text-[14px]" />
              </div>
            )}
          </div>
        </section>

        <fieldset className="border-b border-rule px-5 sm:px-8">
          <legend className="sr-only">Background color</legend>
          <div className="mx-auto flex max-w-[960px] flex-wrap items-center gap-2 py-4">
            <span className="mr-2 text-[15px]" aria-hidden="true">Background color</span>
            {BACKGROUNDS.map((b) => {
              const on = b.value.toLowerCase() === content.background.toLowerCase();
              return (
                <button key={b.value} type="button" title={b.name} aria-label={b.name} aria-pressed={on} onClick={() => patch({ background: b.value })}
                  className="flex size-9 items-center justify-center rounded-full border border-gold" style={{ background: b.value }}>
                  {on && <Check className="size-4 text-ink" strokeWidth={2.5} />}
                </button>
              );
            })}
            <label className="ml-1 inline-flex min-h-10 cursor-pointer items-center gap-2 text-[14px]">
              <input type="color" value={content.background} onChange={(e) => patch({ background: e.target.value })} className="size-9 cursor-pointer rounded-sm border border-rule bg-transparent p-0.5" />
              Any color
            </label>
            <label className="inline-flex min-h-10 w-full cursor-pointer items-center gap-3 text-[15px]">
              <input type="checkbox" className="size-5 accent-[#7d6431]" checked={content.darkMode} onChange={(e) => patch({ darkMode: e.target.checked })} />
              Offer dark mode, following each visitor’s device
            </label>
          </div>
        </fieldset>

        <div className="border-b border-rule px-5 sm:px-8">
          <div className="mx-auto max-w-[960px] py-3">
            <Field label="Name in the top line (empty to hide it)" value={content.siteName} onChange={(siteName) => patch({ siteName })} className="text-[14px] font-semibold tracking-wide uppercase" />
          </div>
        </div>

        <div className="mx-auto max-w-[1024px] px-5 pb-14 sm:px-8">
          <section className="mx-auto max-w-[720px] py-10 text-center sm:py-12" aria-label="Page heading">
            <Field label="Main title" value={hero.title} onChange={(title) => patch({ hero: { ...hero, title } })} className="text-center font-serif text-[42px] !leading-[1.1] font-semibold sm:text-[60px]" />
            <Field label="Subtitle" value={hero.subtitle} onChange={(subtitle) => patch({ hero: { ...hero, subtitle } })} className="mt-2 text-center font-serif text-[21px] leading-snug italic sm:text-[25px]" />
            <div className="mt-5"><Flourish /></div>
            <Field label="Short introduction" value={hero.intro} onChange={(intro) => patch({ hero: { ...hero, intro } })} className="mt-5 text-center text-[15px] leading-relaxed text-ink-soft" />
          </section>

          <label className="mb-3 flex items-center justify-end gap-2 text-[14px]">
            Numbering
            <select value={content.numerals} onChange={(e) => patch({ numerals: e.target.value as SiteContent["numerals"] })} className="h-10 rounded-sm border border-gold bg-parchment px-2">
              <option value="roman">I, II, III</option>
              <option value="arabic">01, 02, 03</option>
            </select>
          </label>

          <ol className="border-t border-rule">
            {content.niggunim.map((item, i) => (
              <NiggunEditor
                key={item.id}
                item={item}
                number={numeral(i + 1, content.numerals)}
                open={open === item.id}
                first={i === 0}
                last={i === content.niggunim.length - 1}
                storage={storage}
                onOpen={() => setOpen(open === item.id ? null : item.id)}
                onChange={(changes) => patchNiggun(item.id, changes)}
                onMove={(by) => patch({ niggunim: moved(content.niggunim, i, by) })}
                onDelete={() => patch({ niggunim: content.niggunim.filter((n) => n.id !== item.id) })}
                onBusy={onBusy}
              />
            ))}
          </ol>
          <button type="button" className="btn mt-5" onClick={addNiggun}><Plus className="size-4" strokeWidth={1.5} />Add a niggun</button>
        </div>

        <footer className="border-t border-gold bg-vellum px-5 py-8 sm:px-8">
          <div className="mx-auto max-w-[960px]">
            <p className="text-[13px] text-ink-soft">Bottom of the page. Empty lines stay hidden.</p>
            <div className="mx-auto max-w-[680px] pb-10">
              <Field label="Bottom heading" value={content.closing.title} onChange={(title) => patch({ closing: { ...content.closing, title } })} className="text-center font-serif text-[30px] leading-tight font-semibold sm:text-[36px]" />
              <Field label="Bottom text" value={content.closing.text} multiline onChange={(text) => patch({ closing: { ...content.closing, text } })} className="mt-2 text-center text-[15px] leading-relaxed sm:text-base" />
            </div>
            <h2 className="font-serif text-[25px] font-semibold">Bottom links</h2>
            {content.links.length === 0 && <p className="mt-1 text-[15px]">None yet, so visitors don’t see this row. Add one whenever you’re ready.</p>}
            <LinksEditor links={content.links} onChange={(links) => patch({ links })} onMove={(i, by) => patch({ links: moved(content.links, i, by) })} />
            <div className="mt-8">
              <Field label="Closing line (empty to hide it)" value={content.tagline} onChange={(tagline) => patch({ tagline })} className="text-center font-serif text-[17px] italic" />
            </div>
          </div>
        </footer>

        <EmbedPanel />
      </main>

      {toast && (
        <div role={toast.kind === "error" ? "alert" : "status"} className="fixed inset-x-4 bottom-5 z-30 mx-auto flex max-w-[560px] items-center gap-4 rounded-sm bg-ink px-5 py-3.5 text-[15px] text-parchment">
          <span className="flex-1">{toast.text}</span>
          {toast.kind === "ok" && <a href="/" target="_blank" className="underline decoration-gold underline-offset-4">View it</a>}
          <button type="button" className="min-h-8 opacity-80 hover:opacity-100" onClick={() => setToast(null)}>Close</button>
        </div>
      )}
    </div>
  );
}

const noop = () => () => {};

function EmbedPanel() {
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);
  const code = embedSnippet(origin);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <section className="border-t border-rule px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-[960px]">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="mr-auto font-serif text-[25px] font-semibold">Put this on your website</h2>
          <button type="button" className="btn" onClick={copy}>{copied ? "Copied" : "Copy the code"}</button>
        </div>
        <p className="mt-1 max-w-[62ch] text-[15px] leading-relaxed">Paste this into an HTML or embed block on your site. The frame grows and shrinks to fit when someone opens “Read more”.</p>
        <pre tabIndex={0} aria-label="Embed code" className="mt-4 max-h-72 overflow-auto rounded-sm border border-rule bg-paper p-4 text-[12.5px] leading-relaxed">{code}</pre>
      </div>
    </section>
  );
}
