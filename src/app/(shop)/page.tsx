import { Film } from "@/components/site/film";
import { Hero } from "@/components/site/hero";
import { Run } from "@/components/site/run";
import { JsonLd, siteUrl } from "@/components/site/seo";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { activeProducts, allCategories, toCard } from "@/lib/catalog";
import { cx, money } from "@/lib/format";
import { getLooks } from "@/lib/looks";
import { getSettings } from "@/lib/settings";
import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const revalidate = 300;

/** The films set the pace and the page keeps it: every section moves in its own way as you scroll, and none repeats another. The motion is in globals.css. */
const heading = "display text-[clamp(2.4rem,4.8vw,4.8rem)]", more = "font-medium underline underline-offset-4 hover:text-lacquer";

const LINES = [
  { text: "Black that moves", film: "dusk", focus: "15%", href: "/shop/dresses" },
  { text: "White that means it", film: "lacquer", focus: "24%", href: "/shop?for=women" },
  { text: "Coats worth the weather", film: "tailoring", focus: "14%", href: "/shop/outerwear" },
];

function Photo({ src, alt = "", sizes, className }: { src: string; alt?: string; sizes: string; className: string }) {
  return <span className={cx("unveil relative block overflow-hidden bg-mist", className)}><Image src={src} alt={alt} fill sizes={sizes} className="drift object-cover object-[50%_25%]" /></span>;
}

