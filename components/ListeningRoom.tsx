"use client";

import { ChevronDown, Pause, Play, Video, X } from "lucide-react";
import { Fragment, useRef, useState } from "react";
import { numeral, type BottomLink, type Niggun, type SiteContent } from "@/lib/schema";
import { Flourish } from "./Flourish";
import { Player } from "./Player";

export function ListeningRoom({ content }: { content: SiteContent }) {
  const { siteName, banner, hero, niggunim, numerals, tagline } = content;
  const links = content.links.filter((l) => l.kind === "share" || l.url);

  // One audio element serves every niggun, so two can never play at once.
  const audio = useRef<HTMLAudioElement>(null);
  const places = useRef(new Map<string, number>());
  const loaded = useRef<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(NaN);
  const [loop, setLoop] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);

  function load(item: Niggun) {
    const el = audio.current;
    if (!el || loaded.current === item.id) return;
    if (loaded.current) places.current.set(loaded.current, el.ended ? 0 : el.currentTime);
    loaded.current = item.id;
    el.src = item.audioUrl;
    setCurrent(item.id);
    setTime(places.current.get(item.id) ?? 0);
    setDuration(NaN);
    setFailed(null);
  }

  function toggle(item: Niggun) {
    const el = audio.current;
    if (!el) return;
    if (current === item.id && playing) return el.pause();
    if (failed === item.id) loaded.current = null;
    load(item);
    setVideo(null);
    el.play().catch((error: DOMException) => {
      if (error.name !== "AbortError") setPlaying(false);
    });
  }

  function expand(item: Niggun) {
    const next = open === item.id ? null : item.id;
    setOpen(next);
    setVideo(null);
    // Fetch the length ahead of time, unless something else is playing.
    if (next && item.audioUrl && !playing) load(item);
  }

  function watch(item: Niggun) {
    audio.current?.pause();
    setVideo(video === item.id ? null : item.id);
  }

  return (
    <main id="room" className="flex flex-col">
      <audio
        ref={audio}
        preload="metadata"
        loop={loop}
        muted={muted}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          setDuration(el.duration);
          const place = places.current.get(loaded.current ?? "");
          if (place) el.currentTime = place;
        }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={(e) => { setPlaying(false); e.currentTarget.currentTime = 0; }}
        onError={() => { setPlaying(false); setFailed(loaded.current); }}
      />

      {banner.enabled && banner.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={banner.imageUrl} alt={banner.alt} className="block max-h-[420px] w-full object-cover" />
      )}

      {siteName && (
        <header className="border-b border-rule px-5 sm:px-8">
          <p className="mx-auto max-w-[960px] py-5 text-[14px] font-semibold tracking-wide uppercase">{siteName}</p>
        </header>
      )}

      <div className="mx-auto w-full max-w-[1024px] flex-1 px-5 pb-12 sm:px-8 sm:pb-16">
        <section className="pt-10 pb-10 text-center sm:pt-14 sm:pb-14">
          <h1 className="font-serif text-[42px] leading-[1.08] font-semibold text-balance sm:text-[60px]">{hero.title}</h1>
          {hero.subtitle && (
            <p className="mx-auto mt-3 max-w-[640px] font-serif text-[21px] leading-snug text-balance italic sm:text-[25px]">{hero.subtitle}</p>
          )}
          <div className="mt-5"><Flourish /></div>
          {hero.intro && <p className="mx-auto mt-6 max-w-[560px] text-[15px] leading-relaxed text-pretty text-ink-soft">{hero.intro}</p>}
        </section>

        <ol className="border-t border-rule">
          {niggunim.map((item, i) => (
            <Row
              key={item.id}
              item={item}
              number={numeral(i + 1, numerals)}
              open={open === item.id}
              playing={current === item.id && playing}
              onExpand={() => expand(item)}
              onToggle={() => toggle(item)}
              watching={video === item.id}
              onWatch={() => watch(item)}
              player={
                item.audioUrl ? (
                  <Player
                    id={item.id}
                    title={item.title}
                    playing={current === item.id && playing}
                    time={current === item.id ? time : (places.current.get(item.id) ?? 0)}
                    duration={current === item.id ? duration : NaN}
                    loop={loop}
                    muted={muted}
                    error={failed === item.id}
                    onToggle={() => toggle(item)}
                    onSeek={(s) => { if (audio.current) { audio.current.currentTime = s; setTime(s); } }}
                    onLoop={() => setLoop(!loop)}
                    onMute={() => setMuted(!muted)}
                  />
                ) : null
              }
            />
          ))}
        </ol>
      </div>

      {(links.length > 0 || tagline) && (
        <footer className="border-t border-gold bg-vellum text-center">
          {links.length > 0 && <BottomRow links={links} title={hero.title} />}
          {tagline && (
            <p className={`px-5 py-4 font-serif text-[17px] italic ${links.length ? "border-t border-rule" : ""}`}>{tagline}</p>
          )}
        </footer>
      )}
    </main>
  );
}

type RowProps = {
  item: Niggun;
  number: string;
  open: boolean;
  playing: boolean;
  watching: boolean;
  player: React.ReactNode;
  onExpand: () => void;
  onToggle: () => void;
  onWatch: () => void;
};

