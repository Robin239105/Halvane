import { setBookingStatus } from "@/app/admin/_actions/bookings";
import { BOOKING, bookingSteps } from "@/app/admin/_lib/labels";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { shopNow } from "@/lib/booking";
import { clock, date, day, duration, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { asc, eq } from "drizzle-orm";
import { Facts, RowLink, Status } from "./bits";
import { MoveBookingForm } from "./booking-form";
import { ActionButton } from "./form";

const STEP = { pending: "", confirmed: "Confirm booking", completed: "Mark as completed", no_show: "Mark as no-show", cancelled: "Cancel booking" };
const { bookings, services, staff } = schema;

export const getBooking = (id: number) => db.select({ b: bookings, s: services, who: staff.name }).from(bookings).innerJoin(services, eq(services.id, bookings.serviceId)).innerJoin(staff, eq(staff.id, bookings.staffId)).where(eq(bookings.id, id)).get();

/** One booking and everything the desk can do with it. Fills the side panel and the full page alike. */
export async function BookingDetail({ row }: { row: NonNullable<ReturnType<typeof getBooking>> }) {
  const { b, s, who } = row, today = shopNow().date, closed = b.status !== "pending" && b.status !== "confirmed";
  const admin = (await currentUser())?.role === "admin";
  const team = db.select({ id: staff.id, name: staff.name, departments: staff.departments }).from(staff).where(eq(staff.active, true)).orderBy(asc(staff.name)).all();
  const link = "underline underline-offset-4 hover:text-lacquer", block = "border-t border-line pt-5";
  return (
    <div className="grid gap-5">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h1 className="display text-2xl break-words">{b.name}</h1><Status of={BOOKING} value={b.status} /></div>
        <p className="mt-2 text-lg">{day(b.date, { weekday: "long", month: "long", day: "numeric" })}, <span className="font-semibold tabular-nums">{clock(b.startMin)} to {clock(b.endMin)}</span></p>
      </div>
      <div className="flex flex-wrap gap-2">
        {bookingSteps(b, today).map((to) => (
          <ActionButton key={to} action={setBookingStatus} data={{ id: b.id, from: b.status, to }} variant={to === "cancelled" ? "danger" : to === "no_show" || closed ? "outline" : "primary"}
            confirm={to === "cancelled" ? { title: "Cancel this booking?", body: `${b.name}, ${day(b.date)} at ${clock(b.startMin)}. The time becomes free for others. The customer is not told automatically.`, yes: "Cancel booking", no: "Keep booking" } : undefined}>
            {closed ? "Reopen booking" : STEP[to]}
          </ActionButton>
        ))}
      </div>
      {b.note && <p className="border-l-3 border-warn bg-warn/10 px-4 py-3 text-sm break-words whitespace-pre-line"><span className="block font-semibold">Note</span>{b.note}</p>}
      <div className="grid gap-x-10 gap-y-5 @3xl:grid-cols-2">
        <section className={block}><h2 className="sr-only">Booking</h2><Facts items={[["Service", admin ? <RowLink key="s" href={`/admin/services/${s.id}`}>{s.name}</RowLink> : s.name], ["With", who], ["Length", duration(b.endMin - b.startMin)], ["Price", money(s.priceCents, getSettings().currency)], ["Reference", b.ref], ["Made on", date(b.createdAt)]]} /></section>
        <section className={block}><h2 className="sr-only">Customer</h2><Facts items={[["Phone", b.phone ? <a key="p" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`} className={link}>{b.phone}</a> : "Not given"], ["Email", b.email ? <a key="e" href={`mailto:${encodeURIComponent(b.email)}`} className={link}>{b.email}</a> : "Not given"], ...(b.email ? [["History", <RowLink key="h" href={`/admin/customers/b${b.id}`}>Orders and bookings</RowLink>] as [string, React.ReactNode]] : [])]} /></section>
      </div>
      {!closed && <section className={block}><h2 className="mb-4 text-sm font-semibold">Move to another time</h2><MoveBookingForm key={`${b.date}-${b.startMin}-${b.staffId}`} id={b.id} services={[{ id: s.id, name: s.name, department: s.department, durationMin: s.durationMin }]} staff={team} today={today} start={{ serviceId: s.id, staffId: b.staffId, date: b.date < today ? today : b.date, startMin: b.startMin }} /></section>}
    </div>
  );
}
