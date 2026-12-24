import { crumbs, JsonLd, siteUrl } from "@/components/site/seo";
import { ButtonLink } from "@/components/ui";
import { DEPT } from "@/content/departments";
import { db, schema } from "@/db";
import { duration, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { and, eq, ne } from "drizzle-orm";
import { Check } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };
const active = eq(schema.services.active, true);
const find = async (p: Props["params"]) => db.select().from(schema.services).where(and(eq(schema.services.slug, (await p).slug), active)).get();
export const generateStaticParams = () => db.select({ slug: schema.services.slug }).from(schema.services).where(active).all();
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await find(params);
  return s ? { title: `${s.name}, ${money(s.priceCents)}`, description: s.summary, alternates: { canonical: `/services/${s.slug}` }, openGraph: { images: s.image ? [s.image] : undefined } } : {};
}
export default async function ServicePage({ params }: Props) {
  const s = await find(params);
  if (!s) notFound();
  const more = db.select().from(schema.services).where(and(active, ne(schema.services.id, s.id))).limit(3).all();
  return (
    <>
      <JsonLd data={crumbs([["Services", "/services"], [s.name, `/services/${s.slug}`]])} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Service", name: s.name, description: s.description, provider: { "@id": siteUrl("/#store") }, offers: { "@type": "Offer", price: (s.priceCents / 100).toFixed(2), priceCurrency: getSettings().currency, url: siteUrl(`/services/${s.slug}`) } }} />
      <div className="shell grid gap-8 pt-6 pb-20 md:grid-cols-2 md:gap-14">
        <div className="relative aspect-4/3 overflow-hidden bg-mist md:aspect-4/5"><Image src={s.image} alt={s.name} fill preload sizes="(min-width: 768px) 46vw, 92vw" className="object-cover" /></div>
        <div className="grid content-center gap-6">
          <nav aria-label="Breadcrumb" className="text-sm text-soft"><Link href="/services" className="hover:underline">Services</Link> / <Link href={`/services#${s.department}`} className="hover:underline">{DEPT[s.department].name}</Link></nav>
          <h1 className="title text-[clamp(2.3rem,5vw,4.6rem)]">{s.name}</h1>
          <p className="text-xl">{s.summary}</p>
          <p className="max-w-[56ch] leading-relaxed text-soft">{s.description}</p>
          {s.includes.length > 0 && <ul className="grid gap-2">{s.includes.map((l) => <li key={l} className="flex gap-2.5"><Check className="mt-0.5 size-5 shrink-0 text-lacquer" aria-hidden />{l}</li>)}</ul>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-line pt-6"><p className="text-2xl font-semibold">{money(s.priceCents)} <span className="text-base font-normal text-soft">for {duration(s.durationMin)}</span></p><ButtonLink href={`/book?service=${s.slug}`} size="lg">Pick a time</ButtonLink></div>
        </div>
      </div>
      {more.length > 0 && <section className="shell border-t border-line py-14"><h2 className="display mb-6 text-3xl">You can also book</h2><ul className="grid gap-5 sm:grid-cols-3">{more.map((m) => <li key={m.id}><Link href={`/services/${m.slug}`} className="group block"><div className="relative aspect-4/3 overflow-hidden bg-mist"><Image src={m.image} alt="" fill sizes="(min-width: 640px) 30vw, 92vw" className="object-cover" /></div><p className="mt-3 flex justify-between font-semibold group-hover:text-lacquer"><span>{m.name}</span><span>{money(m.priceCents)}</span></p></Link></li>)}</ul></section>}
    </>
  );
}
