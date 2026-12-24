import "server-only";
import { compareSizes } from "./garment";
import { db, schema } from "@/db";
import type { Category, Product, ProductImage, Variant } from "@/db/schema";
import { and, asc, eq, inArray } from "drizzle-orm";

export type FullProduct = Product & { category: Category; images: ProductImage[]; variants: Variant[] };

function hydrate(rows: { products: Product; categories: Category }[]): FullProduct[] {
  const ids = rows.map((r) => r.products.id);
  if (!ids.length) return [];
  const images = db.select().from(schema.productImages).where(inArray(schema.productImages.productId, ids)).orderBy(asc(schema.productImages.sort)).all();
  const variants = db.select().from(schema.variants).where(inArray(schema.variants.productId, ids)).orderBy(asc(schema.variants.id)).all();
  return rows.map(({ products: p, categories: category }) => ({
    ...p, category,
    images: images.filter((i) => i.productId === p.id),
    variants: variants.filter((v) => v.productId === p.id),
  }));
}

const base = () => db.select().from(schema.products).innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId));

export const activeProducts = () => hydrate(base().where(eq(schema.products.status, "active")).orderBy(asc(schema.products.id)).all());
export const productBySlug = (slug: string) => hydrate(base().where(and(eq(schema.products.slug, slug), eq(schema.products.status, "active"))).all())[0] ?? null;
export const allCategories = () => db.select().from(schema.categories).orderBy(asc(schema.categories.sort)).all();

/** Serialisable product for client components. */
export type CardProduct = {
  id: number; slug: string; name: string; category: string; categorySlug: string; gender: Product["gender"];
  priceCents: number; compareAtCents: number | null; images: { url: string; alt: string; color: string }[];
  colors: { name: string; hex: string }[]; sizes: string[]; garment: Product["garment"]; inStock: boolean; featured: boolean;
  variants: { id: number; size: string; color: string; colorHex: string; stock: number }[];
};
export function toCard(p: FullProduct): CardProduct {
  return {
    id: p.id, slug: p.slug, name: p.name, category: p.category.name, categorySlug: p.category.slug, gender: p.gender,
    priceCents: p.priceCents, compareAtCents: p.compareAtCents, featured: p.featured, garment: p.garment,
    images: p.images.map(({ url, alt, color }) => ({ url, alt, color })),
    colors: [...new Map(p.variants.map((v) => [v.color, { name: v.color, hex: v.colorHex }])).values()],
    sizes: [...new Set(p.variants.map((v) => v.size))].sort(compareSizes),
    inStock: p.variants.some((v) => v.stock > 0),
    variants: p.variants.map(({ id, size, color, colorHex, stock }) => ({ id, size, color, colorHex, stock })),
  };
}
