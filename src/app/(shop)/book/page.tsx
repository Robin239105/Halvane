import { PageHead } from "@/components/site/page-head";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { addDays, BOOK_AHEAD_DAYS, shopNow } from "@/lib/booking";
import { getSettings } from "@/lib/settings";
import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { BookingForm } from "./booking-form";

export const metadata: Metadata = { title: "Book a visit", description: "Choose a service, a person and a free time for alterations, hemming or personal styling at Halvane. You pay in the shop.", alternates: { canonical: "/book" } };

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string; dept?: string }> }) {
  const sp = await searchParams;
  const services = db.select().from(schema.services).where(eq(schema.services.active, true)).orderBy(asc(schema.services.sort)).all();
  const staff = db.select().from(schema.staff).where(eq(schema.staff.active, true)).all();
  const user = await currentUser();
  const { hours } = getSettings();
  const today = shopNow().date;
  const days = Array.from({ length: BOOK_AHEAD_DAYS }, (_, i) => addDays(today, i)).map((date) => ({ date, closed: hours[new Date(`${date}T00:00:00Z`).getUTCDay()].closed }));
  return (
    <>
      <PageHead title="Book a visit"><p>Pick what you need and when. Nothing to pay now, and you can cancel online any time before you come in.</p></PageHead>
      <BookingForm services={services} staff={staff} days={days} initial={services.find((s) => s.slug === sp.service)?.id} dept={sp.dept} user={user && { name: user.name, email: user.email }} />
    </>
  );
}
