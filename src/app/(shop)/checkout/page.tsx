import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { CheckoutForm } from "./checkout-form";
export const metadata: Metadata = { title: "Check out", robots: { index: false } };
export default async function CheckoutPage() {
  const user = await currentUser();
  const { shippingCents, freeShippingOverCents, addressLine, city, returnDays } = getSettings();
  return <CheckoutForm user={user && { name: user.name, email: user.email }} shop={{ shippingCents, freeShippingOverCents, address: `${addressLine}, ${city}`, returnDays }} />;
}
