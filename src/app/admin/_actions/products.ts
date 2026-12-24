"use server";
import { db, schema } from "@/db";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { GARMENT_TYPES } from "@/lib/garment";
import { slugify } from "@/lib/format";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { parse, refreshShop, zflag, zid, zidOrNew, zimage, zjson, zmoney, zmoneyOrNone, zneed, ztext } from "../_lib/form";
import { done, fail, type FormState } from "../_lib/state";
import { atomic, claimSlug, stop, type Tx } from "../_lib/tx";
import { dropUnused } from "../_lib/uploads";

const { products, productImages, variants, orderItems, orders, categories } = schema;
const rowId = z.number().int().positive().nullable();
const stock = z.number({ error: "Enter a whole number" }).int("Enter a whole number").min(0, "Stock cannot be negative").max(99_999, "Must be 99999 or less");

const form = z.object({
  id: zidOrNew,
  name: zneed("a name"), slug: ztext(120), categoryId: zid,
  gender: z.enum(["women", "men", "unisex"]), status: z.enum(["draft", "active", "archived"]), featured: zflag,
  priceCents: zmoney.refine((c) => c > 0, "Enter a price above zero"), compareAtCents: zmoneyOrNone,
  summary: ztext(240), description: ztext(5000), fabric: ztext(500), care: ztext(500), fitNote: ztext(500),
  images: zjson(z.array(z.object({ id: rowId, url: zimage, alt: ztext(200), color: ztext(40) })).max(40, "Use 40 photos or fewer")),
  variants: zjson(z.array(z.object({
    id: rowId, size: zneed("a size", 20), color: zneed("a colour name", 40), colorHex: z.string().regex(/^#[0-9a-f]{6}$/i, "Pick a colour"),
    sku: ztext(60).regex(/^[\w.-]*$/, "Use letters, numbers, dots and dashes in a SKU"), stock, was: z.number().int().nullable(),
  })).max(300, "Use 300 variants or fewer")),
  garment: zjson(z.object({
    type: z.enum(GARMENT_TYPES), easeCm: z.number().min(0).max(40), length: z.number().min(0).max(1),
    sleeve: z.enum(["none", "short", "long"]).optional(), neckline: z.enum(["crew", "v", "collar", "turtle", "strap"]).optional(),
    flare: z.number().min(0).max(1).optional(), pattern: z.enum(["solid", "stripe", "check", "denim", "knit", "floral"]).optional(),
    shoe: z.enum(["sneaker", "boot", "heel", "loafer", "sandal"]).optional(),
  }).nullable()),
}).superRefine((v, ctx) => {
  const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (v.compareAtCents !== null && v.compareAtCents <= v.priceCents) bad("compareAtCents", "Must be higher than the price, or empty");
  if (v.status === "active" && !v.variants.length) bad("variants", "Add at least one size and colour before putting this on sale");
  if (v.status === "active" && !v.images.length) bad("images", "Add at least one photo before putting this on sale");
  const seen = new Set<string>(), skus = new Set<string>();
  for (const x of v.variants) {
    const key = `${x.size.toLowerCase()}|${x.color.toLowerCase()}`, sku = x.sku.toUpperCase();
    if (seen.has(key)) bad("variants", `${x.color} in ${x.size} is listed twice`);
    if (sku && skus.has(sku)) bad("variants", `SKU ${sku} is used twice`);
    seen.add(key); skus.add(sku);
  }
});

const short = (s: string, n = 3) => slugify(s).replace(/-/g, "").slice(0, n).toUpperCase();
/** NAM-WOR-BLK-M, with a number added when that is taken. */
function freeSku(tx: Tx, name: string, color: string, size: string, reserved: Set<string>) {
  const base = [...slugify(name).split("-").slice(0, 3).map((w) => short(w)), short(color), short(size, 6)].filter(Boolean).join("-") || "ITEM";
  for (let n = 1; ; n++) {
    const sku = n === 1 ? base : `${base}-${n}`;
    if (!reserved.has(sku) && !tx.select({ id: variants.id }).from(variants).where(eq(variants.sku, sku)).get()) { reserved.add(sku); return sku; }
  }
}

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(form, fd);
  if (p.error) return p.error;
  const { id: editing, images: nextImages, variants: nextVariants, ...v } = p.data;

  const r = atomic((tx) => {
    if (!tx.select({ id: categories.id }).from(categories).where(eq(categories.id, v.categoryId)).get()) stop("Not saved. Check the marked fields.", { categoryId: "Pick a category" });
    const row = { ...v, slug: claimSlug(tx, products, v.slug, v.name, editing) };
    const id = editing
      ? tx.update(products).set(row).where(eq(products.id, editing)).returning({ id: products.id }).get()?.id ?? stop("That product no longer exists.")
      : tx.insert(products).values(row).returning({ id: products.id }).get().id;

    // Images: ids stay put, order comes from the list.
    const oldImages = tx.select().from(productImages).where(eq(productImages.productId, id)).all();
    const keptImages = new Set(nextImages.map((i) => i.id));
    for (const o of oldImages) if (!keptImages.has(o.id)) tx.delete(productImages).where(eq(productImages.id, o.id)).run();
    const named = new Set(nextVariants.map((x) => x.color));
    nextImages.forEach((i, sort) => {
      const color = named.has(i.color) ? i.color : "";
      if (i.id && oldImages.some((o) => o.id === i.id)) tx.update(productImages).set({ alt: i.alt, color, sort }).where(eq(productImages.id, i.id)).run();
      else tx.insert(productImages).values({ productId: id, url: i.url, alt: i.alt, color, sort }).run();
    });

    // Variants: bags and orders refer to these ids, so they are updated in place.
    const old = new Map(tx.select().from(variants).where(eq(variants.productId, id)).all().map((o) => [o.id, o]));
    const kept = new Set(nextVariants.map((x) => x.id));
    const gone = [...old.values()].filter((o) => !kept.has(o.id));
    if (gone.length) {
      const open = tx.select({ size: orderItems.size, color: orderItems.color }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId))
        .where(and(inArray(orderItems.variantId, gone.map((g) => g.id)), inArray(orders.status, ["new", "packing", "ready", "shipped"]))).get();
      if (open) stop("Not saved. Check the marked fields.", { variants: `${open.color} in ${open.size} is on an open order. Set its stock to 0 instead of removing it.` });
      tx.delete(variants).where(inArray(variants.id, gone.map((g) => g.id))).run();
    }
    // Park the unique columns first, so sizes, colours and SKUs can swap places.
    for (const x of nextVariants) if (x.id) {
      if (!old.has(x.id)) stop("Someone changed these variants while you were editing. Reload the page and try again.");
      tx.update(variants).set({ size: `~${x.id}`, sku: `~${x.id}` }).where(eq(variants.id, x.id)).run();
    }
    const reserved = new Set(nextVariants.map((x) => x.sku.toUpperCase()).filter(Boolean));
    for (const x of nextVariants) {
      let sku = x.sku.toUpperCase();
      if (!sku) sku = freeSku(tx, v.name, x.color, x.size, reserved);
      else if (tx.select({ id: variants.id }).from(variants).where(eq(variants.sku, sku)).get()) stop("Not saved. Check the marked fields.", { variants: `SKU ${sku} already belongs to another product` });
      const values = { size: x.size, color: x.color, colorHex: x.colorHex.toLowerCase(), sku };
      const before = x.id ? old.get(x.id) : null;
      if (!before) { tx.insert(variants).values({ ...values, productId: id, stock: x.stock }).run(); continue; }
      const changed = x.stock !== x.was;
      if (changed && before.stock !== x.was) stop("Not saved. Check the marked fields.", { variants: `Stock of ${x.color} in ${x.size} went to ${before.stock} while you were editing. Reload to see it.` });
      tx.update(variants).set(changed ? { ...values, stock: x.stock } : values).where(eq(variants.id, before.id)).run();
    }
    return { id, dropped: oldImages.filter((o) => !keptImages.has(o.id)).map((o) => o.url) };
  });
  if (r.problem) return r.problem;
  await dropUnused(r.value.dropped);
  refreshShop();
  return done("Product saved.", editing ? undefined : `/admin/products/${r.value.id}`);
}

