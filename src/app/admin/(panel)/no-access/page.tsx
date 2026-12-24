import { ButtonLink } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admins only" };

/** Where requireAdmin sends staff. */
export default async function NoAccess() {
  await requireStaff();
  return (
    <div className="border border-line bg-white p-8">
      <h1 className="display text-2xl">This part is for admins</h1>
      <p className="mt-3 mb-5 text-soft">Your login covers orders, bookings, products, stock, customers, messages and reviews. Ask an admin if you need more.</p>
      <ButtonLink href="/admin">Go to today</ButtonLink>
    </div>
  );
}
