import type { Booking, Order } from "@/db/schema";
type Tone = "neutral" | "good" | "warn" | "bad" | "dusk";
export const ORDER_STATUS: Record<Order["status"], { label: string; text: string; tone: Tone }> = {
  new: { label: "Received", text: "We have your order and will start packing it soon.", tone: "dusk" },
  packing: { label: "Packing", text: "Someone in the shop is folding it right now.", tone: "neutral" },
  shipped: { label: "On its way", text: "Your parcel is with the courier.", tone: "good" },
  ready: { label: "Ready to collect", text: "It is behind the counter with your name on it.", tone: "good" },
  completed: { label: "Completed", text: "All done. Enjoy wearing it.", tone: "good" },
  cancelled: { label: "Cancelled", text: "This order was cancelled.", tone: "bad" },
  returned: { label: "Returned", text: "We have your return.", tone: "neutral" },
};
export const BOOKING_STATUS: Record<Booking["status"], { label: string; text: string; tone: Tone }> = {
  pending: { label: "Waiting for confirmation", text: "The time is held for you.", tone: "warn" },
  confirmed: { label: "Confirmed", text: "All set. Come five minutes early if you would like a coffee.", tone: "good" },
  completed: { label: "Completed", text: "Thanks for coming in.", tone: "neutral" },
  cancelled: { label: "Cancelled", text: "This booking is cancelled and the time is free again.", tone: "bad" },
  no_show: { label: "Missed", text: "We missed you. Book again whenever suits.", tone: "bad" },
};