export async function duplicateProduct(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ id: zid }), fd);
  if (p.error) return p.error;
  const r = atomic((tx) => {
    const src = tx.select().from(products).where(eq(products.id, p.data.id)).get() ?? stop("That product no longer exists.");
    const { id: _id, createdAt: _at, ...rest } = src;
    let slug = `${src.slug}-copy`;
    for (let n = 2; tx.select({ id: products.id }).from(products).where(eq(products.slug, slug)).get(); n++) slug = `${src.slug}-copy-${n}`;
    const id = tx.insert(products).values({ ...rest, name: `${src.name} copy`, slug, status: "draft", featured: false }).returning({ id: products.id }).get().id;
    for (const { url, alt, color, sort } of tx.select().from(productImages).where(eq(productImages.productId, src.id)).all()) tx.insert(productImages).values({ productId: id, url, alt, color, sort }).run();
    const reserved = new Set<string>();
    for (const { size, color, colorHex } of tx.select().from(variants).where(eq(variants.productId, src.id)).orderBy(variants.id).all())
      tx.insert(variants).values({ productId: id, size, color, colorHex, stock: 0, sku: freeSku(tx, `${src.name} copy`, color, size, reserved) }).run();
    return id;
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done("Copied as a draft with no stock. Rename it, then set stock.", `/admin/products/${r.value}`);
}

export async function setProductStatus(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ id: zid, status: z.enum(["draft", "archived"]) }), fd);
  if (p.error) return p.error;
  const hit = db.update(products).set({ status: p.data.status }).where(eq(products.id, p.data.id)).run().changes;
  if (!hit) return fail("That product no longer exists.");
  refreshShop();
  return done(p.data.status === "archived" ? "Product archived. It is hidden from the shop." : "Product restored as a draft.");
}

