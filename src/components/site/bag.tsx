"use client";
import { ButtonLink } from "@/components/ui";
import { money } from "@/lib/format";
import { useHydrated, useShop } from "@/lib/store";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Drawer } from "./dialog";

export function BagLines({ onNavigate }: { onNavigate?: () => void }) {
  const { bag, setQty } = useShop();
  return (
    <ul className="divide-y divide-line">
      {bag.map((l) => (
        <li key={l.variantId} className="flex gap-4 py-4">
          <Link href={`/product/${l.slug}`} onClick={onNavigate} className="relative aspect-4/5 w-20 shrink-0 overflow-hidden bg-mist">
            {l.image && <Image src={l.image} alt="" fill sizes="80px" className="object-cover" />}
          </Link>
          <div className="grid min-w-0 flex-1 content-between gap-2">
            <div className="flex justify-between gap-3">
              <div>
                <Link href={`/product/${l.slug}`} onClick={onNavigate} className="font-semibold hover:underline">{l.name}</Link>
                <p className="text-sm text-soft">{l.color}, size {l.size}</p>
              </div>
              <p className="font-semibold tabular-nums">{money(l.priceCents * l.qty)}</p>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" className="grid size-9 place-items-center rounded-sm border border-line hover:bg-mist" onClick={() => setQty(l.variantId, l.qty - 1)} aria-label={l.qty === 1 ? `Remove ${l.name}` : `One fewer ${l.name}`}><Minus className="size-4" /></button>
              <span className="w-8 text-center tabular-nums" aria-label={`Quantity ${l.qty}`}>{l.qty}</span>
              <button type="button" className="grid size-9 place-items-center rounded-sm border border-line hover:bg-mist disabled:opacity-40" disabled={l.qty >= 10} onClick={() => setQty(l.variantId, l.qty + 1)} aria-label={`One more ${l.name}`}><Plus className="size-4" /></button>
              <button type="button" className="ml-auto min-h-9 text-sm underline underline-offset-4 hover:text-lacquer" onClick={() => setQty(l.variantId, 0)}>Remove</button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export const subtotalOf = (bag: { priceCents: number; qty: number }[]) => bag.reduce((n, l) => n + l.priceCents * l.qty, 0);

export function BagButton({ freeOver }: { freeOver: number }) {
  const hydrated = useHydrated();
  const bag = useShop((s) => s.bag);
  const [open, setOpen] = useState(false);
  const count = hydrated ? bag.reduce((n, l) => n + l.qty, 0) : 0;
  const last = useRef<number | null>(null);
  // Adding anything, from any page, opens the bag so the shopper sees it land.
  useEffect(() => {
    if (!hydrated) return;
    if (last.current !== null && count > last.current && !document.querySelector("dialog[open]") && location.pathname !== "/bag") setOpen(true);
    last.current = count;
  }, [count, hydrated]);
  const subtotal = subtotalOf(bag);
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`} className="relative grid size-11 place-items-center rounded-full hover:bg-mist">
        <ShoppingBag className="size-5" strokeWidth={1.8} />
        {count > 0 && <span className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-lacquer px-1 text-xs font-bold text-white tabular-nums">{count}</span>}
      </button>
      <Drawer open={open} onClose={close} title="Your bag">
        {count === 0 ? (
          <div className="grid gap-5 px-5 pt-6">
            <p>Nothing in here yet.</p>
            <ButtonLink href="/shop" onClick={close}>Shop the collection</ButtonLink>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5"><BagLines onNavigate={close} /></div>
            <div className="grid gap-3 border-t border-line p-5">
              <p className="text-sm text-soft">{subtotal >= freeOver ? "Delivery is on us." : `${money(freeOver - subtotal)} more and delivery is free.`}</p>
              <p className="flex justify-between text-lg font-semibold"><span>Subtotal</span><span className="tabular-nums">{money(subtotal)}</span></p>
              <ButtonLink href="/checkout" size="lg" onClick={close}>Check out</ButtonLink>
              <Link href="/bag" onClick={close} className="py-1 text-center text-sm underline underline-offset-4">Open full bag</Link>
            </div>
          </>
        )}
      </Drawer>
    </>
  );
}
