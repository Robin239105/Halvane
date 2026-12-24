"use client";
import type { CardProduct } from "@/lib/catalog";
import Link from "next/link";
import { useRef } from "react";
import { ProductCard } from "./product-card";

/**
 * New pieces that glide sideways while the page holds still, see .run in globals.css.
 * On touch screens, with reduced motion and in browsers without scroll timelines it is a plain swipeable row.
 */
export function Run({ title, href, products }: { title: string; href: string; products: CardProduct[] }) {
  const ref = useRef<HTMLElement>(null);
  /** While pinned, a card reached by keyboard may be off to the side: move the page to the point where it shows. */
  const follow = (e: React.FocusEvent<HTMLLIElement>, i: number) => {
    const el = ref.current!;
    if (!e.target.matches(":focus-visible") || el.offsetHeight < innerHeight * 1.5) return;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * (i / products.length), behavior: "instant" });
  };
  return (
    <section ref={ref} aria-labelledby="new-h" className="run">
      <div className="run-pin">
        <div className="shell flex items-baseline justify-between gap-6"><h2 id="new-h" className="display text-[clamp(2.6rem,6vw,6rem)]">{title}</h2><Link href={href} className="shrink-0 text-lg font-medium underline underline-offset-4 hover:text-lacquer">Shop all</Link></div>
        <div className="run-window no-scrollbar">
          <ul className="run-track">
            {products.map((p, i) => <li key={p.id} onFocus={(e) => follow(e, i)} className="run-card"><ProductCard p={p} sizes="(min-width: 1024px) 26vw, 70vw" /></li>)}
            <li onFocus={(e) => follow(e, products.length)} className="run-card"><Link href={href} className="on-dark display grid aspect-3/4 content-end bg-ink p-6 text-[clamp(2rem,3.4vw,3.4rem)] text-white hover:text-dusk">See the whole collection</Link></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
