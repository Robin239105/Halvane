"use server";
import { db, schema } from "@/db";
import { photosIn } from "@/lib/colors";
import { currentUser, endSession, startSession } from "@/lib/auth";
import { freeSlots, isFree, makeRef } from "@/lib/booking";
import { allow } from "@/lib/limit";
import { hashPassword, verifyPassword } from "@/lib/password";
import { couponDiscount, shippingFor } from "@/lib/pricing";
import { hasReceipt, rememberReceipt } from "@/lib/receipts";
import { getSettings } from "@/lib/settings";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> };

const text = (max: number, msg = "Fill this in") => z.string().trim().min(1, msg).max(max);
const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter an email like name@example.com"));
const TOO_MANY: FormState = { message: "Too many tries. Wait a few minutes and try again." };

function parse<T extends z.ZodType>(shape: T, form: FormData): { data: z.infer<T>; fail?: never } | { data?: never; fail: FormState } {
  const raw = Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string"));
  const r = shape.safeParse(raw);
  if (r.success) return { data: r.data };
  const errors: Record<string, string> = {};
  for (const i of r.error.issues) errors[String(i.path[0])] ??= i.message;
  const { password: _omit, ...values } = raw;
  return { fail: { errors, values, message: "Check the highlighted fields." } };
}

/* ---------- accounts ---------- */
const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])/.test(v) ? v : "/account");

export async function register(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("register", 10))) return TOO_MANY;
  const { data, fail } = parse(z.object({ name: text(80), email, password: z.string().min(8, "Use at least 8 characters").max(200) }), form);
  if (fail) return fail;
  const passwordHash = await hashPassword(data.password);
  const row = db.insert(schema.users).values({ name: data.name, email: data.email, passwordHash }).onConflictDoNothing().returning().get();
  if (!row) return { errors: { email: "There is already an account with this email. Sign in instead." }, values: { name: data.name, email: data.email } };
  await startSession(row.id);
  redirect(safeNext(form.get("next")));
}

const NO_USER = "00000000000000000000000000000000:" + "0".repeat(128);
export async function login(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("login", 10))) return TOO_MANY;
  const { data, fail } = parse(z.object({ email, password: text(200) }), form);
  if (fail) return fail;
  const user = db.select().from(schema.users).where(eq(schema.users.email, data.email)).get();
  const ok = await verifyPassword(data.password, user?.passwordHash ?? NO_USER);
  if (!user || !ok) return { message: "That email and password do not match.", values: { email: data.email } };
  await startSession(user.id);
  redirect(safeNext(form.get("next")));
}
export async function logout() { await endSession(); redirect("/"); }

/* ---------- small forms ---------- */
export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("subscribe", 5))) return TOO_MANY;
  const { data, fail } = parse(z.object({ email }), form);
  if (fail) return { ...fail, message: fail.errors?.email };
  db.insert(schema.subscribers).values(data).onConflictDoNothing().run();
  return { ok: true, message: "You are on the list." };
}

export async function sendMessage(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("contact", 5))) return TOO_MANY;
  const { data, fail } = parse(z.object({ name: text(80), email, topic: text(60), body: text(3000, "Tell us how we can help") }), form);
  if (fail) return fail;
  db.insert(schema.messages).values(data).run();
  return { ok: true, message: "Thanks, your message is with the shop team." };
}

export async function addReview(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("review", 5))) return TOO_MANY;
  const { data, fail } = parse(z.object({ productId: z.coerce.number().int(), name: text(60), rating: z.coerce.number({ error: "Pick a rating" }).int().min(1, "Pick a rating").max(5), body: text(2000, "Write a line or two") }), form);
  if (fail) return fail;
  if (!db.select().from(schema.products).where(eq(schema.products.id, data.productId)).get()) return { message: "We could not find that product." };
  const user = await currentUser();
  const bought = user && db.select({ id: schema.orderItems.id }).from(schema.orderItems)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
    .where(and(eq(schema.orders.userId, user.id), eq(schema.orderItems.productId, data.productId), eq(schema.orders.status, "completed"))).get();
  db.insert(schema.reviews).values({ ...data, userId: user?.id, verified: Boolean(bought) }).run();
  return { ok: true, message: "Thank you. Your review will appear once we have read it." };
}

