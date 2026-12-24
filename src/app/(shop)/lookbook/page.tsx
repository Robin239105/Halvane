import { TryLook } from "@/components/site/look-actions";
import { PageHead } from "@/components/site/page-head";
import { Spread } from "@/components/site/spread";
import { money } from "@/lib/format";
import { getLooks } from "@/lib/looks";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Lookbook", description: "Complete Halvane outfits for women and men, styled piece by piece. Shop the whole look or just the coat.", alternates: { canonical: "/lookbook" } };
export default function LookbookPage() {
  return <><PageHead title="Lookbook" tiles={[{ film: "dusk", focus: "14%" }, { film: "denim", focus: "16%" }, { film: "lacquer", focus: "32%" }, { film: "tailoring", focus: "8%" }]}><p>Ways to wear the collection. Take the whole look, or just the piece you came for.</p></PageHead>
    <div className="grid grid-cols-[minmax(0,1fr)] gap-20 pt-6 pb-24 md:gap-32">{getLooks().map((l) => (
      <section key={l.id} id={l.id} aria-labelledby={`${l.id}-h`} className="scroll-mt-16">
        <Spread id={`${l.id}-h`} title={l.label} tiles={l.products.map((p) => ({ label: p.name, sub: money(p.priceCents), href: `/product/${p.slug}`, image: p.images[0]?.url, alt: p.images[0]?.alt }))}>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6"><p className="max-w-[46ch] text-lg">{l.text}</p><div className="flex flex-wrap items-center gap-5"><p className="text-lg font-medium">{money(l.totalCents)} for all</p><TryLook items={l.items} shape={l.shape} size="lg" /></div></div>
        </Spread>
      </section>))}</div></>;
}
