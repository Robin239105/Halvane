import { routeId } from "@/app/admin/_lib/form";
import { FULFILMENT, PAYMENT } from "@/app/admin/_lib/labels";
import { PrintButton } from "@/components/admin/print-button";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { date } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Packing slip" };

export default async function PackingSlip({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const id = routeId((await params).id);
  const o = db.select().from(schema.orders).where(eq(schema.orders.id, id)).get();
  if (!o) notFound();
  const items = db.select({ i: schema.orderItems, sku: schema.variants.sku }).from(schema.orderItems).leftJoin(schema.variants, eq(schema.variants.id, schema.orderItems.variantId)).where(eq(schema.orderItems.orderId, id)).orderBy(asc(schema.orderItems.id)).all();
  const s = getSettings(), a = o.address;
  return (
    <main className="min-h-dvh bg-white p-6 sm:p-10 print:p-0">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between gap-4 print:hidden"><Link href={`/admin/orders/${id}`} className="text-sm font-medium text-lacquer underline underline-offset-4">Back to the order</Link><PrintButton /></div>
        <header className="flex flex-wrap justify-between gap-6 border-b border-ink pb-6">
          <div><p className="display text-3xl">{s.shopName}</p><p className="mt-2 text-sm">{[s.addressLine, s.city, s.postcode, s.country].filter(Boolean).join(", ")}<br />{s.email}</p></div>
          <div className="sm:text-right"><h1 className="text-xl font-semibold">Packing slip</h1><p className="tabular-nums">{o.number}</p><p>{date(o.createdAt)}</p></div>
        </header>
        <div className="grid gap-6 py-6 sm:grid-cols-2">
          <div><h2 className="font-semibold">{o.fulfilment === "delivery" ? "Send to" : "Collected by"}</h2><p>{o.name}</p>{o.fulfilment === "delivery" && a && <address className="not-italic">{[a.line1, a.line2, [a.city, a.region].filter(Boolean).join(", "), a.postcode, a.country].filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}</address>}{o.phone && <p>{o.phone}</p>}</div>
          <div><h2 className="font-semibold">{FULFILMENT[o.fulfilment]}</h2><p>{PAYMENT[o.payment]}</p></div>
        </div>
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Items to pack</caption>
          <thead><tr className="border-b border-ink"><th scope="col" className="py-2 pr-3">Qty</th><th scope="col" className="py-2 pr-3">Item</th><th scope="col" className="py-2">SKU</th></tr></thead>
          <tbody>{items.map(({ i, sku }) => <tr key={i.id} className="border-b border-line align-top break-inside-avoid"><td className="py-3 pr-3 font-semibold tabular-nums">{i.qty}</td><td className="py-3 pr-3">{i.name}<span className="block text-soft">{i.color}, {i.size}</span></td><td className="py-3 text-sm">{sku ?? ""}</td></tr>)}</tbody>
        </table>
        {o.note && <div className="mt-6"><h2 className="font-semibold">Note</h2><p className="whitespace-pre-line">{o.note}</p></div>}
        <p className="mt-8 text-sm">Returns are welcome within {s.returnDays} days. Keep this slip with the clothes.</p>
      </div>
    </main>
  );
}
