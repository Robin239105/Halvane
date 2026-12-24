import { PageHead } from "@/components/site/page-head";
import { crumbs, JsonLd } from "@/components/site/seo";
import { activeProducts, allCategories, toCard } from "@/lib/catalog";
import { money } from "@/lib/format";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ShopView } from "../shop-view";

type Props = { params: Promise<{ category: string }> };
export const generateStaticParams = () => allCategories().map((c) => ({ category: c.slug }));
const find = async (params: Props["params"]) => { const { category } = await params; return allCategories().find((c) => c.slug === category); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  return c ? { title: c.name, description: c.description, alternates: { canonical: `/shop/${c.slug}` }, openGraph: { images: c.image ? [c.image] : undefined } } : {};
}
export default async function CategoryPage({ params }: Props) {
  const c = await find(params);
  if (!c) notFound();
  const products = activeProducts().filter((p) => p.categoryId === c.id).map(toCard);
  return (
    <>
      <JsonLd data={crumbs([["Shop", "/shop"], [c.name, `/shop/${c.slug}`]])} />
      <PageHead title={c.name} tiles={products.filter((p) => p.images.length).slice(0, 4).map((p) => ({ label: p.name, sub: money(p.priceCents), href: `/product/${p.slug}`, image: p.images[0]?.url, alt: p.images[0]?.alt }))}>{c.description}</PageHead>
      <Suspense><ShopView products={products} categories={allCategories()} current={c.slug} /></Suspense>
    </>
  );
}
