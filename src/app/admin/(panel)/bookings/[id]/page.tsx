import { routeId } from "@/app/admin/_lib/form";
import { PageHead, Panel } from "@/components/admin/bits";
import { BookingDetail, getBooking } from "@/components/admin/booking-detail";
import { requireStaff } from "@/lib/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Booking" };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const row = getBooking(routeId((await params).id));
  if (!row) notFound();
  return <div className="@container mx-auto max-w-5xl"><PageHead title="Booking" back={{ href: `/admin/bookings?date=${row.b.date}`, label: "Calendar" }} /><Panel><BookingDetail row={row} /></Panel></div>;
}
