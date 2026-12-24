import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui";
import { clock } from "@/lib/format";
import { addressLines, getSettings } from "@/lib/settings";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Find the shop", description: "Opening hours and what to expect when you visit the Halvane store, its tailors and stylists.", alternates: { canonical: "/visit" } };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export default function VisitPage() {
  const s = getSettings(), at = addressLines(s);
  const map = `https://www.openstreetmap.org/search?query=${encodeURIComponent(at.join(", "))}`;
  return <><PageHead title="Come and see us" tiles={[{ image: "/images/site/store-front.webp", alt: "Front of a clothing shop" }, { image: "/images/site/store-interior.webp", alt: "Inside the store" }, { image: "/images/site/store-rail.webp", alt: "Clothes hanging in the store" }]}><p>The full collection, fitting rooms and a tailor on hand. Stay ten minutes or the afternoon.</p></PageHead>
    <div className="shell grid gap-12 pt-4 pb-24 md:grid-cols-3">{at.length > 0 && <section><h2 className="display mb-3 text-3xl">Address</h2><address className="text-lg not-italic">{at.map((l) => <span key={l} className="block">{l}</span>)}</address><a href={map} target="_blank" rel="noopener" className="mt-4 inline-block underline underline-offset-4">Open in maps</a></section>}
      <section><h2 className="display mb-3 text-3xl">Opening hours</h2><dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">{[1, 2, 3, 4, 5, 6, 0].map((i) => <div key={i} className="contents"><dt>{DAYS[i]}</dt><dd className="font-semibold tabular-nums">{s.hours[i].closed ? "Closed" : `${clock(s.hours[i].open)} to ${clock(s.hours[i].close)}`}</dd></div>)}</dl></section>
      <section className="grid content-start justify-items-start gap-4"><h2 className="display text-3xl">Before you come</h2><p>Bring the shoes you will wear with it. If you want the tailor or a stylist, book so we can keep the time for you.</p><ButtonLink href="/book">Book a visit</ButtonLink></section></div></>;
}
