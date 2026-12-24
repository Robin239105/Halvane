"use server";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { clock, day } from "@/lib/format";
import { desc, or, sql } from "drizzle-orm";
import { listCustomers } from "../_lib/customers";
import { contains } from "../_lib/form";
import { BOOKING, ORDER } from "../_lib/labels";

export type Hit = { kind: "Order" | "Booking" | "Customer" | "Product"; label: string; detail: string; href: string };

/** The search box that opens with Cmd K: a few of each, newest first. */
export async function searchDesk(input: string): Promise<Hit[]> {
  await requireStaff();
  const q = String(input).trim().slice(0, 100), { orders, bookings, products, variants } = schema, few = 5;
  if (q.length < 2) return [];
  return [
    ...db.select().from(orders).where(or(contains(orders.number, q), contains(orders.name, q), contains(orders.email, q))).orderBy(desc(orders.id)).limit(few).all()
      .map((o): Hit => ({ kind: "Order", label: `${o.number}, ${o.name}`, detail: ORDER[o.status].label, href: `/admin/orders/${o.id}` })),
    ...db.select().from(bookings).where(or(contains(bookings.ref, q), contains(bookings.name, q), contains(bookings.email, q), contains(bookings.phone, q))).orderBy(desc(bookings.date), desc(bookings.startMin)).limit(few).all()
      .map((b): Hit => ({ kind: "Booking", label: `${b.name}, ${day(b.date)} at ${clock(b.startMin)}`, detail: BOOKING[b.status].label, href: `/admin/bookings/${b.id}` })),
    ...listCustomers({ q, limit: few }).rows.map((c): Hit => ({ kind: "Customer", label: c.name, detail: c.email, href: `/admin/customers/${c.key}` })),
    ...db.select({ id: products.id, name: products.name, stock: sql<number>`(select coalesce(sum(stock), 0) from variants where variants.product_id = products.id)` }).from(products)
      .where(or(contains(products.name, q), sql`exists (select 1 from ${variants} where ${variants.productId} = ${products.id} and ${contains(variants.sku, q)})`)).orderBy(desc(products.id)).limit(few).all()
      .map((p): Hit => ({ kind: "Product", label: p.name, detail: `${p.stock} in stock`, href: `/admin/products/${p.id}` })),
  ];
}
