/** A pen stroke, thick in the middle and fine at both ends. */
export function Flourish() {
  return (
    <svg viewBox="0 0 220 36" className="mx-auto h-8 w-[210px] text-ink-soft" fill="currentColor" aria-hidden="true">
      <path d="M2 19 C38 35 74 31 112 19 C150 7 186 2 218 15 C184 4.6 151 10.4 113 21.4 C75 33 36 36.6 2 19Z" />
      <path d="M30 14 C30 25 56 27 92 19.5 C57 28.8 27 27 30 14Z" className="text-gold" />
      <path d="M190 19 C190 9 164 7 130 15 C163 5 193 7 190 19Z" className="text-gold" />
    </svg>
  );
}
