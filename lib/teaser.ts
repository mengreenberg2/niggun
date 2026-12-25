import type { Block, Run } from "./richtext";

const SHORT = 240;

/** Where to stop a long paragraph: after a sentence, near SHORT letters in. 0 means don't split. */
function cutPoint(text: string): number {
  if (text.length <= SHORT + 60) return 0;
  let cut = 0;
  for (const match of text.matchAll(/[.!?…]["”’')\]]*\s+/g)) {
    const end = match.index + match[0].length;
    // Skip the dots in "R. Aharon" or "Dr. Cohen".
    if (/(^|\s)\p{L}{1,2}\.\s+$/u.test(text.slice(0, end))) continue;
    if (cut && end > SHORT) break;
    cut = end;
  }
  return cut >= text.length ? 0 : cut;
}

function splitRuns(runs: Run[], at: number): [Run[], Run[]] {
  const before: Run[] = [];
  const after: Run[] = [];
  let seen = 0;
  for (const run of runs) {
    const here = Math.max(0, Math.min(run.text.length, at - seen));
    if (here > 0) before.push({ ...run, text: run.text.slice(0, here) });
    if (here < run.text.length) after.push({ ...run, text: run.text.slice(here) });
    seen += run.text.length;
  }
  return [before, after];
}

/**
 * Splits a story into the part everyone sees and the part behind "Read more".
 * It only ever breaks between sentences or paragraphs, so nothing is repeated or cut mid-thought.
 */
export function splitStory(blocks: Block[]): { teaser: Block[]; rest: Block[] } {
  // An opening heading stays together with what follows it.
  let i = 0;
  while (blocks[i]?.kind === "h" && i < blocks.length - 1) i++;
  const first = blocks[i];
  if (!first) return { teaser: [], rest: [] };
  const lead = blocks.slice(0, i);
  const others = blocks.slice(i + 1);
  if (first.kind === "p") {
    const cut = cutPoint(first.runs.map((r) => r.text).join(""));
    if (cut) {
      const [a, b] = splitRuns(first.runs, cut);
      return { teaser: [...lead, { kind: "p", runs: a }], rest: [{ kind: "p", runs: b }, ...others] };
    }
  }
  return { teaser: [...lead, first], rest: others };
}
