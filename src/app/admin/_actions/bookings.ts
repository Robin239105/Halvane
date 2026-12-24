"use server";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { addDays, isFree, makeRef, shopNow, staffFor } from "@/lib/booking";
import { clock, day } from "@/lib/format";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { parse, refreshShop, zdate, zid, zneed, ztext } from "../_lib/form";
import { deskSlots, hoursOn } from "../_lib/hours";
import { BOOKING, bookingSteps, keysOf } from "../_lib/labels";
import { done, type FormState } from "../_lib/state";
import { atomic, stop, type Tx } from "../_lib/tx";

const { bookings, services, users } = schema;
const status = z.enum(keysOf(BOOKING) as [keyof typeof BOOKING, ...(keyof typeof BOOKING)[]]);
const noStaff = z.union([z.literal("").transform(() => undefined), zid]);
const ztime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time").transform((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)));
const when = { serviceId: zid, staffId: noStaff, date: zdate, startMin: ztime };

export async function findSlots(input: { serviceId: number; staffId?: number; date: string; ignore?: number }): Promise<number[]> {
  await requireStaff();
  const n = z.number().int().positive();
  const p = z.object({ serviceId: n, staffId: n.optional(), date: zdate, ignore: n.optional() }).safeParse(input);
  if (!p.success) return [];
  const service = db.select().from(services).where(eq(services.id, p.data.serviceId)).get();
  return service ? deskSlots(service, p.data.date, shopNow(), p.data.staffId, p.data.ignore) : [];
}

/** Works out who takes the booking, or stops with the reason nobody can. Runs inside the write transaction. */
function place(tx: Tx, v: { serviceId: number; staffId?: number; date: string; startMin: number }, ignore?: number) {
  const bad = (field: string, message: string) => stop("Not saved. Check the marked fields.", { [field]: message });
  const service = tx.select().from(services).where(eq(services.id, v.serviceId)).get() ?? bad("serviceId", "Pick a service");
  const today = shopNow().date;
  if (v.date < today) bad("date", "Choose today or a later day");
  if (v.date > addDays(today, 365)) bad("date", "Choose a day within a year");
  const h = hoursOn(v.date);
  if (!h || h.closed) bad("date", `The shop is closed on ${day(v.date, { weekday: "long" })}s`);
  const endMin = v.startMin + service.durationMin;
  if (v.startMin < h.open || endMin > h.close) bad("startMin", `Must fit between ${clock(h.open)} and ${clock(h.close)}`);
  const team = staffFor(service.department).filter((s) => !v.staffId || s.id === v.staffId);
  if (!team.length) bad("staffId", v.staffId ? "This person does not do that service" : "Nobody on the team does this service yet");
  const who = team.find((s) => isFree(s.id, v.date, v.startMin, endMin, ignore));
  if (!who) return bad("startMin", v.staffId ? `${team[0].name} is busy then` : "Everyone is busy then");
  return { serviceId: service.id, staffId: who.id, date: v.date, startMin: v.startMin, endMin, staffName: who.name };
}

export async function createBooking(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({
    ...when, name: zneed("the customer's name"), email: z.union([z.literal(""), z.email("Enter a full email, or leave it empty")], { error: "Enter a full email, or leave it empty" }),
    phone: ztext(40), note: ztext(1000),
  }), fd);
  if (p.error) return p.error;
  const v = p.data;
  const r = atomic((tx) => {
    const { staffName, ...slot } = place(tx, v);
    const email = v.email.toLowerCase();
    const userId = email ? tx.select({ id: users.id }).from(users).where(eq(sql`lower(${users.email})`, email)).get()?.id : undefined;
    const { id } = tx.insert(bookings).values({ ...slot, ref: makeRef("VS"), userId, name: v.name, email, phone: v.phone, note: v.note, status: "confirmed" }).returning({ id: bookings.id }).get();
    return { id, staffName };
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done(`Booked with ${r.value.staffName}, ${day(v.date)} at ${clock(v.startMin)}.`, `/admin/bookings/${r.value.id}`);
}

export async function moveBooking(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ id: zid, ...when }), fd);
  if (p.error) return p.error;
  const { id, ...v } = p.data;
  const r = atomic((tx) => {
    const b = tx.select().from(bookings).where(eq(bookings.id, id)).get() ?? stop("That booking no longer exists.");
    if (b.status !== "pending" && b.status !== "confirmed") stop("Only upcoming bookings can be moved. Reopen this one first.");
    const { staffName, ...slot } = place(tx, { ...v, serviceId: b.serviceId }, id);
    tx.update(bookings).set(slot).where(eq(bookings.id, id)).run();
    return staffName;
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done(`Moved to ${day(v.date)} at ${clock(v.startMin)} with ${r.value}.`);
}

export async function setBookingStatus(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ id: zid, from: status, to: status }), fd);
  if (p.error) return p.error;
  const { id, from, to } = p.data;
  const r = atomic((tx) => {
    const b = tx.select().from(bookings).where(eq(bookings.id, id)).get() ?? stop("That booking no longer exists.");
    if (b.status !== from) stop(`This booking is already "${BOOKING[b.status].label}". Reload to see it.`);
    if (!bookingSteps(b, shopNow().date).includes(to)) stop(`This booking cannot move to "${BOOKING[to].label}" now.`);
    // Reopening takes the time back, so it has to be free.
    if (to === "confirmed" && !isFree(b.staffId, b.date, b.startMin, b.endMin, id)) stop("Someone else has that time now. Make a new booking instead.");
    tx.update(bookings).set({ status: to }).where(and(eq(bookings.id, id), eq(bookings.status, from))).run();
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done({ pending: "", confirmed: "Booking confirmed.", completed: "Booking completed.", cancelled: "Booking cancelled. The time is free again.", no_show: "Marked as a no-show." }[to]);
}
