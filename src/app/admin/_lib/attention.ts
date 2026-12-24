import "server-only";
import { db, schema } from "@/db";
import { and, eq, inArray, lte, ne } from "drizzle-orm";
import { LOW_STOCK } from "./labels";

const { orders, bookings, reviews, messages, variants, products } = schema;
/** What is waiting for someone, shown in the sidebar and on the dashboard. */
export const attention = () => ({
  orders: db.$count(orders, inArray(orders.status, ["new", "packing"])),
  bookings: db.$count(bookings, eq(bookings.status, "pending")),
  reviews: db.$count(reviews, eq(reviews.status, "pending")),
  messages: db.$count(messages, eq(messages.handled, false)),
  inventory: db.$count(variants, and(lte(variants.stock, LOW_STOCK), inArray(variants.productId, db.select({ id: products.id }).from(products).where(ne(products.status, "archived"))))),
});
