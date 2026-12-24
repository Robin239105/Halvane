"use client";
import { ProductCard } from "@/components/site/product-card";
import { ButtonLink } from "@/components/ui";
import type { CardProduct } from "@/lib/catalog";
import { useHydrated, useShop } from "@/lib/store";
export function SavedView({ products }: { products: CardProduct[] }) {
  const ids = useShop((s) => s.wishlist);
  const ready = useHydrated();
  const list = products.filter((p) => ids.includes(p.id));
  return (
    <div className="shell min-h-[60vh] py-12 md:py-16">
      <h1 className="title mb-8">Saved pieces</h1>
      {!ready ? null : list.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <div className="grid justify-items-start gap-5"><p className="text-lg text-soft">Tap the heart on anything you want to come back to. We keep the list on this device.</p><ButtonLink href="/shop">Browse the clothes</ButtonLink></div>}
    </div>
  );
}
