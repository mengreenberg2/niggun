"use client";

import { ChevronDown } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { numeral, type BottomLink, type Niggun, type SiteContent } from "@/lib/schema";
import { storyBlocks } from "@/lib/richtext";
import { offersDark } from "@/lib/theme";
import { shareLink } from "@/lib/share";
import { splitStory } from "@/lib/teaser";
import { ChabadVideo } from "./ChabadVideo";
import { Flourish } from "./Flourish";
import { Player } from "./Player";
import { RichText } from "./RichText";
import { YouTube } from "./YouTube";

export function ListeningRoom({ content }: { content: SiteContent }) {
  const { siteName, banner, hero, niggunim, numerals, closing, tagline } = content;
  const links = content.links.filter((l) => l.kind === "share" || l.url);

  const darkBanner = banner.enabled && offersDark(content.background, content.darkMode) ? banner.darkImageUrl : "";

  // One audio element serves every niggun, so two can never play at once.
  const audio = useRef<HTMLAudioElement>(null);
  const loaded = useRef<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [places, setPlaces] = useState<Record<string, number>>({});
  const [lengths, setLengths] = useState<Record<string, number>>({});
  const [loop, setLoop] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);

  // Every player is on show from the start, so look up each recording's length straight away.
  useEffect(() => {
    const probes = niggunim.filter((n) => n.audioUrl).map((n) => {
      const probe = new Audio();
      probe.preload = "metadata";
      probe.onloadedmetadata = () => setLengths((all) => ({ ...all, [n.id]: probe.duration }));
      probe.src = n.audioUrl;
      return probe;
    });
    return () => probes.forEach((probe) => { probe.onloadedmetadata = null; probe.removeAttribute("src"); });
  }, [niggunim]);

  function toggle(item: Niggun) {
    const el = audio.current;
    if (!el) return;
    if (current === item.id && playing) return el.pause();
    if (loaded.current !== item.id || failed === item.id) {
      const leaving = loaded.current;
      if (leaving) setPlaces((all) => ({ ...all, [leaving]: el.currentTime }));
      loaded.current = item.id;
      el.src = item.audioUrl;
      setCurrent(item.id);
      setTime(places[item.id] ?? 0);
      setFailed(null);
    }
    setVideo(null);
    el.play().catch((error: DOMException) => {
      if (error.name !== "AbortError") setPlaying(false);
    });
  }

  function seek(item: Niggun, seconds: number) {
    if (current === item.id && audio.current) {
      audio.current.currentTime = seconds;
      setTime(seconds);
    } else {
      setPlaces((all) => ({ ...all, [item.id]: seconds }));
    }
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
          const id = loaded.current ?? "";
          setLengths((all) => ({ ...all, [id]: el.duration }));
          if (places[id]) el.currentTime = places[id];
        }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={(e) => { setPlaying(false); e.currentTarget.currentTime = 0; }}
        onError={() => { setPlaying(false); setFailed(loaded.current); }}
      />

      {banner.enabled && banner.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={banner.imageUrl} alt={banner.alt} loading={darkBanner ? "lazy" : undefined} className={`max-h-[420px] w-full object-cover ${darkBanner ? "when-light" : ""}`} />
      )}
      {darkBanner && (
        // Lazy, so each visitor only downloads the banner they see.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={darkBanner} alt={banner.alt} loading="lazy" className="when-dark max-h-[420px] w-full object-cover" />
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
              playing={current === item.id && playing}
              watching={video === item.id}
              onWatch={() => { audio.current?.pause(); setVideo(item.id); }}
              player={
                item.audioUrl ? (
                  <Player
                    id={item.id}
                    title={item.title}
                    audioUrl={item.audioUrl}
                    allowDownload={item.allowDownload}
                    playing={current === item.id && playing}
                    time={current === item.id ? time : (places[item.id] ?? 0)}
                    duration={lengths[item.id] ?? NaN}
                    loop={loop}
                    muted={muted}
                    error={failed === item.id}
                    onToggle={() => toggle(item)}
                    onSeek={(s) => seek(item, s)}
                    onLoop={() => setLoop(!loop)}
                    onMute={() => setMuted(!muted)}
                  />
                ) : null
              }
            />
          ))}
        </ol>
      </div>

      {(links.length > 0 || closing.title || closing.text || tagline) && (
        <footer className="border-t border-gold bg-vellum text-center">
          {(closing.title || closing.text) && (
            <div className={`mx-auto max-w-[680px] px-5 pt-10 sm:pt-12 ${links.length ? "pb-2" : "pb-10"}`}>
              {closing.title && <h2 className="font-serif text-[30px] leading-tight font-semibold text-balance sm:text-[36px]">{closing.title}</h2>}
              {closing.text && <p className="mt-3 text-[15px] leading-relaxed text-pretty whitespace-pre-line sm:text-base">{closing.text}</p>}
            </div>
          )}
          {links.length > 0 && <BottomRow links={links} title={hero.title} />}
          {tagline && (
            <p className={`px-5 py-4 font-serif text-[17px] italic ${links.length || closing.title || closing.text ? "border-t border-rule" : ""}`}>{tagline}</p>
          )}
        </footer>
      )}
    </main>
  );
}

