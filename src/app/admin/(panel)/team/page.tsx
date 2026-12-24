import { DEPARTMENT } from "@/app/admin/_lib/labels";
import { Empty, PageHead, Panel, RowLink, Table, Td } from "@/components/admin/bits";
import { Badge, ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { shopNow } from "@/lib/booking";
import { and, asc, count, gte, inArray } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Team" };

export default async function Team() {
  await requireAdmin();
  const { staff, bookings } = schema;
  const rows = db.select().from(staff).orderBy(asc(staff.name)).all();
  const next = new Map(db.select({ id: bookings.staffId, n: count() }).from(bookings).where(and(gte(bookings.date, shopNow().date), inArray(bookings.status, ["pending", "confirmed"]))).groupBy(bookings.staffId).all().map((r) => [r.id, r.n]));
  return (
    <>
      <PageHead title="Team" note="Everyone who takes bookings. Each active person has a column in the calendar."><ButtonLink href="/admin/team/new">Add team member</ButtonLink></PageHead>
      <Panel flush>
        {!rows.length ? <Empty title="Nobody on the team yet">People can only book a service when someone here does it.</Empty> : (
          <Table caption="Team" cols={["Name", { label: "Departments", hide: "sm" }, { label: "Upcoming bookings", end: true }, "Status"]}>
            {rows.map((s) => <tr key={s.id}><Td><RowLink href={`/admin/team/${s.id}`}>{s.name}</RowLink><span className="block text-soft">{s.title}</span></Td><Td hide="sm">{s.departments.map((d) => DEPARTMENT[d]).join(", ")}</Td><Td end>{next.get(s.id) ?? 0}</Td><Td><Badge tone={s.active ? "good" : "neutral"}>{s.active ? "Active" : "Off"}</Badge></Td></tr>)}
          </Table>
        )}
      </Panel>
    </>
  );
}
