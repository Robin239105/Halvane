import { Badge, ButtonLink } from "@/components/ui";
import { ORDER_STATUS } from "@/content/status";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { date, money } from "@/lib/format";
import { hasReceipt } from "@/lib/receipts";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ClearBag } from "./clear-bag";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ placed?: string }> }) {
  const { number } = await params;
  const o = db.select().from(schema.orders).where(eq(schema.orders.number, number)).get();
  const user = await currentUser();
  if (!o || !((user && o.userId === user.id) || (await hasReceipt(number)))) redirect("/track");
  const placed = Boolean((await searchParams).placed);
  const items = db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)).all();
  const status = ORDER_STATUS[o.status];
  return (
    <div className="shell grid gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:gap-16 md:py-20">
      {placed && <ClearBag />}
      <div className="grid content-start gap-6">
        <h1 className="title">{placed ? "It is yours" : "Your order"}</h1>
        <p className="flex flex-wrap items-center gap-3 text-lg"><Badge tone={status.tone}>{status.label}</Badge>{status.text}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 border-y border-line py-6 [&>dd]:font-semibold [&>dt]:text-soft"><dt>Order number</dt><dd>{o.number}</dd><dt>Placed</dt><dd>{date(o.createdAt)}</dd><dt>{o.fulfilment === "collect" ? "Collect" : "Deliver to"}</dt><dd>{o.fulfilment === "collect" ? "From the shop counter" : [o.address?.line1, o.address?.line2, o.address?.city, o.address?.region, o.address?.postcode, o.address?.country].filter(Boolean).join(", ")}</dd><dt>Payment</dt><dd>{o.payment === "in_store" ? "At the counter" : "When it arrives"}</dd></dl>
        <p className="text-soft">Keep the order number. With your email address it opens this page from any device.</p>
        <ButtonLink href="/shop" className="justify-self-start">Keep browsing</ButtonLink>
      </div>
      <section aria-label="Pieces" className="self-start rounded-sm bg-white p-6">
        <ul className="divide-y divide-line">{items.map((i) => <li key={i.id} className="flex gap-4 py-4 first:pt-0"><div className="relative aspect-4/5 w-16 shrink-0 bg-mist">{i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}</div><div className="flex flex-1 justify-between gap-3"><p><b>{i.name}</b><span className="block text-sm text-soft">{i.color}, size {i.size}, quantity {i.qty}</span></p><p className="font-semibold tabular-nums">{money(i.priceCents * i.qty)}</p></div></li>)}</ul>
        <dl className="grid grid-cols-2 gap-y-2 border-t border-line pt-4 tabular-nums [&>dd]:text-right"><dt>Subtotal</dt><dd>{money(o.subtotalCents)}</dd>{o.discountCents > 0 && <><dt>Discount {o.couponCode}</dt><dd>-{money(o.discountCents)}</dd></>}<dt>Delivery</dt><dd>{o.shippingCents ? money(o.shippingCents) : "Free"}</dd><dt className="text-lg font-bold">Total</dt><dd className="text-lg font-bold">{money(o.totalCents)}</dd></dl>
      </section>
    </div>
  );
}
