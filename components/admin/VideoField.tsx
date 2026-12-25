"use client";

import { useId, useState } from "react";
import { readVideo, showVideo, type VideoRef } from "@/lib/video";

type Props = { value: VideoRef; onChange: (video: VideoRef) => void };

/** One box for a YouTube link, a Chabad.org video, or either site's embed code. */
export function VideoField({ value, onChange }: Props) {
  const id = useId();
  const [text, setText] = useState(() => showVideo(value));
  const found = readVideo(text);

  function change(next: string) {
    setText(next);
    // Something unreadable is passed along as it is, so saving points it out.
    onChange(readVideo(next) ?? { youtubeUrl: next.trim().slice(0, 500), chabadVideo: "" });
  }

  return (
    <div>
      <label htmlFor={id} className="text-[13px] text-ink-soft">Video (optional), shown on the left</label>
      <input id={id} className="field mt-1 min-h-10 text-[14px]" spellCheck={false} autoComplete="off" value={text} aria-invalid={!found}
        placeholder="Paste a YouTube link or Chabad.org embed code"
        onChange={(e) => change(e.target.value)} onBlur={() => { if (found) setText(showVideo(found)); }} />
      {!found && <p role="alert" className="mt-2 text-sm text-alert">That doesn’t look like a YouTube or Chabad.org video.</p>}
      {found?.chabadVideo && <p className="mt-2 text-[13px]">Chabad.org video found.</p>}
      {found?.youtubeUrl && <p className="mt-2 text-[13px]">YouTube video found.</p>}
    </div>
  );
}
