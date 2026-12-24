import { Empty, PageHead, Panel, RowLink, Table, Td } from "@/components/admin/bits";
import { Badge, ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { date, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { count, desc, isNotNull } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Coupons" };

export default async function Coupons() {
  await requireAdmin();
  const { coupons, orders } = schema;
  const rows = db.select().from(coupons).orderBy(desc(coupons.id)).all();
  const used = new Map(db.select({ c: orders.couponCode, n: count() }).from(orders).where(isNotNull(orders.couponCode)).groupBy(orders.couponCode).all().map((r) => [r.c, r.n]));
  const { currency } = getSettings();
  return (
    <>
      <PageHead title="Coupons"><ButtonLink href="/admin/coupons/new">Add coupon</ButtonLink></PageHead>
      <Panel flush>
        {!rows.length ? <Empty title="No coupons yet">Make a code customers can type at checkout.</Empty> : (
          <Table caption="Coupons" cols={["Code", "Discount", { label: "Minimum", end: true, hide: "sm" }, { label: "Ends", hide: "md" }, { label: "Orders", end: true, hide: "sm" }, "Status"]}>
            {rows.map((c) => {
              const over = !!c.expiresAt && c.expiresAt < new Date();
              return <tr key={c.id}><Td><RowLink href={`/admin/coupons/${c.id}`}>{c.code}</RowLink></Td><Td className="tabular-nums">{c.type === "percent" ? `${c.value}%` : money(c.value, currency)}</Td><Td end hide="sm">{c.minSubtotalCents ? money(c.minSubtotalCents, currency) : "None"}</Td><Td hide="md">{c.expiresAt ? date(c.expiresAt) : "Never"}</Td><Td end hide="sm">{used.get(c.code) ?? 0}</Td><Td><Badge tone={over ? "bad" : c.active ? "good" : "neutral"}>{over ? "Expired" : c.active ? "Active" : "Off"}</Badge></Td></tr>;
            })}
          </Table>
        )}
      </Panel>
    </>
  );
}
