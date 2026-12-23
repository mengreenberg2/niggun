"use client";

import { useLayoutEffect, useRef } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  /** Allows line breaks. Without it, Enter is ignored. */
  multiline?: boolean;
};

/** Text you edit in place. It grows with its contents, like the page itself. */
export function Field({ label, value, onChange, className = "", placeholder, multiline }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "0";
      el.style.height = `${el.scrollHeight + 1}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label={label}
      value={value}
      placeholder={placeholder ?? label}
      className={`field block ${className}`}
      onKeyDown={(e) => { if (!multiline && e.key === "Enter") e.preventDefault(); }}
      onChange={(e) => onChange(multiline ? e.target.value : e.target.value.replace(/\s*\n\s*/g, " "))}
    />
  );
}
