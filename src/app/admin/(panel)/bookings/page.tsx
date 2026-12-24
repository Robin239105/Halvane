import { contains, one, openId, PER_PAGE, pageNo, pick, type Search } from "@/app/admin/_lib/form";
import { hoursOn } from "@/app/admin/_lib/hours";
import { BOOKING, keysOf } from "@/app/admin/_lib/labels";
import { Empty, Filters, FilterSelect, PageHead, Pager, Panel, RowLink, Search as SearchBox, Status, Table, Td, Views, compactField, withQuery } from "@/components/admin/bits";
import { BookingDetail, getBooking } from "@/components/admin/booking-detail";
import { Inspector } from "@/components/admin/inspector";
import { Live } from "@/components/admin/live";
import { buttonClass, ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { addDays, shopNow } from "@/lib/booking";
import { clock, cx, day } from "@/lib/format";
import { and, asc, between, desc, eq, ne, or } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

export const metadata: Metadata = { title: "Bookings" };
const { bookings, services, staff } = schema;
const isDate = (s: string) => z.iso.date().safeParse(s).success;

export default async function Bookings({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams;
  const view = pick(sp.view, ["week", "list"] as const), date = isDate(one(sp.date)) ? one(sp.date) : shopNow().date;
  // The same screen without the side panel, and with it on another booking.
  const here = { view, date: view === "list" || !sp.date ? undefined : date, ...(view === "list" && { q: one(sp.q), status: one(sp.status), staff: one(sp.staff), on: one(sp.on), page: one(sp.page) }) };
  const row = getBooking(openId(sp.open)), at = row?.b.id;
  const open = (id: number) => withQuery("/admin/bookings", { ...here, open: id });
  const pending = await db.$count(bookings, eq(bookings.status, "pending"));
  return (
    <>
      <Live />
      <PageHead title="Bookings">
        {pending > 0 && <Link href="/admin/bookings?view=list&status=pending" className="mr-2 text-sm font-semibold text-warn underline underline-offset-4">{pending} to confirm</Link>}
        <Views items={[{ href: withQuery("/admin/bookings", { date: sp.date ? date : undefined }), label: "Day", current: !view }, { href: withQuery("/admin/bookings", { view: "week", date: sp.date ? date : undefined }), label: "Week", current: view === "week" }, { href: "/admin/bookings?view=list", label: "List", current: view === "list" }]} />
        <ButtonLink href={withQuery("/admin/bookings/new", { date: view === "list" ? undefined : date })} size="sm">New booking</ButtonLink>
      </PageHead>
      <Panel flush>
        {view === "list" ? <List sp={sp} open={open} at={at} /> : view === "week" ? <WeekView date={date} open={open} at={at} /> : <DayView date={date} open={open} at={at} />}
      </Panel>
      {row && at && <Inspector id={at} label="Booking" close={withQuery("/admin/bookings", here)} full={`/admin/bookings/${at}`}><BookingDetail row={row} /></Inspector>}
    </>
  );
}

const PX = 1.3; // height of one minute
type Shown = { open: (id: number) => string; at?: number };
/** Tailoring is lilac, styling is grey, and anything still to confirm is outlined. */
const tint = (b: { status: string }, department: string) => b.status === "pending" ? "border-dashed border-warn bg-white" : b.status === "completed" ? "border-line bg-mist text-soft" : department === "tailoring" ? "border-dusk bg-dusk" : "border-ink/25 bg-mist";

function Travel({ view, date, step, title }: { view?: "week"; date: string; step: number; title: string }) {
  const nav = buttonClass({ variant: "outline", size: "sm" }), to = (d?: string) => withQuery("/admin/bookings", { view, date: d }), unit = view ?? "day";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3 sm:pl-5">
      <h2 className="font-semibold">{title}</h2>
      <div className="flex flex-wrap items-center gap-1.5">
        <Link className={cx(nav, "w-9 px-0!")} href={to(addDays(date, -step))} aria-label={`The ${unit} before`}><ChevronLeft size={17} aria-hidden /></Link>
        <Link className={nav} href={to()}>Today</Link>
        <Link className={cx(nav, "w-9 px-0!")} href={to(addDays(date, step))} aria-label={`The ${unit} after`}><ChevronRight size={17} aria-hidden /></Link>
        <form className="flex items-center gap-1.5">{view && <input type="hidden" name="view" value={view} />}<input type="date" name="date" key={date} defaultValue={date} aria-label="Go to day" className={cx(compactField, "h-9 text-sm")} /><button className={nav}>Go</button></form>
      </div>
    </div>
  );
}

function WeekView({ date, open, at }: { date: string } & Shown) {
  const now = shopNow(), monday = addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7)), days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const rows = db.select({ b: bookings, service: services.name, department: services.department, who: staff.name }).from(bookings).innerJoin(services, eq(services.id, bookings.serviceId)).innerJoin(staff, eq(staff.id, bookings.staffId))
    .where(and(between(bookings.date, days[0], days[6]), ne(bookings.status, "cancelled"), ne(bookings.status, "no_show"))).orderBy(asc(bookings.startMin)).all();
  const short = { month: "short", day: "numeric" } as const;
  return (
    <>
      <Travel view="week" date={date} step={7} title={`${day(days[0], short)} to ${day(days[6], { ...short, year: "numeric" })}`} />
      <div className="overflow-x-auto" role="region" aria-label="Bookings this week" tabIndex={0}>
        <div className="grid min-w-[62rem] grid-cols-7 divide-x divide-line">
          {days.map((d) => {
            const mine = rows.filter((r) => r.b.date === d), h = hoursOn(d), shut = !h || h.closed;
            return (
              <section key={d} className={cx("min-h-[26rem]", shut && "bg-mist/60")}>
                <h3><Link href={`/admin/bookings?date=${d}`} className={cx("flex items-baseline justify-between border-b border-line px-3 py-2 text-sm hover:bg-dusk", d === now.date && "bg-ink text-white hover:text-ink")}><span className="font-semibold">{day(d, { weekday: "short" })} {day(d, { day: "numeric" })}</span><span className={cx("text-xs", d !== now.date && "text-soft")}>{shut ? "Closed" : mine.length || ""}</span></Link></h3>
                <ul className="grid gap-1 p-1">
                  {mine.map(({ b, service, department, who }) => <li key={b.id}><Link href={open(b.id)} scroll={false} data-opens={b.id} className={cx("block border px-2 py-1.5 text-xs leading-4 hover:border-ink", tint(b, department), at === b.id && "ring-2 ring-ink")}><span className="block truncate font-semibold"><span className="tabular-nums">{clock(b.startMin)}</span> {b.name}</span><span className="block truncate">{service}</span><span className="block truncate">{who}{b.status === "pending" && ", to confirm"}{b.status === "completed" && ", done"}</span></Link></li>)}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}

function DayView({ date, open: openAt, at }: { date: string } & Shown) {
  const now = shopNow(), hours = hoursOn(date), closed = !hours || hours.closed;
  const rows = db.select({ b: bookings, service: services.name, department: services.department }).from(bookings).innerJoin(services, eq(services.id, bookings.serviceId)).where(eq(bookings.date, date)).orderBy(asc(bookings.startMin)).all();
  const onGrid = rows.filter(({ b }) => b.status !== "cancelled" && b.status !== "no_show"), off = rows.filter((r) => !onGrid.includes(r));
  const team = db.select().from(staff).orderBy(asc(staff.name)).all().filter((s) => s.active || onGrid.some(({ b }) => b.staffId === s.id));
  // Stretch past opening hours when an old booking sits outside them.
  const starts = onGrid.map(({ b }) => b.startMin), ends = onGrid.map(({ b }) => b.endMin);
  const open = Math.floor(Math.min(...(closed ? [] : [hours.open]), ...starts) / 30) * 30, close = Math.ceil(Math.max(...(closed ? [] : [hours.close]), ...ends) / 30) * 30;
  const times = Number.isFinite(open) ? Array.from({ length: (close - open) / 30 }, (_, i) => open + i * 30) : [];
  return (
    <>
      <Travel date={date} step={1} title={day(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} />
      {closed && <p className="border-b border-line bg-mist/50 px-5 py-3 text-sm">The shop is closed on {day(date, { weekday: "long" })}s. <Link href="/admin/settings" className="text-lacquer underline underline-offset-4">Change opening hours</Link></p>}
      {!team.length ? <Empty title="Nobody on the team yet"><p className="mb-4">Each person gets a column here once you add them.</p><ButtonLink href="/admin/team/new">Add team member</ButtonLink></Empty> : times.length === 0 ? <Empty title="No bookings this day" /> : (
        <div className="overflow-x-auto" role="region" aria-label="Bookings by team member" tabIndex={0}>
          <div className="grid" style={{ gridTemplateColumns: `3.75rem repeat(${team.length}, minmax(9.5rem, 1fr))`, minWidth: "100%", width: "max-content" }}>
            <div className="sticky left-0 z-20 border-b border-line bg-white" />
            {team.map((s) => <h3 key={s.id} className="border-b border-l border-line px-3 py-2 text-sm font-semibold">{s.name}{!s.active && <span className="font-normal text-soft"> (off)</span>}<span className="block truncate text-xs font-normal text-soft">{s.title}</span></h3>)}
            <div className="sticky left-0 z-20 bg-white" aria-hidden>
              {times.map((t) => <div key={t} className="pr-2 text-right text-xs text-soft tabular-nums" style={{ height: 30 * PX }}>{t % 60 === 0 && clock(t)}</div>)}
            </div>
            {team.map((s) => (
              <div key={s.id} className="relative border-l border-line">
                {times.map((t) => {
                  const past = date < now.date || (date === now.date && t + 30 <= now.min);
                  const line = cx("block border-b", t % 60 === 30 ? "border-line" : "border-line/40");
                  return closed || past || !s.active || t < hours.open || t >= hours.close ? <span key={t} className={cx(line, "bg-mist/60")} style={{ height: 30 * PX }} />
                    : <Link key={t} tabIndex={-1} prefetch={false} href={withQuery("/admin/bookings/new", { date, time: t, staff: s.id })} aria-label={`Book ${s.name} at ${clock(t)}`} className={cx(line, "group hover:bg-dusk/30")} style={{ height: 30 * PX }}><span className="px-2 text-xs opacity-0 group-hover:opacity-100">{clock(t)}</span></Link>;
                })}
                <ul>
                  {onGrid.filter(({ b }) => b.staffId === s.id).map(({ b, service, department }) => (
                    <li key={b.id} className="absolute inset-x-1" style={{ top: (b.startMin - open) * PX + 1, height: (b.endMin - b.startMin) * PX - 3 }}>
                      <Link href={openAt(b.id)} scroll={false} data-opens={b.id} className={cx("block h-full overflow-hidden border px-2 py-0.5 text-xs leading-4 hover:border-ink", tint(b, department), at === b.id && "ring-2 ring-ink")}>
                        <span className="block truncate font-semibold"><span className="tabular-nums">{clock(b.startMin)}</span> {b.name}</span>
                        <span className="block truncate">{service}{b.status === "pending" && ", to confirm"}{b.status === "completed" && ", done"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {date === now.date && now.min >= open && now.min <= close && <div aria-hidden className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-bad" style={{ top: (now.min - open) * PX }} />}
              </div>
            ))}
          </div>
        </div>
      )}
      {off.length > 0 && (
        <div className="border-t border-line p-4 sm:px-5">
          <h3 className="mb-2 text-sm font-semibold">Cancelled or missed</h3>
          <ul className="grid gap-2 text-sm">{off.map(({ b, service }) => <li key={b.id} className="flex flex-wrap items-center gap-3"><span className="tabular-nums">{clock(b.startMin)}</span><RowLink href={openAt(b.id)} scroll={false} data-opens={b.id}>{b.name}</RowLink><span className="text-soft">{service}</span><Status of={BOOKING} value={b.status} /></li>)}</ul>
        </div>
      )}
    </>
  );
}

async function List({ sp, open, at }: { sp: Awaited<Search> } & Shown) {
  const q = one(sp.q), status = pick(sp.status, keysOf(BOOKING)), page = pageNo(sp.page), date = isDate(one(sp.on)) ? one(sp.on) : "";
  const people = db.select().from(staff).orderBy(asc(staff.name)).all(), who = people.find((p) => String(p.id) === one(sp.staff));
  const where = and(status && eq(bookings.status, status), who && eq(bookings.staffId, who.id), date ? eq(bookings.date, date) : undefined, q ? or(contains(bookings.name, q), contains(bookings.email, q), contains(bookings.ref, q), contains(bookings.phone, q)) : undefined);
  const total = await db.$count(bookings, where);
  const rows = db.select({ b: bookings, service: services.name, who: staff.name }).from(bookings).innerJoin(services, eq(services.id, bookings.serviceId)).innerJoin(staff, eq(staff.id, bookings.staffId))
    .where(where).orderBy(desc(bookings.date), asc(bookings.startMin)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all();
  const filtered = !!(q || status || who || date);
  return (
    <>
      <Filters reset={filtered ? "/admin/bookings?view=list" : undefined}>
        <input type="hidden" name="view" value="list" />
        <SearchBox value={q} label="Name, email, phone or reference" />
        <FilterSelect name="status" label="Status" value={status} options={[["", "All"], ...keysOf(BOOKING).map((s) => [s, BOOKING[s].label] as const)]} />
        <FilterSelect name="staff" label="With" value={who?.id} options={[["", "Everyone"], ...people.map((p) => [p.id, p.name] as const)]} />
        <input type="date" name="on" aria-label="Day" defaultValue={date} className={compactField} />
      </Filters>
      {!rows.length ? <Empty title={filtered ? "No bookings match" : "No bookings yet"}>{filtered ? "Try fewer filters." : "Online bookings land here. Phone and walk-in bookings you add yourself."}</Empty> : (
        <Table caption="Bookings" cols={["When", "Customer", { label: "Service", hide: "sm" }, { label: "With", hide: "md" }, "Status"]}>
          {rows.map(({ b, service, who }) => (
            <tr key={b.id} className={b.id === at ? "bg-dusk/50" : undefined}><Td className="whitespace-nowrap tabular-nums">{day(b.date)}<span className="block text-soft">{clock(b.startMin)}</span></Td><Td><RowLink href={open(b.id)} scroll={false} data-opens={b.id}>{b.name}</RowLink><span className="block text-soft sm:hidden">{service}</span></Td><Td hide="sm">{service}</Td><Td hide="md">{who}</Td><Td><Status of={BOOKING} value={b.status} /></Td></tr>
          ))}
        </Table>
      )}
      <Pager page={page} total={total} per={PER_PAGE} href={(n) => withQuery("/admin/bookings", { view: "list", q, status, staff: who?.id, on: date, page: n })} />
    </>
  );
}
