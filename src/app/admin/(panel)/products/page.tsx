import { duplicateProduct, setProductStatus } from "@/app/admin/_actions/products";
import { contains, one, PER_PAGE, pageNo, pick, type Search } from "@/app/admin/_lib/form";
import { keysOf, PRODUCT } from "@/app/admin/_lib/labels";
import { Empty, Filters, FilterSelect, PageHead, Pager, Panel, RowLink, Search as SearchBox, Status, Table, Td, Thumb, Views, withQuery } from "@/components/admin/bits";
import { ActionButton } from "@/components/admin/form";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { allCategories } from "@/lib/catalog";
import { cx, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { and, desc, eq, or, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Products" };
const { products, categories, variants, productImages } = schema;

export default async function Products({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams;
  const q = one(sp.q), status = pick(sp.status, keysOf(PRODUCT)), page = pageNo(sp.page);
  const cats = allCategories(), category = cats.find((c) => String(c.id) === one(sp.category));
  const { currency } = getSettings();
  const where = and(
    status && eq(products.status, status), category && eq(products.categoryId, category.id),
    q ? or(contains(products.name, q), sql`exists (select 1 from ${variants} where ${variants.productId} = ${products.id} and ${contains(variants.sku, q)})`) : undefined,
  );
  const total = await db.$count(products, where);
  const rows = db.select({
    p: products, category: categories.name,
    stock: sql<number>`(select coalesce(sum(stock), 0) from variants where product_id = ${products.id})`,
    image: sql<string | null>`(select url from ${productImages} where product_id = ${products.id} order by sort limit 1)`,
  }).from(products).innerJoin(categories, eq(categories.id, products.categoryId)).where(where).orderBy(desc(products.id)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all();
  const filtered = !!(q || status || category), table = one(sp.view) === "table", keep = { q, status, category: category?.id }, view = table ? "table" : undefined;
  return (
    <>
      <PageHead title="Products"><Views items={[{ href: withQuery("/admin/products", keep), label: "Photos", current: !table }, { href: withQuery("/admin/products", { ...keep, view: "table" }), label: "Table", current: table }]} /><ButtonLink href="/admin/products/new" size="sm">Add product</ButtonLink></PageHead>
      <Panel flush>
        <Filters reset={filtered ? withQuery("/admin/products", { view }) : undefined}>
          {table && <input type="hidden" name="view" value="table" />}
          <SearchBox value={q} label="Name or SKU" />
          <FilterSelect name="category" label="Category" value={category?.id} options={[["", "All"], ...cats.map((c) => [c.id, c.name] as const)]} />
          <FilterSelect name="status" label="Status" value={status} options={[["", "All"], ...keysOf(PRODUCT).map((s) => [s, PRODUCT[s].label] as const)]} />
        </Filters>
        {!rows.length ? <Empty title={filtered ? "No products match" : "No products yet"}>{filtered ? "Try a shorter search or clear the filters." : cats.length ? "Add your first product to open the shop." : "Add a category first, then your first product."}</Empty> : !table ? (
          <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {rows.map(({ p, category: cat, stock, image }) => (
              <li key={p.id} className="group relative bg-white">
                <div className="relative aspect-[4/5] overflow-hidden bg-mist">
                  {image && <Image src={image} alt="" fill unoptimized={!image.startsWith("/")} sizes="(min-width: 1280px) 16vw, (min-width: 768px) 25vw, 50vw" className={cx("object-cover", p.status !== "active" && "opacity-50")} />}
                  {p.status !== "active" && <span className="absolute top-2 left-2 bg-white"><Status of={PRODUCT} value={p.status} /></span>}
                </div>
                <div className="p-3 text-sm">
                  <Link href={`/admin/products/${p.id}`} className="block truncate font-semibold after:absolute after:inset-0 group-hover:text-lacquer">{p.name}</Link>
                  <p className="truncate text-soft">{cat}</p>
                  <p className="mt-1.5 flex justify-between gap-2 tabular-nums"><span>{money(p.priceCents, currency)}</span><span className={stock === 0 ? "font-semibold text-bad" : stock < 15 ? "font-semibold text-warn" : "text-soft"}>{stock ? `${stock} in stock` : "Sold out"}</span></p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Table caption="Products" cols={["Product", { label: "Category", hide: "md" }, "Status", { label: "Stock", end: true, hide: "sm" }, { label: "Price", end: true }, { label: "Actions", quiet: true, hide: "lg" }]}>
            {rows.map(({ p, category: cat, stock, image }) => (
              <tr key={p.id}>
                <Td><div className="flex items-center gap-3"><Thumb src={image} /><div className="min-w-0"><RowLink href={`/admin/products/${p.id}`}>{p.name}</RowLink><p className="text-soft sm:hidden">{stock} in stock</p></div></div></Td>
                <Td hide="md">{cat}</Td>
                <Td><Status of={PRODUCT} value={p.status} /></Td>
                <Td end hide="sm" className={stock === 0 ? "font-semibold text-bad" : undefined}>{stock}</Td>
                <Td end>{money(p.priceCents, currency)}{p.compareAtCents !== null && <s className="block text-soft"><span className="sr-only">Before the sale: </span>{money(p.compareAtCents, currency)}</s>}</Td>
                <Td end hide="lg" className="whitespace-nowrap">
                  <ActionButton action={duplicateProduct} data={{ id: p.id }} variant="quiet">Duplicate</ActionButton>
                  {p.status === "archived" ? <ActionButton action={setProductStatus} data={{ id: p.id, status: "draft" }} variant="quiet">Restore</ActionButton>
                    : <ActionButton action={setProductStatus} data={{ id: p.id, status: "archived" }} variant="quiet">Archive</ActionButton>}
                </Td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} per={PER_PAGE} href={(n) => withQuery("/admin/products", { ...keep, view, page: n })} />
      </Panel>
    </>
  );
}
