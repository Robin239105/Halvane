"use client";
import { moveOrder } from "@/app/admin/_actions/orders";
import { ORDER_STEP, orderSteps } from "@/app/admin/_lib/labels";
import type { Order } from "@/db/schema";
import { cx } from "@/lib/format";
import { Store, Truck } from "lucide-react";
import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import { Thumb } from "./bits";
import { ActionButton, useAdminAction } from "./form";

export type Card = Pick<Order, "id" | "number" | "name" | "status" | "fulfilment"> & { total: string; age: string; late: boolean; count: number; images: string[] };
type Status = Order["status"];
const COLS: { title: string; of: Status[]; empty: string }[] = [
  { title: "New", of: ["new"], empty: "New orders land here." },
  { title: "Packing", of: ["packing"], empty: "Nothing on the packing table." },
  { title: "Sent or ready", of: ["shipped", "ready"], empty: "Nothing on its way." },
  { title: "Done", of: ["completed"], empty: "Finished orders end up here." },
];
/** The step that takes this order into a column, if that is a step it can take now. */
const stepInto = (c: Card, of: Status[]) => orderSteps(c).find((s) => of.includes(s));

/** Orders as cards that move left to right. Drag one along, or use its button. */
export function OrderBoard({ cards, open, done }: { cards: Card[]; open?: number; done: number }) {
  const [shown, place] = useOptimistic(cards, (list, m: { id: number; to: Status }) => list.map((c) => (c.id === m.id ? { ...c, status: m.to } : c)));
  const [held, setHeld] = useState<number | null>(null), [over, setOver] = useState<string | null>(null);
  const [, dispatch] = useAdminAction(moveOrder);
  const lifted = shown.find((c) => c.id === held);
  const drop = (c: Card, to: Status) => startTransition(() => {
    place({ id: c.id, to });
    const fd = new FormData(); fd.set("id", String(c.id)); fd.set("from", c.status); fd.set("to", to);
    dispatch(fd);
  });
  return (
    <div className="grid auto-cols-[minmax(15.5rem,1fr)] grid-flow-col gap-2 overflow-x-auto pb-2 max-sm:snap-x max-sm:snap-mandatory max-sm:auto-cols-[84vw]">
      {COLS.map((col) => {
        const list = shown.filter((c) => col.of.includes(c.status)), to = lifted && stepInto(lifted, col.of);
        return (
          <section key={col.title} aria-label={col.title} onDragOver={(e) => { if (to) { e.preventDefault(); setOver(col.title); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
            onDrop={(e) => { e.preventDefault(); if (lifted && to) drop(lifted, to); setHeld(null); setOver(null); }}
            className={cx("flex min-h-[calc(100dvh-var(--head)-var(--foot)-7.5rem)] flex-col border-t-3 bg-mist/70 p-2 transition-colors max-sm:snap-center", to ? (over === col.title ? "border-lacquer bg-dusk" : "border-lacquer bg-dusk/40") : "border-ink")}>
            <h2 className="flex items-baseline justify-between px-1.5 pt-1 pb-2.5 text-sm font-semibold">{col.title}<span className="font-normal text-soft tabular-nums">{col.of[0] === "completed" ? done : list.length}</span></h2>
            <ul className="grid gap-2">
              {list.map((c) => {
                const next = orderSteps(c)[0];
                return (
                  <li key={c.id} draggable={c.status !== "completed"} onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", c.number); setHeld(c.id); }} onDragEnd={() => { setHeld(null); setOver(null); }}
                    className={cx("relative border bg-white p-3 hover:border-ink", c.id === open ? "border-ink ring-1 ring-ink" : "border-line", c.status !== "completed" && "cursor-grab active:cursor-grabbing", held === c.id && "opacity-40")}>
                    <div className="flex items-start justify-between gap-2 text-sm">
                      <Link href={`/admin/orders?open=${c.id}`} scroll={false} data-opens={c.id} draggable={false} aria-current={c.id === open ? "true" : undefined} className="min-w-0 font-semibold after:absolute after:inset-0">{c.name}<span className="block text-xs font-normal text-soft">{c.number}</span></Link>
                      <span className={cx("shrink-0 text-xs tabular-nums", c.late ? "font-semibold text-warn" : "text-soft")}><span className="sr-only">Placed </span>{c.age}<span className="sr-only"> ago</span></span>
                    </div>
                    <div className="mt-3 flex items-end gap-1">
                      {c.images.map((src, i) => <Thumb key={i} src={src} className="h-14 w-11" />)}
                      {c.count > c.images.length && <span className="px-1 text-xs text-soft">+{c.count - c.images.length}</span>}
                      <span className="ml-auto text-right text-sm font-semibold tabular-nums">{c.total}<span className="flex items-center justify-end gap-1 text-xs font-normal text-soft">{c.fulfilment === "collect" ? <Store size={13} aria-hidden /> : <Truck size={13} aria-hidden />}{c.status === "ready" ? "Ready" : c.fulfilment === "collect" ? "Collect" : "Delivery"}</span></span>
                    </div>
                    {c.status !== "completed" && next && <div className="relative z-1 mt-3"><ActionButton action={moveOrder} data={{ id: c.id, from: c.status, to: next }} className="w-full" variant={c.status === "new" ? "primary" : "outline"} aria-label={`${ORDER_STEP[next]}: ${c.number}`}>{ORDER_STEP[next]}</ActionButton></div>}
                  </li>
                );
              })}
            </ul>
            {!list.length && <p className="px-1.5 py-6 text-sm text-soft">{col.empty}</p>}
          </section>
        );
      })}
    </div>
  );
}
