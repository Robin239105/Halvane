import type { ReactNode } from "react";
import { FitTitle } from "./fit-title";
import { Spread, type Tile } from "./spread";

/** Every page opens the same way: photos with the title across their foot, or the title alone on pages for getting something done. */
export function PageHead({ title, tiles = [], children }: { title: string; tiles?: Tile[]; children?: ReactNode }) {
  const text = children && <div className="max-w-[56ch] text-lg text-soft">{children}</div>;
  if (tiles.length) return <header className="pb-10 md:pb-14"><Spread as="h1" title={title} tiles={tiles} size="short" first>{text}</Spread></header>;
  return <header className="shell grid gap-7 pt-10 pb-10 md:pt-14 md:pb-14"><div className="@container"><FitTitle as="h1" cap="max(3.2rem, 11cqw)">{title}</FitTitle></div>{text}</header>;
}
