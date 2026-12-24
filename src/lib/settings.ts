import { db, schema } from "@/db";
import { z } from "zod";

const day = z.object({ open: z.number().int().min(0).max(1440), close: z.number().int().min(0).max(1440), closed: z.boolean() });

export const settingsSchema = z.object({
  shopName: z.string().min(1).max(60),
  announcement: z.string().max(160),
  /** Contact details may be empty. Pages leave out what is not filled in. */
  email: z.union([z.literal(""), z.email()]),
  phone: z.string().max(40),
  addressLine: z.string().max(120),
  city: z.string().max(80),
  postcode: z.string().max(20),
  country: z.string().max(80),
  currency: z.string().length(3),
  /** Delivery charge, and the subtotal above which it is waived. */
  shippingCents: z.number().int().min(0),
  freeShippingOverCents: z.number().int().min(0),
  returnDays: z.number().int().min(0).max(365),
  instagram: z.string().max(200),
  tiktok: z.string().max(200),
  pinterest: z.string().max(200),
  /** Index 0 = Sunday, minutes from midnight. Drives booking slots and the visit page. */
  hours: z.array(day).length(7),
});
export type Settings = z.infer<typeof settingsSchema>;

const open = { open: 600, close: 1140, closed: false };
export const DEFAULT_SETTINGS: Settings = {
  shopName: "Halvane",
  announcement: "Free delivery over $150. Free returns for 30 days.",
  email: "",
  phone: "",
  addressLine: "",
  city: "",
  postcode: "",
  country: "",
  currency: "USD",
  shippingCents: 900,
  freeShippingOverCents: 15000,
  returnDays: 30,
  instagram: "", tiktok: "", pinterest: "",
  hours: [{ open: 660, close: 1020, closed: false }, { ...open, closed: true }, open, open, { ...open, close: 1200 }, { ...open, close: 1200 }, open],
};

export const addressLines = (s: Settings) => [s.addressLine, [s.city, s.postcode].filter(Boolean).join(" "), s.country].filter(Boolean);

export function getSettings(): Settings {
  const row = db.select().from(schema.settings).get();
  return { ...DEFAULT_SETTINGS, ...(row?.data as Partial<Settings> | undefined) };
}

export function saveSettings(next: Settings) {
  const data = settingsSchema.parse(next);
  db.insert(schema.settings).values({ id: 1, data }).onConflictDoUpdate({ target: schema.settings.id, set: { data } }).run();
}
