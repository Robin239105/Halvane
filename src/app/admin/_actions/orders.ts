"use server";
import { schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { parse, refreshShop, zid } from "../_lib/form";
import { keysOf, ORDER, orderSteps } from "../_lib/labels";
import { done, type FormState } from "../_lib/state";
import { atomic, stop } from "../_lib/tx";

const { orders, orderItems, variants } = schema;
const status = z.enum(keysOf(ORDER) as [keyof typeof ORDER, ...(keyof typeof ORDER)[]]);

export async function moveOrder(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff();
  const p = parse(z.object({ id: zid, from: status, to: status }), fd);
  if (p.error) return p.error;
  const { id, from, to } = p.data;
  const r = atomic((tx) => {
    const order = tx.select().from(orders).where(eq(orders.id, id)).get() ?? stop("That order no longer exists.");
    if (order.status !== from) stop(`This order is already "${ORDER[order.status].label}". Reload to see it.`);
    if (!orderSteps(order).includes(to)) stop(`An order that is "${ORDER[order.status].label}" cannot move to "${ORDER[to].label}".`);
    const moved = tx.update(orders).set({ status: to }).where(and(eq(orders.id, id), eq(orders.status, from))).run().changes;
    if (moved !== 1) stop("Someone else just changed this order. Reload to see it.");
    if (to !== "cancelled" && to !== "returned") return null;
    // Both states are final, so this block can only ever run once per order.
    let back = 0, lost = 0;
    for (const item of tx.select().from(orderItems).where(eq(orderItems.orderId, id)).all()) {
      const hit = item.variantId ? tx.update(variants).set({ stock: sql`${variants.stock} + ${item.qty}` }).where(eq(variants.id, item.variantId)).run().changes : 0;
      if (hit) back += item.qty; else lost += item.qty;
    }
    return { back, lost };
  });
  if (r.problem) return r.problem;
  refreshShop();
  if (!r.value) return done(`Order moved to "${ORDER[to].label}".`);
  const { back, lost } = r.value;
  return done(`Order ${to}. ${back} ${back === 1 ? "item" : "items"} back in stock.${lost ? ` ${lost} could not be restocked because the variant was deleted.` : ""}`);
}
