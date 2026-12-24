import type { Booking, Department, Order, Post, Product, Review } from "@/db/schema";

type Tone = "neutral" | "good" | "warn" | "bad";
type Labels<K extends string> = Record<K, { label: string; tone: Tone }>;

export const ORDER: Labels<Order["status"]> = {
  new: { label: "New", tone: "warn" }, packing: { label: "Packing", tone: "warn" }, shipped: { label: "Shipped", tone: "neutral" },
  ready: { label: "Ready to collect", tone: "neutral" }, completed: { label: "Completed", tone: "good" },
  cancelled: { label: "Cancelled", tone: "bad" }, returned: { label: "Returned", tone: "bad" },
};
export const BOOKING: Labels<Booking["status"]> = {
  pending: { label: "To confirm", tone: "warn" }, confirmed: { label: "Confirmed", tone: "good" }, completed: { label: "Completed", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "bad" }, no_show: { label: "No-show", tone: "bad" },
};
export const PRODUCT: Labels<Product["status"]> = {
  draft: { label: "Draft", tone: "neutral" }, active: { label: "Active", tone: "good" }, archived: { label: "Archived", tone: "bad" },
};
export const REVIEW: Labels<Review["status"]> = {
  pending: { label: "Pending", tone: "warn" }, published: { label: "Published", tone: "good" }, rejected: { label: "Rejected", tone: "bad" },
};
export const POST: Labels<Post["status"]> = { draft: { label: "Draft", tone: "neutral" }, published: { label: "Published", tone: "good" } };
export const DEPARTMENT: Record<Department, string> = { tailoring: "Tailoring", styling: "Styling" };
export const PAYMENT: Record<Order["payment"], string> = { on_delivery: "Pay on delivery", in_store: "Pay in store" };
export const FULFILMENT: Record<Order["fulfilment"], string> = { delivery: "Delivery", collect: "Collect in store" };

export const keysOf = <K extends string>(l: Record<K, unknown>) => Object.keys(l) as K[];
export const LOW_STOCK = 3;

/** Valid next steps for an order. Cancelled and returned are final, which is what makes restocking happen once. */
export function orderSteps(o: Pick<Order, "status" | "fulfilment">): Order["status"][] {
  switch (o.status) {
    case "new": return ["packing", "cancelled"];
    case "packing": return [o.fulfilment === "collect" ? "ready" : "shipped", "cancelled"];
    case "ready": return ["completed", "cancelled"];
    case "shipped": return ["completed", "returned"];
    case "completed": return ["returned"];
    default: return [];
  }
}
export const ORDER_STEP: Record<Order["status"], string> = {
  new: "", packing: "Start packing", shipped: "Mark as shipped", ready: "Mark as ready to collect", completed: "Mark as completed", cancelled: "Cancel order", returned: "Return order",
};

/** Valid next steps for a booking. Outcomes only make sense once the day has come. */
export function bookingSteps(b: Pick<Booking, "status" | "date">, today: string): Booking["status"][] {
  const outcome: Booking["status"][] = b.date <= today ? ["completed", "no_show"] : [];
  switch (b.status) {
    case "pending": return ["confirmed", ...outcome, "cancelled"];
    case "confirmed": return [...outcome, "cancelled"];
    default: return ["confirmed"];
  }
}
