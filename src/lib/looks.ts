import "server-only";
import { LOOKS } from "@/content/looks";
import type { BodyShape, WornItem } from "./garment";
import { activeProducts, toCard, type CardProduct } from "./catalog";

export type Look = { id: string; label: string; text: string; image: string; shape: BodyShape; items: WornItem[]; products: CardProduct[]; totalCents: number };

/** Curated outfits, resolved against what is actually on sale. Outfits with nothing left to show are dropped. */
export function getLooks(): Look[] {
  const all = new Map(activeProducts().map((p) => [p.slug, toCard(p)]));
  return LOOKS.flatMap((l) => {
    const products = l.pieces.map((s) => all.get(s)).filter((p): p is CardProduct => Boolean(p?.garment));
    if (!products.length) return [];
    const items = products.map((p): WornItem => ({ productId: p.id, name: p.name, spec: p.garment!, colorHex: p.colors[0]?.hex ?? "#888888", size: p.sizes.includes("M") ? "M" : (p.sizes[Math.floor(p.sizes.length / 2)] ?? "M") }));
    return [{ id: l.id, label: l.label, text: l.text, image: products[0].images[0]?.url ?? "", shape: l.shape, items, products, totalCents: products.reduce((n, p) => n + p.priceCents, 0) }];
  });
}
