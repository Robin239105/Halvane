import { moveOrder } from "@/app/admin/_actions/orders";
import { FULFILMENT, ORDER, ORDER_STEP, orderSteps, PAYMENT } from "@/app/admin/_lib/labels";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import type { Order } from "@/db/schema";
import { date, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { asc, eq } from "drizzle-orm";
import { Printer } from "lucide-react";
import { Facts, RowLink, Status, Steps, Thumb } from "./bits";
import { ActionButton } from "./form";

export const getOrder = (id: number) => db.select().from(schema.orders).where(eq(schema.orders.id, id)).get();

/** One order with everything needed to pack it. Fills the side panel and the full page alike. */
export function OrderDetail({ order: o }: { order: Order }) {
  const items = db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)).orderBy(asc(schema.orderItems.id)).all();
  const { currency } = getSettings(), m = (c: number) => money(c, currency), a = o.address;
  const path: Order["status"][] = ["new", "packing", o.fulfilment === "collect" ? "ready" : "shipped", "completed"];
  const totals: [string, string][] = [["Subtotal", m(o.subtotalCents)], ...(o.discountCents ? [[`Discount${o.couponCode ? `, ${o.couponCode}` : ""}`, `-${m(o.discountCents)}`] as [string, string]] : []), ["Delivery", o.shippingCents ? m(o.shippingCents) : "Free"]];
  const block = "border-t border-line pt-5";
  return (
    <div className="grid gap-5">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h1 className="display text-2xl">{o.number}</h1><Status of={ORDER} value={o.status} /></div>
        <p className="mt-1.5 text-sm text-soft">Placed {date(o.createdAt)}</p>
      </div>
      {path.includes(o.status) && <Steps steps={path.map((s) => ORDER[s].label)} at={path.indexOf(o.status)} />}
      <div className="flex flex-wrap gap-2">
        {orderSteps(o).map((to) => {
          const undo = to === "cancelled" || to === "returned";
          return (
            <ActionButton key={to} action={moveOrder} data={{ id: o.id, from: o.status, to }} variant={undo ? "danger" : "primary"}
              confirm={undo ? { title: `${ORDER_STEP[to]} ${o.number}?`, body: `Every item goes back into stock, and this cannot be undone.${to === "returned" ? " Only do this once you have the clothes back." : ""} Refunds are not automatic.`, yes: ORDER_STEP[to], no: "Keep order" } : undefined}>
              {ORDER_STEP[to]}
            </ActionButton>
          );
        })}
        <ButtonLink href={`/admin/orders/${o.id}/packing-slip`} target="_blank" variant="quiet" size="sm"><Printer size={16} aria-hidden />Packing slip</ButtonLink>
      </div>
      {o.note && <p className="border-l-3 border-warn bg-warn/10 px-4 py-3 text-sm break-words whitespace-pre-line"><span className="block font-semibold">Note from the customer</span>{o.note}</p>}
      <div className="grid gap-x-10 gap-y-5 @3xl:grid-cols-[3fr_2fr]">
        <section className={block}>
          <h2 className="sr-only">Items</h2>
          <ul className="grid gap-3">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-4">
                <Thumb src={i.image} className="h-20 w-16" />
                <div className="min-w-0 grow text-sm">{i.productId ? <RowLink href={`/admin/products/${i.productId}`}>{i.name}</RowLink> : <span className="font-semibold">{i.name}</span>}<span className="block text-soft">{i.color}, size {i.size}</span></div>
                <p className="shrink-0 text-right text-sm tabular-nums"><span className={i.qty > 1 ? "bg-dusk px-1.5 font-semibold" : "text-soft"}>{i.qty} x</span> {m(i.priceCents)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid gap-1.5 border-t border-line pt-4 text-sm tabular-nums">
            {totals.map(([k, v]) => <div key={k} className="flex justify-between gap-6"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}
            <div className="flex justify-between gap-6 text-base font-semibold"><dt>Total</dt><dd>{m(o.totalCents)}</dd></div>
          </dl>
        </section>
        <section className={`${block} content-start`}>
          <h2 className="mb-3 text-sm font-semibold">{FULFILMENT[o.fulfilment]}</h2>
          <Facts items={[
            ["Customer", <RowLink key="n" href={`/admin/customers/o${o.id}`}>{o.name}</RowLink>], ["Email", <a key="e" href={`mailto:${encodeURIComponent(o.email)}`} className="underline underline-offset-4 hover:text-lacquer">{o.email}</a>],
            ["Phone", o.phone ? <a key="p" href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} className="underline underline-offset-4 hover:text-lacquer">{o.phone}</a> : "Not given"], ["Payment", PAYMENT[o.payment]],
            ...(o.fulfilment === "delivery" ? [["Address", a ? <address key="a" className="not-italic">{[a.line1, a.line2, [a.city, a.region].filter(Boolean).join(", "), a.postcode, a.country].filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}</address> : "Not given"] as [string, React.ReactNode]] : []),
          ]} />
        </section>
      </div>
    </div>
  );
}
