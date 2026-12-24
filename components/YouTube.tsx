"use client";

import { useEffect, useRef, useState } from "react";

const HOST = "https://www.youtube-nocookie.com";
const PLAYING = 1;

type Props = { embedUrl: string; title: string; active: boolean; onPlay: () => void };

/** The video player. It reports when it starts, and pauses when something else is playing. */
export function YouTube({ embedUrl, title, active, onPlay }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const report = useRef(onPlay);
  const state = useRef(-1);
  const heard = useRef(false);
  const retry = useRef<ReturnType<typeof setInterval>>(undefined);
  // The address is added once the page is live, so the load below is never missed.
  const [src, setSrc] = useState<string>();
  useEffect(() => setSrc(`${embedUrl}?enablejsapi=1&rel=0&playsinline=1`), [embedUrl]);
  useEffect(() => { report.current = onPlay; });

  const send = (message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), HOST);

  useEffect(() => {
    function hear(event: MessageEvent) {
      if (event.origin !== HOST || event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;
      heard.current = true;
      try {
        const data = JSON.parse(event.data);
        const next = data.event === "onStateChange" ? data.info : data.info?.playerState;
        if (typeof next !== "number") return;
        if (next === PLAYING && state.current !== PLAYING) report.current();
        state.current = next;
      } catch { /* not a player message */ }
    }
    window.addEventListener("message", hear);
    return () => {
      window.removeEventListener("message", hear);
      clearInterval(retry.current);
    };
  }, []);

  useEffect(() => {
    if (!active) send({ event: "command", func: "pauseVideo", args: [] });
  }, [active]);

  // The player may need a moment before it listens, so introduce ourselves until it answers.
  function connect() {
    if (!src) return;
    let tries = 0;
    heard.current = false;
    clearInterval(retry.current);
    const hello = () => {
      if (heard.current || tries++ > 40) return clearInterval(retry.current);
      send({ event: "listening", id: title, channel: "widget" });
      send({ event: "command", func: "addEventListener", args: ["onStateChange"], id: title, channel: "widget" });
    };
    retry.current = setInterval(hello, 500);
    hello();
  }

  return (
    <iframe
      ref={frame}
      src={src}
      title={`Video: ${title}`}
      loading="lazy"
      onLoad={connect}
      className="block aspect-video w-full rounded-sm border-0 bg-[#1e222a]"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}
