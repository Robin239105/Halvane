import type { Coupon } from "@/db/schema";
import type { Settings } from "./settings";

export function couponDiscount(c: Coupon | undefined, subtotal: number, now = new Date()): { discount: number; error?: string } {
  if (!c || !c.active || (c.expiresAt && c.expiresAt < now)) return { discount: 0, error: "That code is not valid." };
  if (subtotal < c.minSubtotalCents) return { discount: 0, error: `Spend at least $${(c.minSubtotalCents / 100).toFixed(0)} to use this code.` };
  return { discount: Math.min(subtotal, c.type === "percent" ? Math.round((subtotal * c.value) / 100) : c.value) };
}
export const shippingFor = (fulfilment: "delivery" | "collect", subtotalAfterDiscount: number, s: Pick<Settings, "shippingCents" | "freeShippingOverCents">) =>
  fulfilment === "collect" || subtotalAfterDiscount >= s.freeShippingOverCents ? 0 : s.shippingCents;