function Row({ item, number, open, playing, watching, player, onExpand, onToggle, onWatch }: RowProps) {
  const paragraphs = item.story.split(/\n\s*\n/).filter((p) => p.trim());
  const aside = player || item.youtubeUrl;
  return (
    <li
      className="row"
      style={{ "--accent": item.color } as React.CSSProperties}
      data-open={open || undefined}
      data-playing={playing || undefined}
      data-lit={open || playing || undefined}
    >
      <div className="row-head flex items-center gap-1 pl-3 sm:pl-4">
        <button
          type="button"
          onClick={onToggle}
          disabled={!item.audioUrl}
          aria-label={item.audioUrl ? `${playing ? "Pause" : "Play"} ${item.title}` : `No recording yet for ${item.title}`}
          className="flex size-11 flex-none items-center justify-center rounded-full"
        >
          <PlayRing playing={playing} disabled={!item.audioUrl} />
        </button>
        <h2 className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onExpand}
            aria-expanded={open}
            aria-controls={`${item.id}-details`}
            className="flex w-full items-center gap-4 py-3.5 pr-3 pl-2 text-left sm:min-h-16 sm:pr-4"
          >
            <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
              <span className="block font-serif text-[23px] leading-tight font-semibold sm:max-w-[45%] sm:flex-none sm:text-[25px]">
                {number}. {item.title}
              </span>
              {item.hook && <span className="mt-1 block text-[14px] leading-snug font-normal text-pretty text-ink/85 sm:mt-0">{item.hook}</span>}
            </span>
            <ChevronDown aria-hidden="true" strokeWidth={1.4} className={`size-6 flex-none text-ink-soft transition-transform duration-400 ${open ? "rotate-180" : ""}`} />
          </button>
        </h2>
      </div>

      <div className="fold" id={`${item.id}-details`} inert={!open}>
        <div>
          <div className={`grid gap-7 px-5 pt-6 pb-8 ${aside ? "md:grid-cols-2 md:gap-0" : ""}`}>
            <div className={aside ? "md:pr-8" : "max-w-[68ch]"}>
              <div className="space-y-3 text-[15px] leading-[1.65]">
                {paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
              </div>
              {item.tags.some((t) => t.value) && (
                <dl className="mt-5 flex flex-wrap gap-2 text-[13px]">
                  {item.tags.filter((t) => t.value).map((t, i) => (
                    <div key={i} className="rounded-2xl bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] px-3 py-1">
                      {t.label && <dt className="inline">{t.label}: </dt>}
                      <dd className="inline">{t.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            {aside && (
              <div className="md:border-l md:border-rule md:pl-8">
                {player}
                {item.youtubeUrl && (
                  <div className={player ? "mt-3" : ""}>
                    <button type="button" onClick={onWatch} aria-expanded={watching}
                      className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-[14px] underline decoration-(--accent) decoration-1 underline-offset-[6px]">
                      {watching ? <X className="size-4" strokeWidth={1.5} /> : <Video className="size-[18px]" strokeWidth={1.5} />}
                      {watching ? "Close the video" : "Watch the video"}
                    </button>
                    {open && watching && (
                      <iframe
                        src={`${item.youtubeUrl}?autoplay=1&rel=0&playsinline=1`}
                        title={`Video: ${item.title}`}
                        className="mt-2 block aspect-video w-full rounded-sm border-0 bg-ink"
                        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

function PlayRing({ playing, disabled }: { playing: boolean; disabled: boolean }) {
  return (
    <span className={`play-ring flex size-9 items-center justify-center rounded-full ${disabled ? "opacity-40" : ""}`}>
      {playing ? <Pause className="size-4" fill="currentColor" strokeWidth={0} /> : <Play className="ml-0.5 size-4" fill="currentColor" strokeWidth={0} />}
    </span>
  );
}

function BottomRow({ links, title }: { links: BottomLink[]; title: string }) {
  const [note, setNote] = useState("");

  async function share(link: BottomLink) {
    const url = new URL(link.url || "/", window.location.href).href;
    if (navigator.share) {
      try {
        return await navigator.share({ title, url });
      } catch (error) {
        if ((error as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
      setTimeout(() => setNote(""), 3000);
    } catch {
      setNote(url); // Copying is blocked here, so show the address instead.
    }
  }

  const style = "inline-flex min-h-11 items-center px-2 text-[15px] decoration-gold underline-offset-[6px] hover:underline";
  return (
    <nav aria-label="More" className="px-5 py-4 sm:py-5">
      <div className="mx-auto flex max-w-[1024px] flex-col items-center justify-center sm:flex-row sm:flex-wrap sm:gap-x-4">
        {links.map((link, i) => (
          <Fragment key={link.id}>
            {i > 0 && <span aria-hidden="true" className="hidden size-1 rotate-45 bg-gold sm:block" />}
            {link.kind === "share" ? (
              <button type="button" className={style} onClick={() => share(link)}>{link.label}</button>
            ) : (
              <a className={style} href={link.url} target={link.newTab ? "_blank" : "_top"} rel={link.newTab ? "noopener" : undefined}>{link.label}</a>
            )}
          </Fragment>
        ))}
      </div>
      <p role="status" className="text-sm break-all text-ink-soft">{note}</p>
    </nav>
  );
}
