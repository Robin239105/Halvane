import { PageHead } from "@/components/site/page-head";
import { activeProducts, allCategories, toCard } from "@/lib/catalog";
import { money } from "@/lib/format";
import type { Metadata } from "next";
import { ShopView } from "./shop-view";

type Props = { searchParams: Promise<{ for?: string; q?: string }> };
const heads = {
  women: { title: "Womenswear", text: "Dresses that move, shirts that sit right, denim cut for a real waist. New shapes and the ones you will keep for years." },
  men: { title: "Menswear", text: "Shirts, tees, trousers and jackets that work together, so getting dressed takes a minute." },
  all: { title: "The collection", text: "Everything we make for women and men, from the first T-shirt to the last coat." },
};
const headFor = (who?: string) => heads[who === "women" || who === "men" ? who : "all"];

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const h = headFor(sp.for);
  return { title: h.title, description: h.text, alternates: { canonical: h === heads.all ? "/shop" : `/shop?for=${sp.for}` }, robots: sp.q ? { index: false } : undefined };
}
export default async function ShopPage({ searchParams }: Props) {
  const sp = await searchParams;
  const h = headFor(sp.for), products = activeProducts().map(toCard);
  // One photo per category, newest first. Searches skip the photos and go straight to the results.
  const mine = products.filter((p) => p.images.length && (h === heads.all || p.gender === sp.for)).reverse();
  const tiles = sp.q ? [] : [...new Map(mine.map((p) => [p.categorySlug, p])).values()].slice(0, 4).map((p) => ({ label: p.name, sub: money(p.priceCents), href: `/product/${p.slug}`, image: p.images[0]?.url, alt: p.images[0]?.alt }));
  return <><PageHead title={h.title} tiles={tiles}>{h.text}</PageHead><ShopView products={products} categories={allCategories()} /></>;
}
