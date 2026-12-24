import { setServiceActive } from "@/app/admin/_actions/services";
import { DEPARTMENT } from "@/app/admin/_lib/labels";
import { Empty, PageHead, Panel, RowLink, Table, Td, Thumb } from "@/components/admin/bits";
import { ActionButton } from "@/components/admin/form";
import { Badge, ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { DEPARTMENTS } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { duration, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { asc } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Services" };

export default async function Services() {
  await requireAdmin();
  const rows = db.select().from(schema.services).orderBy(asc(schema.services.sort), asc(schema.services.name)).all();
  const { currency } = getSettings();
  return (
    <>
      <PageHead title="Services" note="What people can book with your tailors and stylists."><ButtonLink href="/admin/services/new">Add service</ButtonLink></PageHead>
      {!rows.length ? <Panel><Empty title="No services yet">Add one, then put someone on the team who does it.</Empty></Panel> : (
        <div className="grid gap-6">
          {DEPARTMENTS.filter((d) => rows.some((r) => r.department === d)).map((d) => (
            <Panel key={d} title={DEPARTMENT[d]} flush>
              <Table caption={`${DEPARTMENT[d]} services`} cols={["Service", { label: "Length", hide: "sm" }, { label: "Price", end: true }, "Status", { label: "Order", end: true, hide: "md" }, { label: "Actions", quiet: true, hide: "md" }]}>
                {rows.filter((r) => r.department === d).map((s) => (
                  <tr key={s.id}>
                    <Td><div className="flex items-center gap-3"><Thumb src={s.image} /><div><RowLink href={`/admin/services/${s.id}`}>{s.name}</RowLink><span className="block text-soft sm:hidden">{duration(s.durationMin)}</span></div></div></Td>
                    <Td hide="sm" className="whitespace-nowrap">{duration(s.durationMin)}</Td><Td end>{money(s.priceCents, currency)}</Td>
                    <Td><Badge tone={s.active ? "good" : "neutral"}>{s.active ? "Bookable" : "Off"}</Badge></Td><Td end hide="md">{s.sort}</Td>
                    <Td end hide="md"><ActionButton action={setServiceActive} data={{ id: s.id, active: String(!s.active) }} variant="quiet">{s.active ? "Turn off" : "Turn on"}</ActionButton></Td>
                  </tr>
                ))}
              </Table>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
