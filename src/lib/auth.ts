import "server-only";
import { db, schema } from "@/db";
import { and, eq, gt } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const COOKIE = "halvane_session";
const DAYS = 30;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + DAYS * 864e5);
  db.insert(schema.sessions).values({ tokenHash: hash(token), userId, expiresAt }).run();
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires: expiresAt,
    secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, hash(token))).run();
  jar.delete(COOKIE);
}

export type SessionUser = { id: number; email: string; name: string; role: "customer" | "staff" | "admin" };

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { id, email, name, role } = schema.users;
  return db.select({ id, email, name, role }).from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.tokenHash, hash(token)), gt(schema.sessions.expiresAt, new Date()))).get() ?? null;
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
