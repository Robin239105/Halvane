import { PageHead } from "@/components/site/page-head";
import { Prose } from "@/components/site/prose";
import { policies, UPDATED } from "@/content/legal";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(policies(getSettings())).map((slug) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = policies(getSettings())[slug];
  return p ? { title: p.title, description: p.description, alternates: { canonical: `/legal/${slug}` } } : {};
}
export default async function LegalPage({ params }: Props) {
  const { slug } = await params;
  const all = policies(getSettings());
  const p = all[slug];
  if (!p) notFound();
  return (
    <><PageHead title={p.title}><p>Last updated {UPDATED}</p></PageHead>
      <div className="shell grid gap-12 pb-24 md:grid-cols-[14rem_1fr]">
        <nav aria-label="Policies" className="md:sticky md:top-24 md:self-start"><ul className="flex flex-wrap gap-x-5 md:grid">{Object.entries(all).map(([k, v]) => <li key={k}><Link href={`/legal/${k}`} aria-current={k === slug ? "page" : undefined} className="block py-1.5 text-soft hover:text-ink aria-[current]:font-bold aria-[current]:text-lacquer">{v.title}</Link></li>)}</ul></nav>
        <Prose body={p.body} />
      </div></>
  );
}