export async function deleteProduct(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({ id: zid }), fd);
  if (p.error) return p.error;
  const { id } = p.data;
  const r = atomic((tx) => {
    if (tx.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.productId, id)).get()) {
      tx.update(products).set({ status: "archived" }).where(eq(products.id, id)).run();
      return null;
    }
    const urls = tx.select({ url: productImages.url }).from(productImages).where(eq(productImages.productId, id)).all().map((i) => i.url);
    tx.delete(products).where(eq(products.id, id)).run();
    return urls;
  });
  if (r.problem) return r.problem;
  if (r.value) await dropUnused(r.value);
  refreshShop();
  return r.value ? done("Product deleted.", "/admin/products") : done("This product has been ordered, so it was archived instead of deleted.");
}

export async function saveStock(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ changes: zjson(z.array(z.object({ id: z.number().int().positive(), was: z.number().int(), stock })).min(1, "Nothing has changed").max(1000)) }), fd);
  if (p.error) return fail(p.error.errors?.changes ?? "Not saved.", p.error.errors);
  const r = atomic((tx) => {
    for (const c of p.data.changes) {
      const now = tx.select().from(variants).where(eq(variants.id, c.id)).get() ?? stop("One of these variants no longer exists. Reload the page.");
      if (now.stock !== c.was) stop(`Not saved. Stock of ${now.sku} went to ${now.stock} while you were editing. Reload to see it.`);
      tx.update(variants).set({ stock: c.stock }).where(eq(variants.id, c.id)).run();
    }
  });
  if (r.problem) return r.problem;
  refreshShop();
  return done(p.data.changes.length === 1 ? "Stock saved for 1 variant." : `Stock saved for ${p.data.changes.length} variants.`);
}
