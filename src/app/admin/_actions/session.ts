"use server";
import { db, schema } from "@/db";
import { endSession, requireStaff, startSession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { eq, lt, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { parse } from "../_lib/form";
import { done, fail, type FormState } from "../_lib/state";
import { clearAttempts, takeAttempt } from "../_lib/throttle";

const WRONG = "That email and password do not match a staff account.";
const WAIT = "Too many attempts. Wait 10 minutes, then try again.";
// Unknown emails are checked against this, so they take as long as real ones.
let decoy: Promise<string> | undefined;

/** The one action without requireStaff: it is how you become one. */
export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const input = z.object({ email: z.string().trim().toLowerCase().max(200), password: z.string().max(200) })
    .safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!input.success || !input.data.email || !input.data.password) return fail("Enter your email and password.");
  const { email, password } = input.data;
  if (!takeAttempt(`login:${email}`)) return fail(WAIT);
  const user = db.select().from(schema.users).where(eq(sql`lower(${schema.users.email})`, email)).get();
  const matches = await verifyPassword(password, user?.passwordHash ?? (await (decoy ??= hashPassword(crypto.randomUUID()))));
  if (!user || !matches || user.role === "customer") return fail(WRONG);
  clearAttempts(`login:${email}`);
  db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date())).run();
  await endSession();
  await startSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await requireStaff();
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireStaff();
  const p = parse(z.object({
    current: z.string().min(1, "Enter your current password").max(200),
    next: z.string().min(10, "Use at least 10 characters").max(200, "Use 200 characters or fewer"),
    again: z.string().max(200),
  }).refine((v) => v.next === v.again, { path: ["again"], message: "The two new passwords do not match" }), fd);
  if (p.error) return p.error;
  if (!takeAttempt(`password:${me.id}`)) return fail(WAIT);
  const row = db.select({ hash: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, me.id)).get();
  if (!row || !(await verifyPassword(p.data.current, row.hash))) return fail("Password not changed.", { current: "That is not your current password" });
  clearAttempts(`password:${me.id}`);
  const passwordHash = await hashPassword(p.data.next);
  db.transaction((tx) => {
    tx.update(schema.users).set({ passwordHash }).where(eq(schema.users.id, me.id)).run();
    tx.delete(schema.sessions).where(eq(schema.sessions.userId, me.id)).run();
  });
  await startSession(me.id);
  return done("Password changed. Every other device has been logged out.");
}
