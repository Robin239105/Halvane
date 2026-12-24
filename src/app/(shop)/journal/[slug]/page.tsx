import { PageHead } from "@/components/site/page-head";
import { Prose } from "@/components/site/prose";
import { JsonLd, siteUrl } from "@/components/site/seo";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { date } from "@/lib/format";
import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ slug: string }> };
const live = eq(schema.posts.status, "published");
const find = async (p: Props["params"]) => db.select().from(schema.posts).where(and(eq(schema.posts.slug, (await p).slug), live)).get();
export const generateStaticParams = () => db.select({ slug: schema.posts.slug }).from(schema.posts).where(live).all();
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  return p ? { title: p.title, description: p.excerpt, alternates: { canonical: `/journal/${p.slug}` }, openGraph: { type: "article", publishedTime: p.publishedAt?.toISOString(), images: p.image ? [p.image] : undefined } } : {};
}
export default async function PostPage({ params }: Props) {
  const p = await find(params);
  if (!p) notFound();
  return <article className="pb-24"><JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.excerpt, image: p.image && siteUrl(p.image), datePublished: p.publishedAt, author: { "@id": siteUrl("/#store") }, publisher: { "@id": siteUrl("/#store") }, mainEntityOfPage: siteUrl(`/journal/${p.slug}`) }} />
    <PageHead title={p.title} tiles={p.image ? [{ image: p.image }] : []}><p className="text-xl">{p.excerpt}</p><p className="mt-4 text-base"><Link href="/journal" className="text-ink underline underline-offset-4">Journal</Link>{p.publishedAt && `, ${date(p.publishedAt)}`}</p></PageHead>
    <div className="shell mt-6 grid gap-12"><Prose body={p.body} /><div className="flex flex-wrap gap-3 border-t border-line pt-8"><ButtonLink href="/fitting-room">Open the fitting room</ButtonLink><ButtonLink href="/journal" variant="outline">More from the journal</ButtonLink></div></div></article>;
}
