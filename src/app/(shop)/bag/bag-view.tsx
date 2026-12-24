"use client";
import { BagLines, subtotalOf } from "@/components/site/bag";
import { ButtonLink } from "@/components/ui";
import { money } from "@/lib/format";
import { useHydrated, useShop } from "@/lib/store";
export function BagView({ freeOver }: { freeOver: number }) {
  const bag = useShop((s) => s.bag);
  const ready = useHydrated();
  const sub = subtotalOf(bag);
  return (
    <div className="shell min-h-[60vh] py-12 md:py-16">
      <h1 className="title mb-8">Your bag</h1>
      {!ready ? null : !bag.length ? <div className="grid justify-items-start gap-5"><p className="text-lg text-soft">Nothing here yet.</p><div className="flex flex-wrap gap-3"><ButtonLink href="/shop">Shop the collection</ButtonLink><ButtonLink href="/lookbook" variant="outline">See the lookbook</ButtonLink></div></div> : (
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr] md:gap-16"><BagLines />
          <aside className="grid gap-4 self-start rounded-sm bg-white p-6" aria-label="Summary"><p className="flex justify-between text-xl font-semibold"><span>Subtotal</span><span className="tabular-nums">{money(sub)}</span></p><p className="text-soft">{sub >= freeOver ? "Delivery is on us." : `${money(freeOver - sub)} more and delivery is free. Collecting is always free.`}</p><ButtonLink href="/checkout" size="lg">Check out</ButtonLink></aside>
        </div>)}
    </div>
  );
}