export default function Home() {
  const products = activeProducts().map(toCard);
  // Featured and newest first; clothes lead, shoes follow.
  const newest = [...products].reverse().sort((a, b) => +b.featured - +a.featured || +(a.categorySlug === "shoes") - +(b.categorySlug === "shoes"));
  const posts = db.select().from(schema.posts).where(eq(schema.posts.status, "published")).orderBy(desc(schema.posts.publishedAt)).limit(3).all();
  const looks = getLooks();
  const look = looks.find((l) => l.id === "scarlet") ?? looks[0], [hero, second] = look?.products.filter((p) => p.images[0]) ?? [];
  // Photos for the two doors come from the collection itself, so they change with it.
  const door = (slug: string, gender: string) => (products.find((p) => p.slug === slug) ?? products.find((p) => p.gender === gender))?.images[0];
  const doors = [{ label: "Women", href: "/shop?for=women", image: door("wrap-front-midi-skirt-brown", "women") }, { label: "Men", href: "/shop?for=men", image: door("washed-black-denim-shirt", "men") }];
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: getSettings().shopName, url: siteUrl("/"), potentialAction: { "@type": "SearchAction", target: `${siteUrl("/shop")}?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      <Hero />

      <section aria-label="What we make" className="shell pt-16 pb-20 md:pt-24 md:pb-24">
        <ul className="grid gap-7 md:gap-4">{LINES.map((l) => <li key={l.film} className="lines-row"><Link href={l.href} className="display flex items-center gap-x-[0.28em] gap-y-2 text-[6.6vw] leading-none whitespace-nowrap transition-colors duration-300 hover:text-lacquer max-md:flex-col max-md:items-stretch md:text-[6.2vw]">{l.text} <span className="lines-film"><Film name={l.film} focus={l.focus} /></span></Link></li>)}</ul>
        <p className="mt-10 max-w-[44ch] text-lg text-soft md:mt-14 md:ml-auto md:text-xl">Clothing for women and men. Clean lines, good cloth, and pieces that keep working with what you already own.</p>
      </section>

      <Run title="New in" href="/shop" products={newest.slice(0, 8)} />

      <section aria-label="Women and men" className="pt-20 md:pt-6">
        <ul className="doors flex max-md:flex-col">{doors.map((d) => d.image && <li key={d.label}>
          <Link href={d.href} className="group block -outline-offset-4!"><Photo src={d.image.url} alt={d.image.alt} sizes="(min-width: 768px) 62vw, 100vw" className="h-[118vw] md:h-[86svh]" />
            <span className="display block px-(--gutter) pt-4 pb-10 text-[clamp(3.6rem,9vw,9rem)] transition-colors duration-300 group-hover:text-lacquer md:pt-6 md:pb-0">{d.label}</span></Link></li>)}</ul>
      </section>

      <nav aria-label="Categories" className="slide no-scrollbar mt-14 mb-10 border-y border-ink py-5 md:mt-24 md:mb-8 md:py-7">
        <ul className="slide-track">{allCategories().map((c) => <li key={c.slug}><Link href={`/shop/${c.slug}`} className="display block text-[clamp(3.4rem,10vw,10rem)] whitespace-nowrap transition-colors duration-300 hover:text-lacquer">{c.name}</Link></li>)}</ul>
      </nav>

      <section aria-labelledby="twice-h" className="grow on-dark">
        <div className="grow-pin">
          <div className="grow-film"><Film name="mirrors" focus="30%" /></div>
          <div className="grow-text shell text-white">
            <h2 id="twice-h" className="display text-[clamp(4rem,12vw,12rem)] leading-[0.86]">Look<br />twice</h2>
            <p className="mt-6 max-w-[30ch] text-lg md:text-xl">A good piece looks right from the back as well.</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4 text-lg"><Link href="/shop?for=women" className="bg-white px-7 py-3.5 font-medium text-ink hover:bg-dusk">Shop women</Link><Link href="/fitting-room" className="font-medium underline underline-offset-4 hover:text-dusk">Try your size online</Link></div>
          </div>
        </div>
      </section>

      {look && hero && <section aria-labelledby="look-h" className="shell grid gap-x-[6%] gap-y-10 pt-24 md:grid-cols-[1.35fr_1fr] md:pt-44">
        <Link href={`/product/${hero.slug}`} className="group block"><Photo src={hero.images[0].url} alt={hero.images[0].alt} sizes="(min-width: 768px) 55vw, 100vw" className="aspect-4/5" /></Link>
        <div className="flex flex-col justify-between gap-14">
          <div>
            <h2 id="look-h" className={heading}>{look.label}</h2>
            <p className="mt-5 max-w-[38ch] text-lg text-soft md:text-xl">{look.text}</p>
            <ul className="mt-9 border-t border-line text-lg">{look.products.map((p) => <li key={p.id} className="border-b border-line"><Link href={`/product/${p.slug}`} className="flex justify-between gap-6 py-4 hover:text-lacquer"><span className="font-medium">{p.name}</span><span className="tabular-nums">{money(p.priceCents)}</span></Link></li>)}</ul>
            <Link href="/lookbook" className={`mt-9 inline-block text-lg ${more}`}>See every look</Link>
          </div>
          {second && <Link href={`/product/${second.slug}`} className="float-up group z-1 block w-3/5 self-end md:-ml-[34%] md:w-[78%] md:self-start"><Photo src={second.images[0].url} alt={second.images[0].alt} sizes="(min-width: 768px) 32vw, 60vw" className="aspect-square" /></Link>}
        </div>
      </section>}

      <section aria-labelledby="tailor-h" className="grid items-end gap-y-10 pt-28 md:grid-cols-[1.35fr_1fr] md:pt-44">
        <Photo src="/images/site/about-tailor.webp" alt="Tailor fitting a pinstripe waistcoat" sizes="(min-width: 768px) 58vw, 100vw" className="h-[118vw] md:h-[92svh]" />
        <div className="px-(--gutter) md:pl-[12%]">
          <h2 id="tailor-h" className={heading}>Made to fit you</h2>
          <p className="mt-5 max-w-[38ch] text-lg text-soft md:text-xl">Our tailors take in, let out and shorten. Our stylists help you put it together. Both in store, both easy to book.</p>
          <ButtonLink href="/book" size="lg" className="mt-8">Book a fitting</ButtonLink>
        </div>
      </section>

      {posts.length > 0 && <section aria-labelledby="j-h" className="shell py-28 md:py-44">
        <div className="mb-8 flex items-baseline justify-between gap-6 md:mb-12"><h2 id="j-h" className={heading}>Journal</h2><Link href="/journal" className={`shrink-0 text-lg ${more}`}>Read all</Link></div>
        <ul className="grid gap-x-8 gap-y-10 md:grid-cols-3">{posts.map((p) => <li key={p.id}><Link href={`/journal/${p.slug}`} className="group block"><Photo src={p.image} sizes="(min-width: 768px) 32vw, 100vw" className="aspect-4/3" /><h3 className="mt-4 text-xl leading-snug font-medium group-hover:text-lacquer">{p.title}</h3></Link></li>)}</ul>
      </section>}
    </>
  );
}
