"use server";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { parse, refreshShop, zid, zneed } from "../_lib/form";
import { done, type FormState } from "../_lib/state";
import { atomic, stop } from "../_lib/tx";

const { users, sessions } = schema;
const password = z.string().min(10, "Use at least 10 characters").max(200, "Use 200 characters or fewer");
/** Customers share the users table, so every change here is limited to people who can log in to the admin. */
const isTeam = (id: number) => and(eq(users.id, id), ne(users.role, "customer"));

export async function addLogin(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({ name: zneed("a name"), email: z.email("Enter a full email").trim().toLowerCase().max(200), role: z.enum(["staff", "admin"]), password }), fd);
  if (p.error) return p.error;
  const { password: plain, ...v } = p.data, passwordHash = await hashPassword(plain);
  const r = atomic((tx) => {
    if (tx.select({ id: users.id }).from(users).where(eq(sql`lower(${users.email})`, v.email)).get()) stop("Not saved. Check the marked fields.", { email: "This email already has an account. Use another." });
    tx.insert(users).values({ ...v, passwordHash }).run();
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done(`${v.name} can log in now. Tell them the password yourself, it is not emailed.`);
}

export async function resetLogin(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const p = parse(z.object({ id: zid, password }), fd);
  if (p.error) return p.error;
  const { id } = p.data, passwordHash = await hashPassword(p.data.password);
  const r = atomic((tx) => {
    if (id === me.id) stop("Change your own password from your menu, top right.");
    if (!tx.update(users).set({ passwordHash }).where(isTeam(id)).run().changes) stop("That login no longer exists.");
    tx.delete(sessions).where(eq(sessions.userId, id)).run();
  });
  if (r.problem) return r.problem;
  return done("New password saved. They are logged out everywhere until they use it.");
}

export async function removeLogin(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const p = parse(z.object({ id: zid }), fd);
  if (p.error) return p.error;
  // Nobody can remove themselves, so there is always an admin left.
  if (p.data.id === me.id) return { ok: false, message: "You cannot remove your own login." };
  const gone = db.delete(users).where(isTeam(p.data.id)).returning({ name: users.name }).get();
  refreshShop();
  return gone ? done(`${gone.name} can no longer log in.`) : { ok: false, message: "That login no longer exists." };
}
