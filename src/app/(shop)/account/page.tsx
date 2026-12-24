import { Badge, Button, ButtonLink } from "@/components/ui";
import { BOOKING_STATUS, ORDER_STATUS } from "@/content/status";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { clock, date, day, money } from "@/lib/format";
import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in");
  const orders = db.select().from(schema.orders).where(eq(schema.orders.userId, user.id)).orderBy(desc(schema.orders.createdAt)).all();
  const visits = db.select().from(schema.bookings).innerJoin(schema.services, eq(schema.services.id, schema.bookings.serviceId)).where(eq(schema.bookings.userId, user.id)).orderBy(desc(schema.bookings.date)).all();
  const row = "flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line py-4 hover:text-lacquer";
  return (
    <div className="shell grid gap-12 py-12 md:py-16">
      <header className="flex flex-wrap items-end justify-between gap-5"><div><h1 className="title">Hello, {user.name.split(" ")[0]}</h1><p className="mt-3 text-soft">Signed in as {user.email}</p></div><div className="flex gap-2">{user.role === "admin" && <ButtonLink href="/admin">Open admin</ButtonLink>}<form action={logout}><Button type="submit" variant="outline">Sign out</Button></form></div></header>
      <div className="grid gap-12 md:grid-cols-2">
        <section aria-labelledby="o"><h2 id="o" className="display mb-3 text-3xl">Orders</h2>{orders.length ? orders.map((o) => <Link key={o.id} href={`/order/${o.number}`} className={row}><span><b>{o.number}</b><span className="block text-sm text-soft">{date(o.createdAt)}, {money(o.totalCents)}</span></span><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></Link>) : <p className="text-soft">No orders yet. <Link href="/shop" className="text-ink underline underline-offset-4">Browse the rails</Link></p>}</section>
        <section aria-labelledby="v"><h2 id="v" className="display mb-3 text-3xl">Bookings</h2>{visits.length ? visits.map(({ bookings: b, services: s }) => <Link key={b.id} href={`/booking/${b.ref}`} className={row}><span><b>{s.name}</b><span className="block text-sm text-soft">{day(b.date)}, {clock(b.startMin)}</span></span><Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></Link>) : <p className="text-soft">Nothing booked. <Link href="/book" className="text-ink underline underline-offset-4">Book a visit</Link></p>}</section>
      </div>
    </div>
  );
}
