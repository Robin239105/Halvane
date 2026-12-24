import { PageHead } from "@/components/site/page-head";
import { db, schema } from "@/db";
import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
export const metadata: Metadata = { title: "Journal", description: "Short, useful reads on fit, fabric care and getting dressed.", alternates: { canonical: "/journal" } };
export default function JournalPage() {
  const posts = db.select().from(schema.posts).where(eq(schema.posts.status, "published")).orderBy(desc(schema.posts.publishedAt)).all();
  const top = posts.filter((p) => p.image).slice(0, 3), rest = posts.filter((p) => !top.includes(p));
  return <><PageHead title="Journal" tiles={top.map((p) => ({ label: p.title, href: `/journal/${p.slug}`, image: p.image }))}><p>On fit, fabric, care and getting dressed.</p></PageHead><div className="shell pb-24">
    {!posts.length && <p className="text-soft">Nothing published yet.</p>}
    <ul className="grid gap-x-1.5 gap-y-12 pt-6 sm:grid-cols-2">{rest.map((p) => <li key={p.id}><Link href={`/journal/${p.slug}`} className="group block"><div className="relative aspect-4/3 overflow-hidden bg-mist">{p.image && <Image src={p.image} alt="" fill sizes="(min-width: 640px) 48vw, 92vw" className="object-cover transition-transform duration-[1.2s] ease-brand group-hover:scale-104" />}</div><h2 className="display mt-4 text-3xl group-hover:text-lacquer">{p.title}</h2><p className="mt-2 max-w-[50ch] text-soft">{p.excerpt}</p></Link></li>)}</ul></div></>;
}
