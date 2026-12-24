import { Badge, ButtonLink } from "@/components/ui";
import { Submit } from "@/components/site/forms";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { clock, day, money } from "@/lib/format";
import { hasReceipt } from "@/lib/receipts";
import { getSettings } from "@/lib/settings";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cancelBooking } from "../../actions";
import { BOOKING_STATUS } from "@/content/status";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };
export default async function BookingPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ booked?: string }> }) {
  const { ref } = await params;
  const row = db.select().from(schema.bookings).innerJoin(schema.services, eq(schema.services.id, schema.bookings.serviceId)).innerJoin(schema.staff, eq(schema.staff.id, schema.bookings.staffId)).where(eq(schema.bookings.ref, ref)).get();
  const user = await currentUser();
  // Same answer for "missing" and "not yours", so references cannot be probed.
  if (!row || !((user && row.bookings.userId === user.id) || (await hasReceipt(ref)))) redirect("/track");
  const { bookings: b, services: s, staff: p } = row;
  const st = getSettings();
  const open = b.status === "pending" || b.status === "confirmed";
  return (
    <div className="shell grid max-w-3xl! gap-8 py-14 md:py-20">
      <h1 className="title">{open && (await searchParams).booked ? "See you then" : s.name}</h1>
      <p className="text-lg">{b.status === "pending" ? "The time is held for you. The shop will confirm it shortly, and this page will show it." : BOOKING_STATUS[b.status].text}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 border-y border-line py-6 text-lg [&>dd]:font-semibold [&>dt]:text-soft"><dt>Status</dt><dd><Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></dd><dt>Service</dt><dd>{s.name}</dd><dt>When</dt><dd>{day(b.date, { weekday: "long", month: "long", day: "numeric" })}, {clock(b.startMin)}</dd><dt>With</dt><dd>{p.name}</dd><dt>Where</dt><dd>{st.addressLine}, {st.city}</dd><dt>Pay in shop</dt><dd>{money(s.priceCents)}</dd><dt>Reference</dt><dd className="tabular-nums">{b.ref}</dd></dl>
      <p className="text-soft">Keep the reference. With your email address it opens this page from any device.</p>
      <div className="flex flex-wrap gap-3"><ButtonLink href="/shop">Browse while you wait</ButtonLink>{open && <form action={cancelBooking.bind(null, b.ref)}><Submit variant="danger" pending="Cancelling">Cancel booking</Submit></form>}</div>
    </div>
  );
}
