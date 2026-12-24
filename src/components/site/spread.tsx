import { cx } from "@/lib/format";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Film } from "./film";
import { FitTitle } from "./fit-title";

export type Tile = { film?: string; image?: string; alt?: string; href?: string; label?: string; sub?: string; focus?: string };

/** The house layout, taken from the home page films: tall photos edge to edge with the title lying half across their foot. */
export function Spread({ title, as = "h2", id, tiles, size = "tall", first, cap, children }: { title: string; as?: "h1" | "h2"; id?: string; tiles: Tile[]; size?: "tall" | "short"; first?: boolean; cap?: string; children?: ReactNode }) {
  const t = tiles.filter((x) => x.film || x.image).slice(0, 4), n = t.length;
  const cols = ["", "", "md:grid-cols-2", "md:grid-cols-3", "md:grid-cols-4"][n];
  return (
    <>
      {n > 0 && <ul className={cx("grid auto-rows-fr overflow-hidden", n > 1 ? "grid-cols-2" : "grid-cols-1", cols, size === "tall" ? cx(n > 2 ? "h-[128vw]" : "h-[112vw]", "max-h-[86svh] md:h-[min(82svh,60rem)] md:max-h-none") : "h-[88vw] max-h-[62svh] md:h-[min(58svh,40rem)] md:max-h-none")}>
        {t.map((x, i) => {
          const body = <>
            {x.film ? <Film name={x.film} focus={x.focus} eager={first} className="transition-transform duration-[1.2s] ease-brand group-hover:scale-104" />
              : <Image src={x.image!} alt={x.alt ?? ""} fill preload={first && i < 2} sizes={n === 1 ? "100vw" : `(min-width: 768px) ${Math.ceil(100 / n)}vw, 50vw`} style={x.focus ? { objectPosition: `50% ${x.focus}` } : undefined} className="object-cover object-[50%_22%] transition-transform duration-[1.2s] ease-brand group-hover:scale-104" />}
            {x.label && <span className={cx("absolute top-0 left-0 max-w-[88%] bg-paper px-2.5 py-1.5 text-[0.95rem] leading-tight font-medium text-ink group-hover:text-lacquer md:px-4 md:py-2.5 md:text-lg", size === "short" && "max-md:sr-only")}>{x.label}{x.sub && <span className={cx("block text-[0.95rem] font-normal text-soft tabular-nums", n > 2 && "max-md:hidden")}>{x.sub}</span>}</span>}
          </>;
          return <li key={i} className={cx("relative overflow-hidden bg-mist", n === 3 && i === 0 && "max-md:col-span-2")}>{x.href ? <Link href={x.href} className="group absolute inset-0 -outline-offset-4!">{body}</Link> : <div className="absolute inset-0">{body}</div>}</li>;
        })}
      </ul>}
      <div className="shell"><div className="pointer-events-none relative z-1 @container"><FitTitle as={as} id={id} cap={cap ?? (size === "tall" ? "19cqw" : "15cqw")} className={n ? "fit-title-over" : undefined}>{title}</FitTitle></div>
        {children && <div className="pt-7 md:pt-10">{children}</div>}
      </div>
    </>
  );
}
