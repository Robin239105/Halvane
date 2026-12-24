"use server";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { parse, refreshShop, zid, zidOrNew, zimageOrNone, zneed, ztext, zwhole } from "../_lib/form";
import { done, type FormState } from "../_lib/state";
import { atomic, claimSlug, stop } from "../_lib/tx";
import { dropUnused } from "../_lib/uploads";

const { categories, products } = schema;
const form = z.object({ id: zidOrNew, name: zneed("a name", 60), slug: ztext(80), description: ztext(400), image: zimageOrNone, sort: zwhole(0, 9999) });

export async function saveCategory(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(form, fd);
  if (p.error) return p.error;
  const { id, ...v } = p.data;
  const r = atomic((tx) => {
    const old = id ? tx.select().from(categories).where(eq(categories.id, id)).get() ?? stop("That category no longer exists.") : null;
    const row = { ...v, slug: claimSlug(tx, categories, v.slug, v.name, id) };
    if (id) tx.update(categories).set(row).where(eq(categories.id, id)).run();
    else tx.insert(categories).values(row).run();
    return old?.image;
  });
  if (r.problem) return r.problem;
  await dropUnused([r.value]);
  refreshShop();
  return done("Category saved.", "/admin/categories");
}

export async function deleteCategory(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({ id: zid }), fd);
  if (p.error) return p.error;
  const r = atomic((tx) => {
    const used = tx.select({ id: products.id }).from(products).where(eq(products.categoryId, p.data.id)).all().length;
    if (used) stop(`Not deleted. ${used} ${used === 1 ? "product uses" : "products use"} this category. Move them first.`);
    return tx.delete(categories).where(eq(categories.id, p.data.id)).returning().get()?.image;
  });
  if (r.problem) return r.problem;
  await dropUnused([r.value]);
  refreshShop();
  return done("Category deleted.", "/admin/categories");
}
