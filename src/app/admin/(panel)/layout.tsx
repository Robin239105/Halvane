import { Shell } from "@/components/admin/shell";
import { requireStaff } from "@/lib/auth";
import { shopNow } from "@/lib/booking";
import { getSettings } from "@/lib/settings";
import { cookies } from "next/headers";
import { attention } from "../_lib/attention";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const a = attention();
  const counts = { orders: await a.orders, bookings: await a.bookings, reviews: await a.reviews, messages: await a.messages, inventory: await a.inventory };
  const dark = (await cookies()).get("halvane_desk")?.value === "dark";
  return <Shell user={{ name: user.name, admin: user.role === "admin" }} counts={counts} dark={dark} now={shopNow()} hours={getSettings().hours}>{children}</Shell>;
}
