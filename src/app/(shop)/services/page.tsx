import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui";
import { DEPT } from "@/content/departments";
import { db, schema } from "@/db";
import { DEPARTMENTS } from "@/db/schema";
import { duration, money } from "@/lib/format";
import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Tailoring and personal styling", description: "Book an alterations fitting, a hem while you wait or a personal styling session at Halvane. See prices, times and free slots.", alternates: { canonical: "/services" } };

export default function ServicesPage() {
  const all = db.select().from(schema.services).where(eq(schema.services.active, true)).orderBy(asc(schema.services.sort)).all();
  return (
    <>
      <PageHead title="Made to fit you" tiles={[{ image: "/images/site/about-tailor.webp", alt: "Tailor fitting a pinstripe waistcoat" }, ...all.filter((s) => s.image).slice(0, 3).map((s) => ({ image: s.image, alt: s.name, label: s.name, sub: money(s.priceCents), href: `/services/${s.slug}` }))]}><p>Book a tailor or a stylist in store. Bring something you own, or something you just found.</p></PageHead>
      {DEPARTMENTS.map((d, i) => {
        const list = all.filter((s) => s.department === d);
        if (!list.length) return null;
        return (
          <section key={d} id={d} aria-labelledby={`${d}-h`} className="shell grid scroll-mt-16 gap-6 border-t border-line py-12 md:grid-cols-2 md:gap-14 md:py-16">
            <div className={`relative aspect-4/3 overflow-hidden bg-mist md:aspect-auto md:min-h-[30rem] ${i % 2 ? "md:order-2" : ""}`}><Image src={DEPT[d].image} alt={DEPT[d].alt} fill sizes="(min-width: 768px) 46vw, 92vw" className="object-cover" /></div>
            <div className="grid content-center">
              <h2 id={`${d}-h`} className="display text-[clamp(2.2rem,4.5vw,4rem)]">{DEPT[d].name}</h2>
              <p className="mt-3 max-w-[46ch] text-lg text-soft">{DEPT[d].line}</p>
              <ul className="mt-7 border-t border-line">
                {list.map((s) => (
                  <li key={s.id}><Link href={`/services/${s.slug}`} className="group flex items-baseline justify-between gap-4 border-b border-line py-4 hover:text-lacquer">
                    <span><span className="text-xl font-semibold group-hover:underline group-hover:underline-offset-4">{s.name}</span><span className="block text-soft">{duration(s.durationMin)}</span></span><span className="text-xl font-semibold tabular-nums">{money(s.priceCents)}</span>
                  </Link></li>
                ))}
              </ul>
              <ButtonLink href={`/book?dept=${d}`} className="mt-7 justify-self-start">Book {d}</ButtonLink>
            </div>
          </section>
        );
      })}
    </>
  );
}
