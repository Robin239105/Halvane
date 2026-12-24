"use server";
import { db, schema } from "@/db";
import { DEPARTMENTS } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { parse, refreshShop, zflag, zid, zidOrNew, zimageOrNone, zmoney, zneed, ztext, zwhole } from "../_lib/form";
import { done, fail, type FormState } from "../_lib/state";
import { atomic, claimSlug, stop } from "../_lib/tx";
import { dropUnused } from "../_lib/uploads";

const { services, staff, bookings } = schema;

export async function saveService(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({
    id: zidOrNew, name: zneed("a name", 80), slug: ztext(100), department: z.enum(DEPARTMENTS), summary: ztext(240), description: ztext(4000),
    includes: ztext(2000).transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean)),
    durationMin: zwhole(5, 600), priceCents: zmoney, image: zimageOrNone, active: zflag, sort: zwhole(0, 9999),
  }), fd);
  if (p.error) return p.error;
  const { id, ...v } = p.data;
  const r = atomic((tx) => {
    const old = id ? tx.select().from(services).where(eq(services.id, id)).get() ?? stop("That service no longer exists.") : null;
    const row = { ...v, slug: claimSlug(tx, services, v.slug, v.name, id) };
    if (id) tx.update(services).set(row).where(eq(services.id, id)).run();
    else tx.insert(services).values(row).run();
    return old?.image;
  });
  if (r.problem) return r.problem;
  await dropUnused([r.value]);
  refreshShop();
  return done("Service saved.", "/admin/services");
}

export async function setServiceActive(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({ id: zid, active: zflag }), fd);
  if (p.error) return p.error;
  if (!db.update(services).set({ active: p.data.active }).where(eq(services.id, p.data.id)).run().changes) return fail("That service no longer exists.");
  refreshShop();
  return done(p.data.active ? "Service is bookable again." : "Service hidden. Existing bookings stay.");
}

export async function deleteService(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({ id: zid }), fd);
  if (p.error) return p.error;
  const r = atomic((tx) => {
    if (tx.select({ id: bookings.id }).from(bookings).where(eq(bookings.serviceId, p.data.id)).get()) stop("Not deleted, because bookings refer to this service. Turn it off instead.");
    return tx.delete(services).where(eq(services.id, p.data.id)).returning().get()?.image;
  });
  if (r.problem) return r.problem;
  await dropUnused([r.value]);
  refreshShop();
  return done("Service deleted.", "/admin/services");
}

export async function saveStaff(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({
    id: zidOrNew, name: zneed("a name", 80), title: ztext(80), bio: ztext(1000), active: zflag,
    departments: z.array(z.enum(DEPARTMENTS), { error: "Pick at least one department" }).min(1, "Pick at least one department"),
  }), fd);
  if (p.error) return p.error;
  const { id, ...v } = p.data;
  if (!id) db.insert(staff).values(v).run();
  else if (!db.update(staff).set(v).where(eq(staff.id, id)).run().changes) return fail("That person is no longer on the team.");
  refreshShop();
  return done("Team member saved.", "/admin/team");
}

export async function deleteStaff(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({ id: zid }), fd);
  if (p.error) return p.error;
  const r = atomic((tx) => {
    if (tx.select({ id: bookings.id }).from(bookings).where(eq(bookings.staffId, p.data.id)).get()) stop("Not deleted, because bookings refer to this person. Turn them off instead.");
    tx.delete(staff).where(eq(staff.id, p.data.id)).run();
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done("Team member deleted.", "/admin/team");
}
