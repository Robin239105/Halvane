import { Empty, PageHead, Panel, RowLink, Table, Td, Thumb } from "@/components/admin/bits";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { allCategories } from "@/lib/catalog";
import { count } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Categories" };

export default async function Categories() {
  await requireAdmin();
  const rows = allCategories();
  const used = new Map(db.select({ id: schema.products.categoryId, n: count() }).from(schema.products).groupBy(schema.products.categoryId).all().map((r) => [r.id, r.n]));
  return (
    <>
      <PageHead title="Categories" note="Lower order numbers come first in the shop menu."><ButtonLink href="/admin/categories/new">Add category</ButtonLink></PageHead>
      <Panel flush>
        {!rows.length ? <Empty title="No categories yet">Start with the basics: shirts, dresses, shoes.</Empty> : (
          <Table caption="Categories" cols={["Category", { label: "Web address", hide: "sm" }, { label: "Products", end: true }, { label: "Order", end: true }]}>
            {rows.map((c) => (
              <tr key={c.id}>
                <Td><div className="flex items-center gap-3"><Thumb src={c.image} /><RowLink href={`/admin/categories/${c.id}`}>{c.name}</RowLink></div></Td>
                <Td hide="sm" className="text-soft">{c.slug}</Td><Td end>{used.get(c.id) ?? 0}</Td><Td end>{c.sort}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}
