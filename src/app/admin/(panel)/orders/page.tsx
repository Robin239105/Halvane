import { contains, one, openId, PER_PAGE, pageNo, pick, type Search } from "@/app/admin/_lib/form";
import { FULFILMENT, keysOf, ORDER } from "@/app/admin/_lib/labels";
import { Inspector } from "@/components/admin/inspector";
import { Live } from "@/components/admin/live";
import { OrderBoard } from "@/components/admin/order-board";
import { getOrder, OrderDetail } from "@/components/admin/order-detail";
import { Empty, Filters, PageHead, Pager, Panel, RowLink, Search as SearchBox, Status, Table, Tabs, Td, Views, withQuery } from "@/components/admin/bits";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { ago, date, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { and, count, asc, desc, eq, inArray, notInArray, or, sql } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Orders" };
const { orders, orderItems } = schema;
const LATE = 864e5; // a new order that has waited a day

export default async function Orders({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams;
  const q = one(sp.q), status = pick(sp.status, keysOf(ORDER)), page = pageNo(sp.page);
  const list = one(sp.view) === "list" || !!q || !!status;
  const open = getOrder(openId(sp.open)), at = open?.id;
  const here = list ? withQuery("/admin/orders", { view: "list", q, status, page: page > 1 ? page : undefined }) : "/admin/orders";
  return (
    <>
      <Live />
      <PageHead title="Orders"><Views items={[{ href: "/admin/orders", label: "Board", current: !list }, { href: "/admin/orders?view=list", label: "List", current: list }]} /></PageHead>
      {list ? <List q={q} status={status} page={page} at={at} /> : <Board at={at} />}
      {at && open && <Inspector id={at} label="Order" close={here} full={`/admin/orders/${at}`}><OrderDetail order={open} /></Inspector>}
    </>
  );
}

function Board({ at }: { at?: number }) {
  const { currency } = getSettings(), finished = eq(orders.status, "completed");
  // Everything still moving, oldest first, and the last dozen that are done.
  const rows = [
    ...db.select().from(orders).where(notInArray(orders.status, ["completed", "cancelled", "returned"])).orderBy(asc(orders.createdAt), asc(orders.id)).all(),
    ...db.select().from(orders).where(finished).orderBy(desc(orders.createdAt), desc(orders.id)).limit(12).all(),
  ];
  const items = rows.length ? db.select({ order: orderItems.orderId, image: orderItems.image, qty: orderItems.qty }).from(orderItems).where(inArray(orderItems.orderId, rows.map((o) => o.id))).orderBy(asc(orderItems.id)).all() : [];
  const cards = rows.map((o) => {
    const own = items.filter((i) => i.order === o.id);
    return { id: o.id, number: o.number, name: o.name, status: o.status, fulfilment: o.fulfilment, total: money(o.totalCents, currency), age: ago(o.createdAt), late: ["new", "packing"].includes(o.status) && Date.now() - +o.createdAt > LATE, count: own.reduce((n, i) => n + i.qty, 0), images: own.slice(0, 3).map((i) => i.image) };
  });
  const done = db.select({ n: count() }).from(orders).where(finished).get()!.n;
  return <OrderBoard cards={cards} open={at} done={done} />;
}

async function List({ q, status, page, at }: { q: string; status?: keyof typeof ORDER; page: number; at?: number }) {
  const { currency } = getSettings();
  const found = q ? or(contains(orders.number, q), contains(orders.email, q), contains(orders.name, q)) : undefined;
  const per = new Map(db.select({ s: orders.status, n: count() }).from(orders).where(found).groupBy(orders.status).all().map((r) => [r.s, r.n]));
  const all = [...per.values()].reduce((a, b) => a + b, 0);
  const rows = db.select({ o: orders, items: sql<number>`(select coalesce(sum(qty), 0) from order_items where order_items.order_id = orders.id)` }).from(orders)
    .where(and(found, status && eq(orders.status, status))).orderBy(desc(orders.createdAt), desc(orders.id)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all();
  const tab = (s?: string) => withQuery("/admin/orders", { view: "list", q, status: s });
  return (
      <Panel flush>
        <Tabs label="Order status" items={[{ href: tab(), label: "All", count: all, current: !status }, ...keysOf(ORDER).map((s) => ({ href: tab(s), label: ORDER[s].label, count: per.get(s) ?? 0, current: s === status }))]} />
        <Filters reset={q ? withQuery("/admin/orders", { view: "list", status }) : undefined}><SearchBox value={q} label="Order number, name or email" /><input type="hidden" name="view" value="list" />{status && <input type="hidden" name="status" value={status} />}</Filters>
        {!rows.length ? <Empty title={q || status ? "No orders match" : "No orders yet"}>{q || status ? "Try another status or a shorter search." : "They land here the moment someone checks out."}</Empty> : (
          <Table caption="Orders" cols={["Order", { label: "Customer", hide: "sm" }, { label: "Placed", hide: "md" }, { label: "How", hide: "lg" }, "Status", { label: "Items", end: true, hide: "md" }, { label: "Total", end: true }]}>
            {rows.map(({ o, items }) => (
              <tr key={o.id} className={o.id === at ? "bg-dusk/50" : undefined}>
                <Td><RowLink href={withQuery("/admin/orders", { view: "list", q, status, page: page > 1 ? page : undefined, open: o.id })} scroll={false} data-opens={o.id} className="whitespace-nowrap">{o.number}</RowLink><span className="block text-soft sm:hidden">{o.name}</span></Td>
                <Td hide="sm">{o.name}<span className="block text-soft">{o.email}</span></Td>
                <Td hide="md" className="whitespace-nowrap">{date(o.createdAt)}</Td>
                <Td hide="lg">{FULFILMENT[o.fulfilment]}</Td>
                <Td><Status of={ORDER} value={o.status} /></Td>
                <Td end hide="md">{items}</Td><Td end>{money(o.totalCents, currency)}</Td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={status ? per.get(status) ?? 0 : all} per={PER_PAGE} href={(n) => withQuery("/admin/orders", { view: "list", q, status, page: n })} />
      </Panel>
  );
}
