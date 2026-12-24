type Block = { kind: "h" | "p"; text: string } | { kind: "ul"; items: string[] };

function parse(body: string) {
  const blocks: Block[] = [];
  for (const line of body.split("\n").map((l) => l.trim())) {
    if (!line) continue;
    const last = blocks.at(-1);
    if (line.startsWith("## ")) blocks.push({ kind: "h", text: line.slice(3) });
    else if (!line.startsWith("- ")) blocks.push({ kind: "p", text: line });
    else if (last?.kind === "ul") last.items.push(line.slice(2));
    else blocks.push({ kind: "ul", items: [line.slice(2)] });
  }
  return blocks;
}

/** Renders the plain-text body format shared by journal posts and policy pages: "## " heading, "- " list item, any other line a paragraph. */
export function Prose({ body }: { body: string }) {
  return (
    <div className="grid max-w-[68ch] content-start gap-4 text-lg leading-relaxed">
      {parse(body).map((b, i) => b.kind === "ul" ? <ul key={i} className="grid list-disc gap-2 pl-6 marker:text-lacquer">{b.items.map((t, j) => <li key={j}>{t}</li>)}</ul>
        : b.kind === "h" ? <h2 key={i} className="display mt-7 text-3xl">{b.text}</h2>
        : <p key={i}>{b.text}</p>)}
    </div>
  );
}
