import { contains, one, PER_PAGE, pageNo, pick, type Search } from "@/app/admin/_lib/form";
import { LOW_STOCK } from "@/app/admin/_lib/labels";
import { Empty, Filters, PageHead, Pager, Panel, Search as SearchBox, Tabs, withQuery } from "@/components/admin/bits";
import { InventoryForm } from "@/components/admin/inventory-form";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { and, asc, count, eq, lte, ne, or, sql } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Stock" };
const { variants, products, productImages } = schema;
const LEVELS = { low: lte(variants.stock, LOW_STOCK), out: eq(variants.stock, 0) };

export default async function Inventory({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams;
  const q = one(sp.q), level = pick(sp.level, ["low", "out"] as const), page = pageNo(sp.page);
  const base = and(ne(products.status, "archived"), q ? or(contains(products.name, q), contains(variants.sku, q), contains(variants.color, q)) : undefined);
  const tally = (extra?: ReturnType<typeof eq>) => db.select({ n: count() }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(and(base, extra)).get()!.n;
  const counts = { all: tally(), low: tally(LEVELS.low), out: tally(LEVELS.out) };
  const rows = db.select({
    id: variants.id, productId: products.id, product: products.name, size: variants.size, color: variants.color, hex: variants.colorHex, sku: variants.sku, stock: variants.stock,
    image: sql<string | null>`(select url from ${productImages} where product_id = ${products.id} order by color = ${variants.color} desc, sort limit 1)`,
  }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(and(base, level && LEVELS[level])).orderBy(asc(products.name), asc(variants.color), asc(variants.id)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all();
  const tab = (l?: string) => withQuery("/admin/inventory", { q, level: l });
  return (
    <>
      <PageHead title="Stock" note="Type the new count and save. Archived products are left out." />
      <Panel flush>
        <Tabs label="Stock level" items={[{ href: tab(), label: "All", count: counts.all, current: !level }, { href: tab("low"), label: `Low, ${LOW_STOCK} or fewer`, count: counts.low, current: level === "low" }, { href: tab("out"), label: "Out of stock", count: counts.out, current: level === "out" }]} />
        <Filters reset={q ? tab().split("?")[0] : undefined}><SearchBox value={q} label="Product, SKU or colour" />{level && <input type="hidden" name="level" value={level} />}</Filters>
        <InventoryForm rows={rows} low={LOW_STOCK} empty={<Empty title={q ? "No variants match" : level ? "Nothing here, which is good news" : "No stock to count yet"}>{!q && !level && "Add sizes and colours to a product and they show up here."}</Empty>} />
        <Pager page={page} total={counts[level ?? "all"]} per={PER_PAGE} href={(n) => withQuery("/admin/inventory", { q, level, page: n })} />
      </Panel>
    </>
  );
}
