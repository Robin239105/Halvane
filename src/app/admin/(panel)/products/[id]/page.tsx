import { deleteProduct, duplicateProduct, setProductStatus } from "@/app/admin/_actions/products";
import { amountOf, routeIdOrNew } from "@/app/admin/_lib/form";
import { PRODUCT } from "@/app/admin/_lib/labels";
import { Empty, PageHead, Panel, Status } from "@/components/admin/bits";
import { ActionButton } from "@/components/admin/form";
import { ProductForm, type ProductInput } from "@/components/admin/product-form";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { allCategories } from "@/lib/catalog";
import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Edit product" };
const back = { href: "/admin/products", label: "All products" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const admin = (await requireStaff()).role === "admin";
  const id = routeIdOrNew((await params).id);
  const cats = allCategories().map(({ id, name }) => ({ id, name }));
  if (!id) {
    if (!cats.length) return <><PageHead title="Add product" back={back} /><Panel><Empty title="Add a category first"><p className="mb-4">Every product hangs in a category, and there are none yet.</p><ButtonLink href="/admin/categories/new">Add category</ButtonLink></Empty></Panel></>;
    const blank: ProductInput = { id: null, name: "", slug: "", categoryId: "", gender: "women", status: "draft", featured: false, price: "", compareAt: "", summary: "", description: "", fabric: "", care: "", fitNote: "", garment: null, images: [], variants: [] };
    return <><PageHead title="Add product" back={back} /><ProductForm product={blank} categories={cats} /></>;
  }
  const p = db.select().from(schema.products).where(eq(schema.products.id, id)).get();
  if (!p) notFound();
  const images = db.select().from(schema.productImages).where(eq(schema.productImages.productId, id)).orderBy(asc(schema.productImages.sort)).all().map(({ id, url, alt, color }) => ({ id, url, alt, color }));
  const variants = db.select().from(schema.variants).where(eq(schema.variants.productId, id)).orderBy(asc(schema.variants.id)).all().map(({ productId: _, ...v }) => v);
  const input: ProductInput = { ...p, price: amountOf(p.priceCents), compareAt: amountOf(p.compareAtCents), images, variants };
  return (
    <>
      <PageHead title={p.name} back={back} note={<Status of={PRODUCT} value={p.status} />}>
        {p.status === "active" && <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer" className="px-2 text-sm font-medium text-lacquer underline underline-offset-4">See it in the shop</a>}
        <ActionButton action={duplicateProduct} data={{ id }}>Duplicate</ActionButton>
        {p.status === "archived" ? <ActionButton action={setProductStatus} data={{ id, status: "draft" }}>Restore as draft</ActionButton> : <ActionButton action={setProductStatus} data={{ id, status: "archived" }}>Archive</ActionButton>}
        {admin && <ActionButton action={deleteProduct} data={{ id }} variant="danger" confirm={{ title: `Delete ${p.name}?`, body: "Its photos, stock and reviews go too, and this cannot be undone. If anyone has ever ordered it, it is archived instead.", yes: "Delete product", no: "Keep product" }}>Delete</ActionButton>}
      </PageHead>
      {/* A saved product gets a new key, so the form starts again from what is stored. */}
      <ProductForm key={JSON.stringify(input)} product={input} categories={cats} />
    </>
  );
}
