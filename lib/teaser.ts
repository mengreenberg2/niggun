const SHORT = 240;

/**
 * Splits a story into the part everyone sees and the part behind "Read more".
 * It only ever breaks between sentences or paragraphs, so nothing is repeated or cut mid-thought.
 */
export function splitStory(story: string): { teaser: string; rest: string[] } {
  const paragraphs = story.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const [first = "", ...others] = paragraphs;
  if (first.length <= SHORT + 60) return { teaser: first, rest: others };

  let cut = 0;
  for (const match of first.matchAll(/[.!?…]["”’')\]]*\s+/g)) {
    const end = match.index + match[0].length;
    // Skip the dots in "R. Aharon" or "Dr. Cohen".
    if (/(^|\s)\p{L}{1,2}\.\s+$/u.test(first.slice(0, end))) continue;
    if (cut && end > SHORT) break;
    cut = end;
  }
  if (!cut) return { teaser: first, rest: others };
  return { teaser: first.slice(0, cut).trim(), rest: [first.slice(cut).trim(), ...others].filter(Boolean) };
}