/* ---------- checkout ---------- */
const lines = z.array(z.object({ variantId: z.number().int(), qty: z.number().int().min(1).max(10) })).min(1).max(50)
  .refine((l) => new Set(l.map((x) => x.variantId)).size === l.length);
const findCoupon = (code: string) => db.select().from(schema.coupons).where(eq(schema.coupons.code, code.trim().toUpperCase())).get();

export async function checkCoupon(code: string, subtotalCents: number) {
  if (!(await allow("coupon", 20))) return { discount: 0, error: TOO_MANY.message };
  return couponDiscount(findCoupon(String(code).slice(0, 40)), Number(subtotalCents) || 0);
}

class Problem extends Error {}

export async function placeOrder(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("order", 10))) return TOO_MANY;
  const optional = (n: number) => z.string().trim().max(n).default("");
  const { data, fail } = parse(z.object({
    name: text(80), email, phone: text(30, "We need a number for the courier or the shop desk"), fulfilment: z.enum(["delivery", "collect"]),
    line1: optional(120), line2: optional(120), city: optional(80), region: optional(80), postcode: optional(20), country: optional(60),
    note: optional(500), coupon: optional(40), items: z.string(), expected: z.coerce.number().int(),
  }).superRefine((v, ctx) => {
    if (v.fulfilment === "delivery") for (const k of ["line1", "city", "postcode", "country"] as const) if (!v[k]) ctx.addIssue({ code: "custom", path: [k], message: "Needed for delivery" });
  }), form);
  if (fail) return fail;
  const values = Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string"));
  let items: z.infer<typeof lines>;
  try { items = lines.parse(JSON.parse(data.items)); } catch { return { message: "Your bag looks empty. Add something first.", values }; }

  const user = await currentUser();
  const settings = getSettings();
  const number = makeRef("HV");
  try {
    db.transaction((tx) => {
      const rows = tx.select().from(schema.variants).innerJoin(schema.products, eq(schema.products.id, schema.variants.productId))
        .where(and(inArray(schema.variants.id, items.map((i) => i.variantId)), eq(schema.products.status, "active"))).all();
      const picked = items.map((i) => {
        const row = rows.find((r) => r.variants.id === i.variantId);
        if (!row) throw new Problem("Something in your bag is no longer sold. Remove it and try again.");
        return { ...row, qty: i.qty };
      });
      const subtotal = picked.reduce((n, p) => n + p.products.priceCents * p.qty, 0);
      const coupon = data.coupon ? couponDiscount(findCoupon(data.coupon), subtotal) : { discount: 0 };
      if (coupon.error) throw new Problem(coupon.error);
      const shipping = shippingFor(data.fulfilment, subtotal - coupon.discount, settings);
      const total = subtotal - coupon.discount + shipping;
      if (total !== data.expected) throw new Problem("A price changed while you were shopping. Refresh your bag to see the new total, then order again.");

      const order = tx.insert(schema.orders).values({
        number, userId: user?.id, name: data.name, email: data.email, phone: data.phone, fulfilment: data.fulfilment,
        payment: data.fulfilment === "collect" ? "in_store" : "on_delivery", note: data.note,
        address: data.fulfilment === "delivery" ? { line1: data.line1, line2: data.line2, city: data.city, region: data.region, postcode: data.postcode, country: data.country } : null,
        subtotalCents: subtotal, discountCents: coupon.discount, shippingCents: shipping, totalCents: total, couponCode: data.coupon ? data.coupon.toUpperCase() : null,
      }).returning().get();
      for (const p of picked) {
        // Conditional decrement: two shoppers can never buy the same last piece.
        const took = tx.update(schema.variants).set({ stock: sql`${schema.variants.stock} - ${p.qty}` })
          .where(and(eq(schema.variants.id, p.variants.id), gte(schema.variants.stock, p.qty))).run();
        if (!took.changes) throw new Problem(`${p.products.name} in ${p.variants.size} has ${p.variants.stock ? `only ${p.variants.stock} left` : "just sold out"}. Update your bag and try again.`);
        const [image] = photosIn(tx.select().from(schema.productImages).where(eq(schema.productImages.productId, p.products.id)).orderBy(schema.productImages.sort).all(), p.variants.color);
        tx.insert(schema.orderItems).values({ orderId: order.id, productId: p.products.id, variantId: p.variants.id, name: p.products.name, size: p.variants.size, color: p.variants.color, image: image?.url ?? "", priceCents: p.products.priceCents, qty: p.qty }).run();
      }
    }, { behavior: "immediate" });
  } catch (e) {
    if (e instanceof Problem) return { message: e.message, values };
    throw e;
  }
  await rememberReceipt(number);
  revalidatePath("/", "layout");
  redirect(`/order/${number}?placed=1`);
}

