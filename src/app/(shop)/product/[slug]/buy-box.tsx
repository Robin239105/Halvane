"use client";
import { Button, buttonClass } from "@/components/ui";
import { Price, WishButton } from "@/components/site/product-card";
import type { CardProduct } from "@/lib/catalog";
import { isShownIn, photosIn } from "@/lib/colors";
import { cx } from "@/lib/format";
import { DEFAULT_BODY, recommendSize } from "@/lib/garment";
import { useHydrated, useShop } from "@/lib/store";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useColor } from "./color";

export function BuyBox({ p }: { p: CardProduct }) {
  const hydrated = useHydrated();
  const { addToBag, body, shape } = useShop();
  const [color, setColor] = useColor();
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 ? p.sizes[0] : null);
  const [ask, setAsk] = useState(false);
  const [added, setAdded] = useState(false);
  const variant = p.variants.find((v) => v.color === color && v.size === size);
  // Only claim a size when the piece is cut for the figure they set up in the fitting room.
  const measured = (Object.keys(body) as (keyof typeof body)[]).some((k) => body[k] !== DEFAULT_BODY[shape][k]);
  const mine = hydrated && measured && p.garment && (p.gender === "unisex" || p.gender === shape) ? recommendSize(body, shape, p.garment.type, p.sizes) : null;
  const add = () => {
    if (!variant) { setAsk(true); document.getElementById("size-group")?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    addToBag({ variantId: variant.id, productId: p.id, slug: p.slug, name: p.name, size: variant.size, color: variant.color, image: photosIn(p.images, variant.color)[0]?.url ?? "", priceCents: p.priceCents, qty: 1 });
    setAdded(true); setTimeout(() => setAdded(false), 2200);
  };
  const tryHref = `/fitting-room?${new URLSearchParams({ add: p.slug, ...(size && { size }), ...(color && { color }) })}`;
  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4"><Price cents={p.priceCents} was={p.compareAtCents} className="text-2xl" /><WishButton id={p.id} name={p.name} className="border border-line" /></div>
      <fieldset>
        <legend className="mb-2.5"><b>Colour</b> <span className="text-soft" aria-live="polite">{color}</span></legend>
        <div className="flex flex-wrap gap-2">
          {p.colors.map((c) => {
            const photo = isShownIn(p.images, c.name) && p.colors.length > 1 ? photosIn(p.images, c.name)[0] : undefined;
            const gone = !p.variants.some((v) => v.color === c.name && v.stock > 0);
            return (
              <button key={c.name} type="button" aria-label={`${c.name}${gone ? ", sold out" : ""}`} aria-pressed={c.name === color} title={c.name} onClick={() => setColor(c.name)}
                className={cx("relative overflow-hidden outline-offset-3! transition-shadow aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2", photo ? "h-24 w-19 bg-mist" : "size-11 rounded-full border border-ink/25", gone && "opacity-50")} style={photo ? undefined : { background: c.hex }}>
                {photo && <><Image src={photo.url} alt="" fill sizes="76px" className="object-cover" /><span className="absolute right-1 bottom-1 size-4 rounded-full border border-white" style={{ background: c.hex }} /></>}
              </button>
            );
          })}
        </div>
        {!isShownIn(p.images, color) && <p className="mt-2.5 text-[0.95rem] text-soft">The photos show {photosIn(p.images, color)[0]?.color.toLowerCase()}. {p.garment && <Link href={tryHref} className="text-ink underline underline-offset-4">See it in {color.toLowerCase()}</Link>}</p>}
      </fieldset>
      <fieldset id="size-group">
        <legend className="mb-2.5 flex w-full justify-between"><b>Size</b><Link href="/size-guide" className="underline underline-offset-4">Size guide</Link></legend>
        <div className="flex flex-wrap gap-2">
          {p.sizes.map((s) => {
            const v = p.variants.find((x) => x.size === s && x.color === color);
            const out = !v || v.stock < 1;
            return (
              <button key={s} type="button" disabled={out} aria-pressed={s === size} aria-label={`${s}${out ? ", sold out" : ""}${s === mine ? ", your size" : ""}`} onClick={() => { setSize(s); setAsk(false); }}
                className={cx("relative h-13 min-w-14 rounded-sm border px-3 font-display text-lg font-semibold transition-colors", s === size ? "border-ink bg-ink text-white" : "border-ink/45 bg-white hover:border-ink", out && "border-line! bg-transparent! text-soft line-through")}>{s}
                {s === mine && <span className="absolute -top-2 -right-1.5 size-4 rounded-full border-2 border-paper bg-dusk" />}
              </button>
            );
          })}
        </div>
        <p role="status" className={cx("mt-2.5 min-h-6 text-[0.95rem]", ask ? "font-semibold text-bad" : "text-soft")}>
          {ask ? "Pick a size first." : variant && variant.stock <= 3 ? `Only ${variant.stock} left in ${variant.size}.` : mine ? `${mine} should fit you, going by your fitting room measurements.` : p.garment && p.garment.type !== "shoes" ? "Between sizes? The fitting room will tell you." : ""}
        </p>
      </fieldset>
      <div className="grid gap-2.5">
        <Button size="lg" onClick={add} disabled={!p.inStock}>{!p.inStock ? "Sold out" : added ? "In your bag" : "Add to bag"}</Button>
        {p.garment && <Link href={tryHref} className={buttonClass({ variant: "outline", size: "lg" })}>Try it on</Link>}
      </div>
    </div>
  );
}
