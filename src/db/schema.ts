import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { GarmentSpec } from "@/lib/garment";

const id = () => integer("id").primaryKey({ autoIncrement: true });
const createdAt = () => integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date());

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** Staff run the day. Admins also see sales, settings and logins. */
  role: text("role", { enum: ["customer", "staff", "admin"] }).notNull().default("customer"),
  createdAt: createdAt(),
});

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
});

export const categories = sqliteTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  sort: integer("sort").notNull().default(0),
});

export const products = sqliteTable("products", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  gender: text("gender", { enum: ["women", "men", "unisex"] }).notNull(),
  priceCents: integer("price_cents").notNull(),
  compareAtCents: integer("compare_at_cents"),
  summary: text("summary").notNull().default(""),
  description: text("description").notNull().default(""),
  fabric: text("fabric").notNull().default(""),
  care: text("care").notNull().default(""),
  fitNote: text("fit_note").notNull().default(""),
  /** How the 3D form wears this product. Null = cannot be tried on. */
  garment: text("garment", { mode: "json" }).$type<GarmentSpec>(),
  status: text("status", { enum: ["draft", "active", "archived"] }).notNull().default("draft"),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const productImages = sqliteTable("product_images", {
  id: id(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt").notNull().default(""),
  /** The variant colour this photo shows. Empty: shown with every colour. */
  color: text("color").notNull().default(""),
  sort: integer("sort").notNull().default(0),
}, (t) => [index("product_images_product").on(t.productId)]);

export const variants = sqliteTable("variants", {
  id: id(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  size: text("size").notNull(),
  color: text("color").notNull(),
  colorHex: text("color_hex").notNull(),
  sku: text("sku").notNull().unique(),
  stock: integer("stock").notNull().default(0),
}, (t) => [uniqueIndex("variants_product_size_color").on(t.productId, t.size, t.color)]);

export type Address = { line1: string; line2?: string; city: string; region?: string; postcode: string; country: string };

export const orders = sqliteTable("orders", {
  id: id(),
  number: text("number").notNull().unique(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  email: text("email").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  fulfilment: text("fulfilment", { enum: ["delivery", "collect"] }).notNull(),
  address: text("address", { mode: "json" }).$type<Address>(),
  payment: text("payment", { enum: ["on_delivery", "in_store"] }).notNull(),
  status: text("status", { enum: ["new", "packing", "shipped", "ready", "completed", "cancelled", "returned"] }).notNull().default("new"),
  subtotalCents: integer("subtotal_cents").notNull(),
  discountCents: integer("discount_cents").notNull().default(0),
  shippingCents: integer("shipping_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  couponCode: text("coupon_code"),
  note: text("note").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [index("orders_created").on(t.createdAt), index("orders_email").on(t.email)]);

export const orderItems = sqliteTable("order_items", {
  id: id(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  variantId: integer("variant_id").references(() => variants.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  size: text("size").notNull(),
  color: text("color").notNull(),
  image: text("image").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  qty: integer("qty").notNull(),
}, (t) => [index("order_items_order").on(t.orderId)]);

export const coupons = sqliteTable("coupons", {
  id: id(),
  code: text("code").notNull().unique(),
  type: text("type", { enum: ["percent", "fixed"] }).notNull(),
  /** Percent (1-100) or cents, depending on type. */
  value: integer("value").notNull(),
  minSubtotalCents: integer("min_subtotal_cents").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  expiresAt: integer("expires_at", { mode: "timestamp" }),
});

export const DEPARTMENTS = ["tailoring", "styling"] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const services = sqliteTable("services", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  department: text("department", { enum: DEPARTMENTS }).notNull(),
  summary: text("summary").notNull().default(""),
  description: text("description").notNull().default(""),
  /** One "what's included" line per row. */
  includes: text("includes", { mode: "json" }).$type<string[]>().notNull().default([]),
  durationMin: integer("duration_min").notNull(),
  priceCents: integer("price_cents").notNull(),
  image: text("image").notNull().default(""),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const staff = sqliteTable("staff", {
  id: id(),
  name: text("name").notNull(),
  title: text("title").notNull().default(""),
  bio: text("bio").notNull().default(""),
  departments: text("departments", { mode: "json" }).$type<Department[]>().notNull().default([]),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const bookings = sqliteTable("bookings", {
  id: id(),
  ref: text("ref").notNull().unique(),
  serviceId: integer("service_id").notNull().references(() => services.id),
  staffId: integer("staff_id").notNull().references(() => staff.id),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  /** Shop-local calendar day, YYYY-MM-DD, with minutes from midnight. */
  date: text("date").notNull(),
  startMin: integer("start_min").notNull(),
  endMin: integer("end_min").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  note: text("note").notNull().default(""),
  status: text("status", { enum: ["pending", "confirmed", "completed", "cancelled", "no_show"] }).notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [index("bookings_day").on(t.date, t.staffId)]);

export const reviews = sqliteTable("reviews", {
  id: id(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  rating: integer("rating").notNull(),
  body: text("body").notNull(),
  verified: integer("verified", { mode: "boolean" }).notNull().default(false),
  status: text("status", { enum: ["pending", "published", "rejected"] }).notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [index("reviews_product").on(t.productId)]);

export const posts = sqliteTable("posts", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  /** Plain text: each line a paragraph, "## " = heading, "- " = list item. */
  body: text("body").notNull().default(""),
  image: text("image").notNull().default(""),
  status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
  publishedAt: integer("published_at", { mode: "timestamp" }),
  createdAt: createdAt(),
});

export const messages = sqliteTable("messages", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  topic: text("topic").notNull().default(""),
  body: text("body").notNull(),
  handled: integer("handled", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const subscribers = sqliteTable("subscribers", {
  id: id(),
  email: text("email").notNull().unique(),
  createdAt: createdAt(),
});

/** Single JSON row holding shop-wide settings; shape lives in lib/settings.ts. */
export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  data: text("data", { mode: "json" }).notNull(),
});

export type Product = typeof products.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
export type Variant = typeof variants.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type User = typeof users.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
