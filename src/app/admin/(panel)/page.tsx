import { Empty, Panel, RowLink, Table, Td, Thumb } from "@/components/admin/bits";
import { ActionButton } from "@/components/admin/form";
import { Live } from "@/components/admin/live";
import { buttonClass } from "@/components/ui";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { shopNow } from "@/lib/booking";
import { ago, clock, cx, day, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { and, asc, desc, eq, gte, inArray, lte, ne, notInArray, sql } from "drizzle-orm";
import { CalendarDays, Mail, ShoppingBag, Star, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { setBookingStatus } from "../_actions/bookings";
import { moveOrder } from "../_actions/orders";
import { attention } from "../_lib/attention";
import { hoursOn } from "../_lib/hours";
import { BOOKING, LOW_STOCK, ORDER_STEP, orderSteps } from "../_lib/labels";

export const metadata: Metadata = { title: "Today" };
const { orders, orderItems, bookings, services, staff, variants, products, productImages, reviews, messages } = schema;
const kept = notInArray(orders.status, ["cancelled", "returned"]);
const more = "text-sm font-medium underline underline-offset-4 hover:text-lacquer";
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const back = (n: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

export default async function Today() {
  const user = await requireStaff(), admin = user.role === "admin", now = shopNow();
  const wait = attention();
  const low = db.select({ id: variants.id, productId: products.id, name: products.name, size: variants.size, color: variants.color, stock: variants.stock, image: sql<string | null>`(select url from ${productImages} where product_id = ${products.id} order by color = ${variants.color} desc, sort limit 1)` }).from(variants)
    .innerJoin(products, eq(products.id, variants.productId)).where(and(lte(variants.stock, LOW_STOCK), ne(products.status, "archived"))).orderBy(asc(variants.stock), asc(products.name)).limit(6).all();
  return (
    <>
      <Live />
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="display text-3xl">{day(now.date, { weekday: "long", month: "long", day: "numeric" })}</h1>
        {admin && <Taken />}
      </header>
      <div className="grid gap-4">
        <DayLine now={now} />
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
          <Queue total={(await wait.orders) + (await wait.bookings) + (await wait.messages) + (await wait.reviews)} />
          <Panel title={`Running low, ${LOW_STOCK} or fewer`} flush action={<Link href="/admin/inventory?level=low" className={more}>All {await wait.inventory}</Link>}>
            {!low.length ? <Empty title="Nothing is running low" /> : (
              <ul className="divide-y divide-line">
                {low.map((v) => <li key={v.id} className="flex items-center gap-3 px-4 py-2 text-sm sm:px-5"><Thumb src={v.image} /><div className="min-w-0 grow"><RowLink href={`/admin/products/${v.productId}`}>{v.name}</RowLink><span className="block text-soft">{v.color}, {v.size}</span></div><span className={cx("font-semibold tabular-nums", v.stock ? "text-warn" : "text-bad")}>{v.stock ? `${v.stock} left` : "Sold out"}</span></li>)}
              </ul>
            )}
          </Panel>
        </div>
        {admin && <Sales />}
      </div>
    </>
  );
}

function Taken() {
  const { currency } = getSettings();
  const r = db.select({ n: sql<number>`count(*)`, cents: sql<number>`coalesce(sum(${orders.totalCents}), 0)` }).from(orders).where(and(gte(orders.createdAt, back(0)), kept)).get()!;
  return <p className="text-soft"><span className="font-semibold text-ink tabular-nums">{money(r.cents, currency)}</span> from {r.n} {r.n === 1 ? "order" : "orders"} today</p>;
}

/** The whole day at a glance: one line per person, with the time now running through it. */
function DayLine({ now }: { now: { date: string; min: number } }) {
  const h = hoursOn(now.date), shut = !h || h.closed;
  const rows = db.select({ b: bookings, service: services.name, department: services.department }).from(bookings).innerJoin(services, eq(services.id, bookings.serviceId))
    .where(and(eq(bookings.date, now.date), notInArray(bookings.status, ["cancelled", "no_show"]))).orderBy(asc(bookings.startMin)).all();
  const team = db.select().from(staff).orderBy(asc(staff.name)).all().filter((s) => (s.active && !shut) || rows.some((r) => r.b.staffId === s.id));
  const from = Math.floor(Math.min(...(shut ? [] : [h.open]), ...rows.map((r) => r.b.startMin)) / 60) * 60, to = Math.ceil(Math.max(...(shut ? [] : [h.close]), ...rows.map((r) => r.b.endMin)) / 60) * 60;
  const left = rows.filter((r) => r.b.endMin > now.min && r.b.status !== "completed").length;
  const pct = (m: number) => `${((m - from) / (to - from)) * 100}%`;
  const ticks = team.length ? Array.from({ length: (to - from) / 60 }, (_, i) => from + i * 60) : [];
  return (
    <Panel title={rows.length ? `Bookings, ${left} still to come` : "Bookings"} flush action={<Link href="/admin/bookings" className={more}>Calendar</Link>}>
      {!team.length ? <p className="px-4 py-5 text-sm text-soft sm:px-5">{shut ? "The shop is closed today." : "Nobody on the team takes bookings yet."}</p> : (
        <div className="overflow-x-auto" role="region" aria-label="Bookings today" tabIndex={0}>
          <div className="min-w-[52rem]">
            <div className="ml-20 flex border-l sm:ml-32 border-line text-xs text-soft tabular-nums" aria-hidden>{ticks.map((t) => <span key={t} className="flex-1 border-r border-line py-1.5 pl-1.5">{clock(t)}</span>)}</div>
            {team.map((s) => (
              <div key={s.id} className="flex border-t border-line">
                <h3 className="sticky left-0 z-10 flex w-20 shrink-0 sm:w-32 items-center truncate bg-white px-4 text-sm font-medium sm:pl-5">{s.name.split(" ")[0]}</h3>
                <div className="relative h-13 grow border-l border-line">
                  <div className="absolute inset-0 flex" aria-hidden>{ticks.map((t) => <i key={t} className="flex-1 border-r border-line/60" />)}</div>
                  <ul>
                    {rows.filter((r) => r.b.staffId === s.id).map(({ b, service, department }) => (
                      <li key={b.id} className="absolute inset-y-1" style={{ left: pct(b.startMin), width: `calc(${((b.endMin - b.startMin) / (to - from)) * 100}% - 2px)` }}>
                        <Link href={`/admin/bookings?open=${b.id}`} title={`${clock(b.startMin)} ${b.name}, ${service}, ${BOOKING[b.status].label}`} className={cx("block h-full overflow-hidden border px-2 py-0.5 text-xs leading-[1.15rem] hover:border-ink", b.status === "pending" ? "border-dashed border-warn bg-white" : b.status === "completed" ? "border-line bg-mist text-soft" : department === "tailoring" ? "border-dusk bg-dusk" : "border-ink/25 bg-mist")}>
                          <span className="block truncate font-semibold">{b.name}</span><span className="block truncate">{service}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {now.min >= from && now.min <= to && <div aria-hidden className="pointer-events-none absolute inset-y-0 border-l-2 border-lacquer" style={{ left: pct(now.min) }} />}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

type Job = { key: string; icon: LucideIcon; href: string; title: string; detail: string; at: Date; action: ReactNode };
/** Everything waiting for someone, oldest first, each with the button that deals with it. */
function Queue({ total }: { total: number }) {
  const { currency } = getSettings(), few = 9;
  const open = (href: string, label: string, who: string) => <Link href={href} aria-label={`${label}: ${who}`} className={buttonClass({ variant: "outline", size: "sm" })}>{label}</Link>;
  const jobs: Job[] = [
    ...db.select().from(orders).where(inArray(orders.status, ["new", "packing"])).orderBy(asc(orders.createdAt)).limit(few).all().map((o): Job => {
      const next = orderSteps(o)[0];
      return { key: `o${o.id}`, icon: ShoppingBag, href: `/admin/orders?open=${o.id}`, title: o.name, detail: `${o.status === "new" ? "New order" : "Being packed"}, ${money(o.totalCents, currency)}, ${o.fulfilment === "collect" ? "collecting" : "delivery"}`, at: o.createdAt, action: <ActionButton action={moveOrder} data={{ id: o.id, from: o.status, to: next }} variant={o.status === "new" ? "primary" : "outline"} aria-label={`${ORDER_STEP[next]}: ${o.name}`}>{ORDER_STEP[next]}</ActionButton> };
    }),
    ...db.select({ b: bookings, service: services.name }).from(bookings).innerJoin(services, eq(services.id, bookings.serviceId)).where(eq(bookings.status, "pending")).orderBy(asc(bookings.createdAt)).limit(few).all().map(({ b, service }): Job => (
      { key: `b${b.id}`, icon: CalendarDays, href: `/admin/bookings?date=${b.date}&open=${b.id}`, title: b.name, detail: `${service}, ${day(b.date)} at ${clock(b.startMin)}`, at: b.createdAt, action: <ActionButton action={setBookingStatus} data={{ id: b.id, from: b.status, to: "confirmed" }} variant="primary" aria-label={`Confirm booking: ${b.name}`}>Confirm booking</ActionButton> })),
    ...db.select().from(messages).where(eq(messages.handled, false)).orderBy(asc(messages.createdAt)).limit(few).all().map((m): Job => (
      { key: `m${m.id}`, icon: Mail, href: `/admin/messages?open=${m.id}`, title: m.name, detail: m.topic || m.body.slice(0, 80), at: m.createdAt, action: open(`/admin/messages?open=${m.id}`, "Read message", m.name) })),
    ...db.select({ r: reviews, product: products.name }).from(reviews).innerJoin(products, eq(products.id, reviews.productId)).where(eq(reviews.status, "pending")).orderBy(asc(reviews.createdAt)).limit(few).all().map(({ r, product }): Job => (
      { key: `r${r.id}`, icon: Star, href: "/admin/reviews", title: r.name, detail: `${r.rating} out of 5 for ${product}`, at: r.createdAt, action: open("/admin/reviews", "Check review", r.name) })),
  ].sort((a, b) => +a.at - +b.at).slice(0, few);
  return (
    <Panel title="To do" flush action={<span className="text-sm text-soft tabular-nums">{total > jobs.length ? `Oldest ${jobs.length} of ${total}` : total || ""}</span>}>
      {!jobs.length ? <Empty title="All done">Orders, bookings, messages and reviews that need someone show up here.</Empty> : (
        <ul className="divide-y divide-line">
          {jobs.map((j) => (
            <li key={j.key} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] py-2.5 text-sm hover:bg-mist/60 sm:px-5">
              <j.icon size={18} strokeWidth={1.75} aria-hidden className="text-soft" />
              <div className="min-w-0"><p className="flex gap-2"><RowLink href={j.href} className="truncate">{j.title}</RowLink><span className="shrink-0 text-soft tabular-nums"><span className="sr-only">Waiting </span>{ago(j.at)}</span></p><p className="truncate text-soft">{j.detail}</p></div>
              <div className="max-sm:col-start-2">{j.action}</div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Admins only. */
function Sales() {
  const { currency } = getSettings(), from = back(29);
  const sold = db.select({ total: orders.totalCents, at: orders.createdAt }).from(orders).where(and(gte(orders.createdAt, back(59)), kept)).all();
  const recent = sold.filter((o) => o.at >= from), sum = (list: typeof sold) => list.reduce((n, o) => n + o.total, 0);
  const revenue = sum(recent), was = sum(sold.filter((o) => o.at < from));
  const days = Array.from({ length: 30 }, (_, i) => key(back(29 - i))), perDay = new Map(days.map((d) => [d, 0]));
  for (const o of recent) perDay.set(key(o.at), (perDay.get(key(o.at)) ?? 0) + o.total);
  const best = db.select({ name: sql<string>`max(${orderItems.name})`, image: sql<string>`max(${orderItems.image})`, productId: orderItems.productId, qty: sql<number>`sum(${orderItems.qty})`, cents: sql<number>`sum(${orderItems.qty} * ${orderItems.priceCents})` }).from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId)).where(and(gte(orders.createdAt, from), kept)).groupBy(sql`coalesce(${orderItems.productId}, ${orderItems.name})`).orderBy(desc(sql`sum(${orderItems.qty})`)).limit(5).all();
  const change = was ? Math.round(((revenue - was) / was) * 100) : null;
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
      <Panel title="Sales, last 30 days">
        {!recent.length && !was ? <Empty title="No sales yet">Orders from the last 30 days show up here, day by day.</Empty> : (
          <>
            <p className="text-3xl font-semibold tabular-nums">{money(revenue, currency)}</p>
            <p className="mt-1 text-sm text-soft">
              {recent.length} {recent.length === 1 ? "order" : "orders"}. The 30 days before: {money(was, currency)}
              {change !== null && `, so ${change === 0 ? "no change" : `${Math.abs(change)}% ${change > 0 ? "up" : "down"}`}`}. Cancelled and returned orders are left out.
            </p>
            <Chart days={days} perDay={perDay} currency={currency} />
          </>
        )}
      </Panel>
      <Panel title="Best sellers, last 30 days" flush>
        {!best.length ? <Empty title="No best sellers yet">They appear after the first sale.</Empty> : (
          <Table caption="Best sellers" cols={["Product", { label: "Sold", end: true }, { label: "Sales", end: true }]}>
            {best.map((b) => <tr key={`${b.productId}-${b.name}`}><Td><div className="flex items-center gap-3"><Thumb src={b.image} />{b.productId ? <RowLink href={`/admin/products/${b.productId}`}>{b.name}</RowLink> : b.name}</div></Td><Td end>{b.qty}</Td><Td end>{money(b.cents, currency)}</Td></tr>)}
          </Table>
        )}
      </Panel>
    </div>
  );
}

function Chart({ days, perDay, currency }: { days: string[]; perDay: Map<string, number>; currency: string }) {
  const top = Math.max(...perDay.values(), 1);
  // Round the axis up to 1, 2 or 5 times a power of ten.
  const unit = 10 ** Math.floor(Math.log10(top));
  const max = [1, 2, 5, 10].map((m) => m * unit).find((m) => m >= top)!;
  const bestDay = days.reduce((a, b) => (perDay.get(b)! > perDay.get(a)! ? b : a));
  return (
    <figure className="mt-6">
      <div role="img" aria-label={`Daily sales for the last 30 days. Highest: ${money(perDay.get(bestDay)!, currency)} on ${day(bestDay)}. The full numbers are in the table below.`}>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-xs text-soft tabular-nums">
          <div className="flex h-40 flex-col justify-between text-right leading-none"><span>{money(max, currency)}</span><span>{money(max / 2, currency)}</span><span>{money(0, currency)}</span></div>
          <div className="relative h-40">
            <div className="absolute inset-0 flex flex-col justify-between" aria-hidden><i className="border-t border-line" /><i className="border-t border-line" /><i className="border-t border-ink/50" /></div>
            <div className="absolute inset-0 flex items-end gap-0.5">
              {days.map((d) => {
                const v = perDay.get(d)!;
                return <div key={d} title={`${day(d)}: ${money(v, currency)}`} className="group flex h-full flex-1 items-end hover:bg-mist/60"><div className="w-full bg-ink group-hover:bg-lacquer" style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0 }} /></div>;
              })}
            </div>
          </div>
          <span />
          <div className="mt-2 flex justify-between"><span>{day(days[0], { month: "short", day: "numeric" })}</span><span>{day(days[14], { month: "short", day: "numeric" })}</span><span>Today</span></div>
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="font-medium text-lacquer">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-y-auto"><Table caption="Daily sales" cols={["Day", { label: "Sales", end: true }]}>{[...days].reverse().map((d) => <tr key={d}><Td>{day(d)}</Td><Td end>{money(perDay.get(d)!, currency)}</Td></tr>)}</Table></div>
      </details>
    </figure>
  );
}
