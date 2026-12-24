import "server-only";
import { isFree, staffFor } from "@/lib/booking";
import type { Department } from "@/db/schema";
import { getSettings } from "@/lib/settings";

export const hoursOn = (date: string) => getSettings().hours[new Date(`${date}T00:00:00Z`).getUTCDay()];

/**
 * Free half-hour starts for staff working the desk. Unlike the public freeSlots there is no one-hour notice,
 * and when moving a booking its own time counts as free.
 */
export function deskSlots(service: { durationMin: number; department: Department }, date: string, now: { date: string; min: number }, staffId?: number, ignore?: number) {
  const h = hoursOn(date);
  if (!h || h.closed || date < now.date) return [];
  const team = staffFor(service.department).filter((s) => !staffId || s.id === staffId);
  const out: number[] = [];
  for (let t = h.open; t + service.durationMin <= h.close; t += 30) {
    if (date === now.date && t + 30 <= now.min) continue;
    if (team.some((s) => isFree(s.id, date, t, t + service.durationMin, ignore))) out.push(t);
  }
  return out;
}
