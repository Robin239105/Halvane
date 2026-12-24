import { one, type Search } from "@/app/admin/_lib/form";
import { Empty, PageHead, Panel } from "@/components/admin/bits";
import { NewBookingForm } from "@/components/admin/booking-form";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { shopNow } from "@/lib/booking";
import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { z } from "zod";

export const metadata: Metadata = { title: "New booking" };

export default async function NewBooking({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams, today = shopNow().date;
  const services = db.select({ id: schema.services.id, name: schema.services.name, department: schema.services.department, durationMin: schema.services.durationMin }).from(schema.services).where(eq(schema.services.active, true)).orderBy(asc(schema.services.department), asc(schema.services.sort)).all();
  const staff = db.select({ id: schema.staff.id, name: schema.staff.name, departments: schema.staff.departments }).from(schema.staff).where(eq(schema.staff.active, true)).orderBy(asc(schema.staff.name)).all();
  const date = one(sp.date), time = one(sp.time);
  const start = {
    date: z.iso.date().safeParse(date).success && date >= today ? date : today,
    startMin: /^\d{1,4}$/.test(time) && Number(time) < 1440 ? Number(time) : undefined,
    staffId: staff.find((s) => String(s.id) === one(sp.staff))?.id,
  };
  const missing = !services.length ? { title: "Add a service first", href: "/admin/services/new", label: "Add service" } : !staff.length ? { title: "Add someone to the team first", href: "/admin/team/new", label: "Add team member" } : null;
  return (
    <>
      <PageHead title="New booking" back={{ href: "/admin/bookings", label: "Calendar" }} />
      {missing ? <Panel><Empty title={missing.title}><div className="mt-4"><ButtonLink href={missing.href}>{missing.label}</ButtonLink></div></Empty></Panel> : <NewBookingForm services={services} staff={staff} start={start} today={today} />}
    </>
  );
}
