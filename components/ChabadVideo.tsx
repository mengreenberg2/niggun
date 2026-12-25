"use client";

import { useEffect, useRef, useState } from "react";
import { chabadEmbedUrl } from "@/lib/video";

type Props = { video: string; title: string; active: boolean; onPlay: () => void };

/**
 * Chabad.org's player. It doesn't announce when it starts, so a click inside it counts as
 * playing, and it is stopped by loading it afresh when something else starts.
 */
export function ChabadVideo({ video, title, active, onPlay }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const report = useRef(onPlay);
  const was = useRef(active);
  const [round, setRound] = useState(0);
  useEffect(() => { report.current = onPlay; });

  useEffect(() => {
    const check = () => setTimeout(() => { if (frame.current && document.activeElement === frame.current) report.current(); });
    window.addEventListener("blur", check);
    return () => window.removeEventListener("blur", check);
  }, []);

  useEffect(() => {
    if (was.current && !active) setRound((n) => n + 1);
    was.current = active;
  }, [active]);

  return (
    <div>
      <iframe
        key={round}
        ref={frame}
        src={chabadEmbedUrl(video)}
        title={`Video: ${title}`}
        loading="lazy"
        className="block aspect-video w-full rounded-sm border-0 bg-[#1e222a]"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
      />
      <p className="mt-2 text-[13px] text-ink-soft">
        Browse more videos on{" "}
        <a href="https://www.chabad.org/video" target="_blank" rel="noopener" className="underline decoration-(--accent) underline-offset-4">Chabad.org/Video</a>
      </p>
    </div>
  );
}
