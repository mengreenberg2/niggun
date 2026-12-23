"use client";

import { upload } from "@vercel/blob/client";
import { Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { StorageMode } from "@/lib/store";
import { UPLOADS, type UploadKind } from "@/lib/uploads";

type Props = {
  kind: UploadKind;
  label: string;
  value: string;
  storage: StorageMode;
  onChange: (url: string) => void;
  onBusy: (busy: boolean) => void;
};

/** Upload a file, or paste its web address. */
export function MediaField({ kind, label, value, storage, onChange, onBusy }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const rules = UPLOADS[kind];

  async function send(file: File) {
    setError("");
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!rules.extensions.includes(ext) || file.size > rules.maxBytes) {
      setError(`Please choose ${rules.hint}.`);
      return;
    }
    setProgress(0);
    onBusy(true);
    try {
      if (storage === "blob") {
        const safe = file.name.slice(0, -ext.length).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || kind;
        const blob = await upload(`${kind}/${safe}${ext}`, file, {
          access: "public",
          handleUploadUrl: "/api/admin/upload",
          contentType: kind === "audio" ? "audio/mpeg" : file.type || undefined,
          multipart: file.size > 20 * 1024 * 1024,
          onUploadProgress: (e) => setProgress(e.percentage),
        });
        onChange(blob.url);
      } else {
        const res = await fetch(`/api/admin/upload?name=${encodeURIComponent(file.name)}`, { method: "PUT", body: file });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        onChange(data.url);
      }
    } catch (e) {
      console.error(e);
      setError("The upload didn’t finish. Check that you’re still signed in and that the Blob store is Public, then try again.");
    }
    setProgress(null);
    onBusy(false);
  }

  return (
    <div>
      <label htmlFor={id} className="text-[13px] text-ink-soft">{label}</label>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <input id={id} type="text" inputMode="url" value={value} onChange={(e) => onChange(e.target.value.trim())}
          placeholder="Paste a web address" spellCheck={false} className="field min-h-10 min-w-0 flex-1 basis-52 text-[14px]" />
        <button type="button" className="btn" disabled={progress !== null || storage === "none"} onClick={() => input.current?.click()}>
          <Upload className="size-4" strokeWidth={1.5} />
          {progress === null ? "Upload" : progress > 0 ? `Uploading ${Math.round(progress)}%` : "Uploading…"}
        </button>
      </div>
      <input ref={input} type="file" hidden accept={rules.extensions.join(",")} aria-label={`${label} file`}
        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void send(file); }} />
      {error && <p role="alert" className="mt-2 text-sm text-[#8a3324]">{error}</p>}
    </div>
  );
}
