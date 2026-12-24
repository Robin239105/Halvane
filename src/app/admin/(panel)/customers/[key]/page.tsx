import { customerByKey } from "@/app/admin/_lib/customers";
import { BOOKING, ORDER } from "@/app/admin/_lib/labels";
import { Empty, Facts, PageHead, Panel, RowLink, Status, Table, Td } from "@/components/admin/bits";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { clock, date, day, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ key: string }> }) {
  await requireStaff();
  const c = customerByKey((await params).key);
  if (!c) notFound();
  const { orders, bookings, services } = schema;
  const theirOrders = db.select().from(orders).where(eq(sql`lower(${orders.email})`, c.email)).orderBy(desc(orders.createdAt)).all();
  const theirBookings = db.select({ b: bookings, service: services.name }).from(bookings).innerJoin(services, eq(services.id, bookings.serviceId)).where(eq(sql`lower(${bookings.email})`, c.email)).orderBy(desc(bookings.date), desc(bookings.startMin)).all();
  const { currency } = getSettings();
  const phone = theirOrders.find((o) => o.phone)?.phone ?? theirBookings.find(({ b }) => b.phone)?.b.phone;
  return (
    <>
      <PageHead title={c.name} back={{ href: "/admin/customers", label: "All customers" }} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Panel title="Details"><Facts items={[["Email", <a key="e" href={`mailto:${encodeURIComponent(c.email)}`} className="text-lacquer underline underline-offset-4">{c.email}</a>], ["Phone", phone ?? "Not given"], ["Account", c.account ? "Yes" : "Guest"], ["Since", date(new Date(c.since * 1000))], ["Spent", money(c.spent, currency)]]} /></Panel>
        <div className="grid min-w-0 gap-6">
          <Panel title="Orders" flush>
            {!theirOrders.length ? <Empty title="No orders" /> : <Table caption="Orders" cols={["Order", { label: "Placed", hide: "sm" }, "Status", { label: "Total", end: true }]}>{theirOrders.map((o) => <tr key={o.id}><Td><RowLink href={`/admin/orders/${o.id}`}>{o.number}</RowLink></Td><Td hide="sm">{date(o.createdAt)}</Td><Td><Status of={ORDER} value={o.status} /></Td><Td end>{money(o.totalCents, currency)}</Td></tr>)}</Table>}
          </Panel>
          <Panel title="Bookings" flush>
            {!theirBookings.length ? <Empty title="No bookings" /> : <Table caption="Bookings" cols={["When", "Service", "Status"]}>{theirBookings.map(({ b, service }) => <tr key={b.id}><Td><RowLink href={`/admin/bookings/${b.id}`}>{day(b.date)}, {clock(b.startMin)}</RowLink></Td><Td>{service}</Td><Td><Status of={BOOKING} value={b.status} /></Td></tr>)}</Table>}
          </Panel>
        </div>
      </div>
    </>
  );
}