export async function trackOrder(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("track", 10))) return TOO_MANY;
  const { data, fail } = parse(z.object({ number: text(40, "Enter the number from your order or booking"), email }), form);
  if (fail) return fail;
  const ref = data.number.toUpperCase();
  const order = db.select().from(schema.orders).where(and(eq(schema.orders.number, ref), eq(schema.orders.email, data.email))).get();
  const booking = !order && db.select().from(schema.bookings).where(and(eq(schema.bookings.ref, ref), eq(schema.bookings.email, data.email))).get();
  if (!order && !booking) return { message: "Nothing matches that number and email. Check both and try again.", values: { number: data.number, email: data.email } };
  await rememberReceipt(ref);
  redirect(order ? `/order/${ref}` : `/booking/${ref}`);
}

/* ---------- bookings ---------- */
const activeService = (id: number) => db.select().from(schema.services).where(and(eq(schema.services.id, id), eq(schema.services.active, true))).get();

export async function getSlots(serviceId: number, date: string, staffId?: number) {
  const { serviceId: s, date: d, staffId: st } = z.object({ serviceId: z.number().int(), date: z.iso.date(), staffId: z.number().int().optional() }).parse({ serviceId, date, staffId });
  const service = activeService(s);
  return service ? freeSlots(service, d, st).map((x) => x.startMin) : [];
}

export async function book(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("book", 10))) return TOO_MANY;
  const { data, fail } = parse(z.object({
    serviceId: z.coerce.number().int(), staffId: z.coerce.number().int().default(0), date: z.iso.date("Pick a day"), startMin: z.coerce.number({ error: "Pick a time" }).int(),
    name: text(80), email, phone: text(30, "We call only if something changes"), note: z.string().trim().max(500).default(""),
  }), form);
  if (fail) return fail;
  const service = activeService(data.serviceId);
  if (!service) return { message: "That service is not available right now." };
  const user = await currentUser();
  const ref = makeRef("VS");
  const done = db.transaction((tx) => {
    const slot = freeSlots(service, data.date, data.staffId || undefined).find((s) => s.startMin === data.startMin);
    const endMin = data.startMin + service.durationMin;
    const staffId = slot?.staffIds.find((id) => isFree(id, data.date, data.startMin, endMin));
    if (!staffId) return false;
    tx.insert(schema.bookings).values({ ref, serviceId: service.id, staffId, userId: user?.id, date: data.date, startMin: data.startMin, endMin, name: data.name, email: data.email, phone: data.phone, note: data.note }).run();
    return true;
  }, { behavior: "immediate" });
  if (!done) return { message: "Someone just took that time. Pick another and we will hold it for you.", values: { name: data.name, email: data.email, phone: data.phone, note: data.note } };
  await rememberReceipt(ref);
  revalidatePath("/", "layout");
  redirect(`/booking/${ref}?booked=1`);
}

export async function cancelBooking(ref: string) {
  const row = db.select().from(schema.bookings).where(eq(schema.bookings.ref, String(ref))).get();
  const user = await currentUser();
  if (!row || !((user && row.userId === user.id) || (await hasReceipt(row.ref)))) return;
  db.update(schema.bookings).set({ status: "cancelled" }).where(and(eq(schema.bookings.id, row.id), inArray(schema.bookings.status, ["pending", "confirmed"]))).run();
  revalidatePath("/", "layout");
}