type RowProps = {
  item: Niggun;
  number: string;
  playing: boolean;
  watching: boolean;
  player: React.ReactNode;
  onWatch: () => void;
};

function Row({ item, number, playing, watching, player, onWatch }: RowProps) {
  const [more, setMore] = useState(false);
  const { teaser, rest } = splitStory(storyBlocks(item));
  const tags = item.tags.filter((t) => t.value);
  const visual = item.chabadVideo || item.youtubeUrl || item.imageUrl;
  const row = useRef<HTMLLIElement>(null);

  // A shared link ends in this niggun's id: open it and bring it into view.
  useEffect(() => {
    if (window.location.hash !== `#${item.id}`) return;
    setMore(true);
    row.current?.scrollIntoView({ block: "start" });
  }, [item.id]);

  // On phones the button sits below everything it opened, so closing brings the niggun back into view.
  function toggleOnPhone() {
    setMore(!more);
    if (more) setTimeout(() => row.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 450);
  }

  return (
    <li
      ref={row}
      id={item.id}
      className="row px-4 py-9 sm:px-6 sm:py-11"
      style={{ "--accent": item.color } as React.CSSProperties}
      data-open={more || undefined}
      data-lit={playing || watching || undefined}
    >
      <h2 className="font-serif text-[29px] leading-tight font-semibold text-balance sm:text-[34px]">{number}. {item.title}</h2>
      {item.hook && <p className="mt-1.5 max-w-[68ch] text-[15px] leading-relaxed text-pretty sm:text-base">{item.hook}</p>}

      <div className={`mt-6 grid ${visual ? "md:grid-cols-2 md:gap-9" : ""}`}>
        {item.chabadVideo ? (
          <ChabadVideo video={item.chabadVideo} title={item.title} active={watching} onPlay={onWatch} />
        ) : item.youtubeUrl ? (
          <YouTube embedUrl={item.youtubeUrl} title={item.title} active={watching} onPlay={onWatch} />
        ) : item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt={item.imageAlt} loading="lazy" className="mx-auto block max-h-[460px] max-w-full rounded-sm" />
        ) : null}
        <div className="aside min-w-0" id={`${item.id}-aside`}>
        <div className={visual ? "pt-6 md:pt-0" : ""}>
          {player}
          {teaser.length > 0 && <div className={`max-w-[68ch] text-[15px] leading-[1.65] ${player ? "mt-4" : ""}`}><RichText blocks={teaser} /></div>}
          {(rest.length > 0 || tags.length > 0) && (
            <button
              type="button"
              onClick={() => setMore(!more)}
              aria-expanded={more}
              aria-controls={`${item.id}-more`}
              aria-label={`${more ? "Read less" : "Read more"} about ${item.title}`}
              className="mt-1 hidden min-h-11 items-center gap-1.5 text-[15px] font-medium underline decoration-(--accent) decoration-2 underline-offset-[6px] md:inline-flex"
            >
              {more ? "Read less" : "Read more"}
              <ChevronDown aria-hidden="true" strokeWidth={1.6} className={`size-5 transition-transform duration-400 ${more ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>
        </div>
      </div>

      <div className="fold" id={`${item.id}-more`} inert={!more}>
        <div>
          <div className="mt-3 md:mt-6 md:border-t md:border-rule md:pt-6">
            {rest.length > 0 && (
              <div className="max-w-[75ch] text-[15px] leading-[1.65]"><RichText blocks={rest} /></div>
            )}
            {tags.length > 0 && (
              <dl className={`flex flex-wrap gap-2 text-[13px] ${rest.length ? "mt-6" : ""}`}>
                {tags.map((t, i) => (
                  <div key={i} className="rounded-2xl bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] px-3 py-1">
                    {t.label && <dt className="inline">{t.label}: </dt>}
                    <dd className="inline">{t.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </div>

      {(player || teaser.length > 0 || tags.length > 0) && (
        <button
          type="button"
          onClick={toggleOnPhone}
          aria-expanded={more}
          aria-controls={`${item.id}-aside ${item.id}-more`}
          aria-label={`${more ? "Less" : "More"} about ${item.title}`}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-sm border border-(--accent) text-[15px] font-medium md:hidden"
        >
          {more ? "Less" : "More"}
          <ChevronDown aria-hidden="true" strokeWidth={1.6} className={`size-5 transition-transform duration-400 ${more ? "rotate-180" : ""}`} />
        </button>
      )}
    </li>
  );
}

function BottomRow({ links, title }: { links: BottomLink[]; title: string }) {
  const [note, setNote] = useState("");

  async function share(link: BottomLink) {
    const result = await shareLink(title, new URL(link.url || "/", window.location.href).href);
    setNote(result);
    if (result === "Link copied") setTimeout(() => setNote(""), 3000);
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
