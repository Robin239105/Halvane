import { routeId } from "@/app/admin/_lib/form";
import { PageHead, Panel } from "@/components/admin/bits";
import { getOrder, OrderDetail } from "@/components/admin/order-detail";
import { requireStaff } from "@/lib/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const order = getOrder(routeId((await params).id));
  if (!order) notFound();
  return <div className="@container mx-auto max-w-5xl"><BackBar /><Panel><OrderDetail order={order} /></Panel></div>;
}
const BackBar = () => <PageHead title="Order" back={{ href: "/admin/orders", label: "All orders" }} />;
