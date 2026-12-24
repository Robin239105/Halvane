"use client";
import type { CardProduct } from "@/lib/catalog";
import { photosIn } from "@/lib/colors";
import { cx, money } from "@/lib/format";
import { useHydrated, useShop } from "@/lib/store";
import { Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export function WishButton({ id, name, className }: { id: number; name: string; className?: string }) {
  const on = useShop((s) => s.wishlist.includes(id)) && useHydrated();
  const toggle = useShop((s) => s.toggleWish);
  return (
    <button type="button" aria-pressed={on} aria-label={`Save ${name}`} onClick={() => toggle(id)} className={cx("grid size-11 place-items-center rounded-full text-ink bg-white/70 transition-colors hover:text-lacquer", on && "text-lacquer", className)}>
      <Heart className="size-5" strokeWidth={1.8} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

/** `color` fixes the colour shown, for a shop filtered by colour. Otherwise the dots change it. */
export function ProductCard({ p, color: fixed, priority, sizes = "(min-width: 1024px) 24vw, (min-width: 640px) 33vw, 50vw" }: { p: CardProduct; color?: string; priority?: boolean; sizes?: string }) {
  const [picked, setPicked] = useState<string>();
  const color = picked ?? (fixed && p.colors.some((c) => c.name === fixed) ? fixed : p.colors[0]?.name);
  const [a, b] = photosIn(p.images, color);
  const many = p.colors.length > 1;
  return (
    <article className="group relative">
      <div className="relative aspect-3/4 overflow-hidden bg-mist">
        {a && <Image key={a.url} src={a.url} alt={a.alt} fill sizes={sizes} preload={priority} className={cx("object-cover", picked && "wash")} />}
        {b && <Image src={b.url} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-500 group-has-[a:focus-visible]:opacity-100 group-has-[a:hover]:opacity-100" />}
        <Link href={`/product/${p.slug}${color && color !== p.colors[0]?.name ? `?color=${encodeURIComponent(color)}` : ""}`} className="absolute inset-0 z-1" aria-label={`${p.name}, ${money(p.priceCents)}`} />
        <WishButton id={p.id} name={p.name} className="absolute top-2 right-2 z-2" />
        {!p.inStock && <span className="absolute top-3 left-3 rounded-sm bg-ink px-2 py-1 text-xs font-semibold text-white">Sold out</span>}
      </div>
      <div className="flex items-start justify-between gap-3 px-0.5 pt-3">
        <h3 className="leading-snug font-medium">{p.name}</h3>
        <Price cents={p.priceCents} was={p.compareAtCents} />
      </div>
      {many ? (
        <div role="group" aria-label={`Colours of ${p.name}`} className="-ml-1 flex items-center">
          {p.colors.map((c) => <button key={c.name} type="button" aria-label={c.name} aria-pressed={c.name === color} onClick={() => setPicked(c.name)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setPicked(c.name); }} className="group/dot grid size-8 place-items-center"><span className="size-5 rounded-full border border-ink/25 ring-offset-2 ring-offset-paper group-aria-pressed/dot:ring-[1.5px] group-aria-pressed/dot:ring-ink" style={{ background: c.hex }} /></button>)}
          <span className="ml-1.5 truncate text-sm text-soft">{color}</span>
        </div>
      ) : <p className="px-0.5 text-sm text-soft">{color}</p>}
    </article>
  );
}

export function Price({ cents, was, className }: { cents: number; was?: number | null; className?: string }) {
  const sale = was && was > cents;
  return (
    <p className={cx("shrink-0 font-medium tabular-nums", className)}>
      {sale && <s className="mr-1.5 font-normal text-soft"><span className="sr-only">Was </span>{money(was)}</s>}
      <span className={sale ? "text-lacquer" : undefined}>{money(cents)}</span>
    </p>
  );
}
