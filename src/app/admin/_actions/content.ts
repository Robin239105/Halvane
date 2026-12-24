"use server";
import { db, schema } from "@/db";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { parse, refreshShop, zdate, zflag, zid, zidOrNew, zimageOrNone, zmoney, zmoneyOrNone, zneed, ztext } from "../_lib/form";
import { done, fail, type FormState } from "../_lib/state";
import { atomic, claimSlug, stop } from "../_lib/tx";
import { dropUnused } from "../_lib/uploads";

const { posts, reviews, messages, coupons, subscribers } = schema;
const justId = z.object({ id: zid });

export async function savePost(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({
    id: zidOrNew, title: zneed("a title", 140), slug: ztext(140), excerpt: ztext(300), body: ztext(50_000), image: zimageOrNone, status: z.enum(["draft", "published"]),
  }).refine((v) => v.status === "draft" || v.body, { path: ["body"], message: "Write something before publishing" }), fd);
  if (p.error) return p.error;
  const { id, ...v } = p.data;
  const r = atomic((tx) => {
    const old = id ? tx.select().from(posts).where(eq(posts.id, id)).get() ?? stop("That article no longer exists.") : null;
    const row = { ...v, slug: claimSlug(tx, posts, v.slug, v.title, id), publishedAt: old?.publishedAt ?? (v.status === "published" ? new Date() : null) };
    const saved = id ? (tx.update(posts).set(row).where(eq(posts.id, id)).run(), id) : tx.insert(posts).values(row).returning({ id: posts.id }).get().id;
    return { saved, image: old?.image };
  });
  if (r.problem) return r.problem;
  await dropUnused([r.value.image]);
  refreshShop();
  return done(v.status === "published" ? "Article published." : "Draft saved.", id ? undefined : `/admin/journal/${r.value.saved}`);
}

export async function deletePost(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(justId, fd);
  if (p.error) return p.error;
  const old = db.delete(posts).where(eq(posts.id, p.data.id)).returning().get();
  await dropUnused([old?.image]);
  refreshShop();
  return done("Article deleted.", "/admin/journal");
}

export async function moderateReview(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ id: zid, status: z.enum(["published", "rejected"]) }), fd);
  if (p.error) return p.error;
  if (!db.update(reviews).set({ status: p.data.status }).where(eq(reviews.id, p.data.id)).run().changes) return fail("That review no longer exists.");
  refreshShop();
  return done(p.data.status === "published" ? "Review published." : "Review rejected. It is not shown in the shop.");
}

export async function saveCoupon(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({
    id: zidOrNew, code: ztext(30).toUpperCase().regex(/^[A-Z0-9-]{3,}$/, "Use 3 or more letters, numbers or dashes"), type: z.enum(["percent", "fixed"]), value: z.string().trim(),
    minSubtotalCents: zmoneyOrNone, active: zflag, expiresOn: z.union([z.literal(""), zdate], { error: "Choose a date" }),
  }).transform((v, ctx) => {
    const n = v.type === "percent" ? z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().min(1).max(100)).safeParse(v.value) : zmoney.pipe(z.number().min(1)).safeParse(v.value);
    if (!n.success) { ctx.addIssue({ code: "custom", path: ["value"], message: v.type === "percent" ? "Enter a whole percent from 1 to 100" : "Enter an amount like 10 or 12.50" }); return z.NEVER; }
    return { ...v, value: n.data };
  }), fd);
  if (p.error) return p.error;
  const { id, expiresOn, minSubtotalCents, ...v } = p.data;
  // Works until the end of the chosen day, shop time.
  const row = { ...v, minSubtotalCents: minSubtotalCents ?? 0, expiresAt: expiresOn ? new Date(`${expiresOn}T23:59:59`) : null };
  const r = atomic((tx) => {
    if (tx.select({ id: coupons.id }).from(coupons).where(id ? and(eq(coupons.code, v.code), ne(coupons.id, id)) : eq(coupons.code, v.code)).get()) stop("Not saved. Check the marked fields.", { code: "Another coupon already uses this code" });
    if (!id) tx.insert(coupons).values(row).run();
    else if (!tx.update(coupons).set(row).where(eq(coupons.id, id)).run().changes) stop("That coupon no longer exists.");
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done("Coupon saved.", "/admin/coupons");
}

export async function deleteCoupon(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(justId, fd);
  if (p.error) return p.error;
  db.delete(coupons).where(eq(coupons.id, p.data.id)).run();
  refreshShop();
  return done("Coupon deleted.", "/admin/coupons");
}

export async function setHandled(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ id: zid, handled: zflag }), fd);
  if (p.error) return p.error;
  if (!db.update(messages).set({ handled: p.data.handled }).where(eq(messages.id, p.data.id)).run().changes) return fail("That message no longer exists.");
  refreshShop();
  return done(p.data.handled ? "Marked as handled." : "Back in the inbox.");
}

export async function removeSubscriber(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(justId, fd);
  if (p.error) return p.error;
  db.delete(subscribers).where(eq(subscribers.id, p.data.id)).run();
  refreshShop();
  return done("Subscriber removed.");
}
