import { Download, Pause, Play, Repeat, Share2, Volume2, VolumeX } from "lucide-react";
import { useMemo, useState } from "react";
import { downloadLink, shareLink } from "@/lib/share";

export function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  const s = Math.floor(seconds);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** A steady, decorative wave: each niggun always gets the same shape. */
function waveFor(id: string): number[] {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Array.from({ length: 56 }, (_, i) => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9;
    const noise = ((h >>> 0) % 1000) / 1000;
    const swell = 0.45 + 0.3 * Math.sin(i / 4.1) + 0.25 * Math.sin(i / 9.7 + (h % 3));
    return Math.round(14 + 62 * Math.max(0.05, swell) * (0.35 + 0.65 * noise));
  });
}

type Props = {
  id: string;
  title: string;
  audioUrl: string;
  allowDownload: boolean;
  playing: boolean;
  time: number;
  duration: number;
  loop: boolean;
  muted: boolean;
  error: boolean;
  onToggle: () => void;
  onSeek: (seconds: number) => void;
  onLoop: () => void;
  onMute: () => void;
};

export function Player({ id, title, audioUrl, allowDownload, playing, time, duration, loop, muted, error, onToggle, onSeek, onLoop, onMute }: Props) {
  const bars = useMemo(() => waveFor(id), [id]);
  const [note, setNote] = useState("");

  async function share() {
    const result = await shareLink(title, `${window.location.origin}${window.location.pathname}#${id}`);
    setNote(result);
    if (result === "Link copied") setTimeout(() => setNote(""), 3000);
  }

  const action = "inline-flex min-h-11 items-center gap-2 text-[14px] decoration-(--accent) underline-offset-[5px] hover:underline";
  const ready = Number.isFinite(duration) && duration > 0;
  const at = ready ? Math.min(1, time / duration) : 0;

  return (
    <div>
      <div className="flex items-start gap-4 sm:gap-5">
        <button
          type="button"
          onClick={onToggle}
          aria-label={`${playing ? "Pause" : "Play"} ${title}`}
          className="flex size-14 flex-none items-center justify-center rounded-full bg-(--accent) text-white transition-transform hover:scale-[1.04]"
        >
          {playing ? <Pause className="size-6" fill="currentColor" strokeWidth={0} /> : <Play className="ml-1 size-6" fill="currentColor" strokeWidth={0} />}
        </button>
        <div className="min-w-0 flex-1">
          <input
            type="range"
            className="scrub"
            style={{ "--at": `${at * 100}%` } as React.CSSProperties}
            min={0}
            max={ready ? duration : 1}
            step={0.1}
            value={ready ? Math.min(time, duration) : 0}
            disabled={!ready}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label={`Position in ${title}`}
            aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          />
          <div className="wave" data-playing={playing || undefined} aria-hidden="true">
            {bars.map((height, i) => (
              <span
                key={i}
                data-played={i / bars.length < at || undefined}
                style={{ height: `${height}%`, animationDelay: `${-((i * 0.37) % 1.5)}s` }}
              />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[13px] tabular-nums text-ink-soft">
              {clock(time)} / {clock(duration)}
            </span>
            <span className="-mr-2 flex">
              <button type="button" onClick={onLoop} aria-pressed={loop} aria-label="Repeat" title={loop ? "Repeat is on" : "Repeat"}
                className={`relative flex size-11 items-center justify-center ${loop ? "text-ink" : "text-ink-soft"}`}>
                <Repeat className="size-[18px]" strokeWidth={loop ? 2.2 : 1.5} />
                {loop && <span className="absolute bottom-1.5 size-1 rounded-full bg-(--accent)" />}
              </button>
              <button type="button" onClick={onMute} aria-pressed={muted} aria-label="Mute" title={muted ? "Sound is off" : "Mute"}
                className="flex size-11 items-center justify-center text-ink-soft">
                {muted ? <VolumeX className="size-[18px]" strokeWidth={1.5} /> : <Volume2 className="size-[18px]" strokeWidth={1.5} />}
              </button>
            </span>
          </div>
        </div>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-6">
        <button type="button" className={action} onClick={share} aria-label={`Share ${title}`}>
          <Share2 className="size-[17px]" strokeWidth={1.6} />Share
        </button>
        {allowDownload && (
          <a className={action} {...downloadLink(audioUrl, title)} rel="noopener" aria-label={`Download ${title}`}>
            <Download className="size-[17px]" strokeWidth={1.6} />Download
          </a>
        )}
        <span role="status" className="text-[13px] break-all text-ink-soft">{note}</span>
      </div>
      {error && <p role="alert" className="mt-2 text-sm">This recording couldn’t be loaded. Please try again in a moment.</p>}
    </div>
  );
}
