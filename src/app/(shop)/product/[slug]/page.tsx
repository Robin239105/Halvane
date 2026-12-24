import { ProductCard } from "@/components/site/product-card";
import { crumbs, JsonLd, siteUrl } from "@/components/site/seo";
import { db, schema } from "@/db";
import { activeProducts, productBySlug, toCard } from "@/lib/catalog";
import { date, money } from "@/lib/format";
import { slotOf } from "@/lib/garment";
import { getSettings } from "@/lib/settings";
import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "./buy-box";
import { ColorProvider } from "./color";
import { Gallery } from "./gallery";
import { ReviewForm } from "./review-form";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => activeProducts().map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productBySlug((await params).slug);
  if (!p) return {};
  // Whole sentences only, within what search results show.
  const description = `${p.summary} ${p.description}`.match(/[^.!?]+[.!?]+/g)!.reduce((s, x) => (s.length + x.length <= 158 ? s + x : s), "");
  return { title: p.name, description, alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, description, images: p.images.map((i) => ({ url: i.url, alt: i.alt })) } };
}

export default async function ProductPage({ params }: Props) {
  const p = productBySlug((await params).slug);
  if (!p) notFound();
  const s = getSettings(), card = toCard(p);
  const reviews = db.select().from(schema.reviews).where(and(eq(schema.reviews.productId, p.id), eq(schema.reviews.status, "published"))).orderBy(desc(schema.reviews.createdAt)).all();
  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  const slot = p.garment && slotOf(p.garment.type);
  const others = activeProducts().filter((o) => o.id !== p.id && (o.gender === p.gender || o.gender === "unisex" || p.gender === "unisex"));
  // Pieces that complete an outfit first, then more of the same kind.
  const pair = [...others.filter((o) => o.garment && slotOf(o.garment.type) !== slot), ...others].filter((o, i, a) => a.indexOf(o) === i && a.findIndex((x) => x.categoryId === o.categoryId) === i).slice(0, 4);
  const inStock = p.variants.some((v) => v.stock > 0);
  const details: [string, string][] = [["Fit", p.fitNote], ["Fabric", p.fabric], ["Care", p.care], ["Delivery and returns", `Delivery is ${money(s.shippingCents)}, free over ${money(s.freeShippingOverCents)}. Collecting from the shop is always free. Send it back within ${s.returnDays} days if it is not right.`]];
  return (
    <div className="shell pt-6 pb-24">
      <JsonLd data={crumbs([["Shop", "/shop"], [p.category.name, `/shop/${p.category.slug}`], [p.name, `/product/${p.slug}`]])} />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, image: p.images.map((i) => siteUrl(i.url)), sku: p.variants[0]?.sku, brand: { "@type": "Brand", name: s.shopName }, material: p.fabric,
        offers: { "@type": "Offer", url: siteUrl(`/product/${p.slug}`), priceCurrency: s.currency, price: (p.priceCents / 100).toFixed(2), availability: `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`, itemCondition: "https://schema.org/NewCondition" },
        ...(reviews.length && { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length } }),
      }} />
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-soft"><Link href="/shop" className="hover:underline">Shop</Link> / <Link href={`/shop/${p.category.slug}`} className="hover:underline">{p.category.name}</Link></nav>
      <ColorProvider key={p.id} p={card}><div className="grid gap-8 md:grid-cols-[1.45fr_1fr] md:gap-12">
        <Gallery p={card} />
        <div className="grid content-start gap-7 md:sticky md:top-24 md:self-start">
          <div className="grid gap-3"><h1 className="display text-[clamp(2rem,3.6vw,3.2rem)]">{p.name}</h1><p className="text-lg text-soft">{p.summary}</p></div>
          <BuyBox p={card} />
          <p className="leading-relaxed">{p.description}</p>
          <div className="border-t border-line">{details.filter(([, t]) => t).map(([t, body], i) => (
            <details key={t} open={i === 0} className="group border-b border-line"><summary className="flex min-h-13 list-none items-center justify-between font-semibold">{t}<span aria-hidden className="text-xl transition-transform group-open:rotate-45">+</span></summary><p className="pb-5 text-soft">{body}</p></details>
          ))}</div>
        </div>
      </div></ColorProvider>
      <section className="mt-24" aria-labelledby="pair"><h2 id="pair" className="display mb-7 text-4xl">Wear it with</h2><div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{pair.map((o) => <ProductCard key={o.id} p={toCard(o)} />)}</div></section>
      <section className="mt-24 grid gap-8 border-t border-line pt-10 md:grid-cols-[1fr_2fr]" aria-labelledby="reviews">
        <div className="grid content-start justify-items-start gap-5"><h2 id="reviews" className="display text-4xl">Reviews</h2>{reviews.length > 0 && <p><b className="text-2xl">{avg.toFixed(1)}</b> out of 5, from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</p>}<ReviewForm productId={p.id} /></div>
        {reviews.length ? <ul className="divide-y divide-line">{reviews.map((r) => <li key={r.id} className="grid gap-1.5 py-5 first:pt-0"><p className="font-semibold">{r.name} <span className="font-normal text-soft">rated it {r.rating} of 5{r.verified && ", bought here"}. {date(r.createdAt)}</span></p><p>{r.body}</p></li>)}</ul> : <p className="text-lg text-soft">No reviews yet. Worn it? Tell the next person how it fits.</p>}
      </section>
    </div>
  );
}
