import type { Block, Run } from "@/lib/richtext";

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((run, i) => {
    let node: React.ReactNode = run.text;
    if (run.u) node = <u>{node}</u>;
    if (run.i) node = <em>{node}</em>;
    if (run.b) node = <strong>{node}</strong>;
    if (run.href) node = <a href={run.href} target="_blank" rel="noopener">{node}</a>;
    return <span key={i}>{node}</span>;
  });
}

export function RichText({ blocks }: { blocks: Block[] }) {
  return (
    <div className="story">
      {blocks.map((block, i) => {
        if ("items" in block) {
          const List = block.kind;
          return <List key={i}>{block.items.map((runs, n) => <li key={n}><Runs runs={runs} /></li>)}</List>;
        }
        if (block.kind === "h") return <h3 key={i}><Runs runs={block.runs} /></h3>;
        if (block.kind === "quote") return <blockquote key={i}><Runs runs={block.runs} /></blockquote>;
        return <p key={i}><Runs runs={block.runs} /></p>;
      })}
    </div>
  );
}
