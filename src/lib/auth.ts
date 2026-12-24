import "server-only";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const COOKIE = "halvane_session";
const DAYS = 30;

/**
 * The session is a signed cookie, not a row, because the next request may reach another server process.
 * The key is the stored password hash, so a new password or a removed account ends every session at once.
 */
const sign = (body: string, passwordHash: string) => createHmac("sha256", passwordHash).update(body).digest();

export async function startSession(userId: number) {
  const user = db.select({ key: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, userId)).get();
  if (!user) return;
  const expires = Date.now() + DAYS * 864e5, body = `${userId}.${expires}`;
  (await cookies()).set(COOKIE, `${body}.${sign(body, user.key).toString("base64url")}`, {
    httpOnly: true, sameSite: "lax", path: "/", expires,
    secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
  });
}

export async function endSession() { (await cookies()).delete(COOKIE); }

export type SessionUser = { id: number; email: string; name: string; role: "customer" | "staff" | "admin" };

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const [, id, expires, mac] = (await cookies()).get(COOKIE)?.value.match(/^(\d{1,12})\.(\d{1,15})\.([\w-]{43})$/) ?? [];
  if (!mac || Number(expires) < Date.now()) return null;
  const user = db.select().from(schema.users).where(eq(schema.users.id, Number(id))).get();
  if (!user || !timingSafeEqual(Buffer.from(mac, "base64url"), sign(`${id}.${expires}`, user.passwordHash))) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
});

/** Every admin page AND every admin server action starts with one of these two. Staff: daily work. */
export async function requireStaff(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user || user.role === "customer") redirect("/admin/login");
  return user;
}
/** Admins only: sales, coupons, services, team, journal, subscribers, categories, settings and logins. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireStaff();
  if (user.role !== "admin") redirect("/admin/no-access");
  return user;
}
