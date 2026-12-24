import "server-only";
import { headers } from "next/headers";

const hits = new Map<string, { n: number; reset: number }>();

/** Per-process limiter for public forms. Returns false once a visitor passes `max` in the window. */
export async function allow(name: string, max: number, minutes = 10) {
  const h = await headers();
  const key = `${name}:${h.get("x-forwarded-for")?.split(",")[0] ?? "local"}`;
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const cur = hits.get(key);
  if (!cur || cur.reset < now) { hits.set(key, { n: 1, reset: now + minutes * 6e4 }); return true; }
  return ++cur.n <= max;
}
