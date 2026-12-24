import "server-only";
import { db, schema } from "@/db";
import type { Department } from "@/db/schema";
import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { getSettings } from "./settings";

const STEP = 30;
export const BOOK_AHEAD_DAYS = 60;
const HOLDING = ["pending", "confirmed", "completed"] as const; // statuses that hold the time

const pad = (n: number) => String(n).padStart(2, "0");
/** Shop-local "now". The server is expected to run in the shop's time zone (set TZ). */
export function shopNow() {
  const d = new Date();
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, min: d.getHours() * 60 + d.getMinutes() };
}
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const makeRef = (prefix: string) => `${prefix}-${randomBytes(5).toString("hex").toUpperCase()}`;

export const staffFor = (dept: Department) =>
  db.select().from(schema.staff).where(eq(schema.staff.active, true)).all().filter((s) => s.departments.includes(dept));

export type Slot = { startMin: number; staffIds: number[] };

/** Free start times on a day. staffId narrows to one person. */
export function freeSlots(service: { durationMin: number; department: Department }, date: string, staffId?: number): Slot[] {
  const now = shopNow();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < now.date || date > addDays(now.date, BOOK_AHEAD_DAYS)) return [];
  const hours = getSettings().hours[new Date(`${date}T00:00:00Z`).getUTCDay()];
  if (!hours || hours.closed) return [];
  const team = staffFor(service.department).filter((s) => !staffId || s.id === staffId);
  if (!team.length) return [];
  const busy = db.select().from(schema.bookings)
    .where(and(eq(schema.bookings.date, date), inArray(schema.bookings.staffId, team.map((s) => s.id)), inArray(schema.bookings.status, HOLDING))).all();
  const slots: Slot[] = [];
  for (let start = hours.open; start + service.durationMin <= hours.close; start += STEP) {
    if (date === now.date && start < now.min + 60) continue; // one hour's notice
    const end = start + service.durationMin;
    const staffIds = team.filter((s) => !busy.some((b) => b.staffId === s.id && b.startMin < end && b.endMin > start)).map((s) => s.id);
    if (staffIds.length) slots.push({ startMin: start, staffIds });
  }
  return slots;
}

/** True when nobody else holds that person for the period. Call inside the same transaction as the write. */
export function isFree(staffId: number, date: string, startMin: number, endMin: number, ignoreBookingId?: number) {
  return !db.select({ id: schema.bookings.id }).from(schema.bookings).where(and(
    eq(schema.bookings.staffId, staffId), eq(schema.bookings.date, date), inArray(schema.bookings.status, HOLDING),
    lt(schema.bookings.startMin, endMin), gt(schema.bookings.endMin, startMin),
  )).all().some((b) => b.id !== ignoreBookingId);
}
