import { PageHead } from "@/components/site/page-head";
import { Spread } from "@/components/site/spread";
import { ButtonLink } from "@/components/ui";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "About us", description: "What Halvane makes and how we think about it: clean lines, honest cloth and clothes for women and men that work together.", alternates: { canonical: "/about" } };
const under = "flex flex-wrap items-end justify-between gap-x-10 gap-y-6";
export default function AboutPage() {
  return (
    <article>
      <PageHead title="Fewer clothes. Better reasons." tiles={[{ film: "lacquer", focus: "32%" }, { film: "tailoring", focus: "8%" }, { film: "dusk", focus: "14%" }]} />
      <section className="shell grid gap-8 pt-8 pb-20 md:grid-cols-[1fr_1.3fr] md:pb-32"><h2 className="display text-[clamp(2.2rem,4.4vw,4.2rem)]">What we make</h2><div className="grid gap-5 text-xl leading-relaxed"><p>Dresses, denim, tailoring, shirts, knitwear and shoes, for women and for men. A small collection where every piece has to earn its hanger.</p><p>We start with the outline. If a coat does not look right as a silhouette, no button or pocket will save it. Then the cloth, then the details you only notice when you wear it.</p></div></section>
      <section aria-labelledby="cloth" className="pb-20 md:pb-32"><Spread id="cloth" title="Made to go together" tiles={[{ image: "/images/site/about-fabric.webp", alt: "Rolls of natural cloth stacked end on" }, { image: "/images/site/store-rail.webp", alt: "Clothes hanging in the store" }]}><div className={under}><p className="max-w-[50ch] text-lg">We work in black, white, earth tones and denim, with one strong colour when it is called for. What you buy this year should still get on with what you bought last year.</p><ButtonLink href="/lookbook" size="lg">See the lookbook</ButtonLink></div></Spread></section>
      <section aria-labelledby="fit" className="pb-20 md:pb-32"><Spread id="fit" title="Then we make it fit" tiles={[{ image: "/images/site/about-tailor.webp", alt: "Tailor fitting a pinstripe waistcoat" }, { image: "/images/site/dept-atelier.webp", alt: "Tailor pinning a garment on a dress form" }]}><div className={under}><p className="max-w-[50ch] text-lg">Good clothes look better when they are cut to you. Our tailors shorten, take in and let out, and our stylists help you put it all together. Book either one online.</p><ButtonLink href="/services" size="lg">Tailoring and styling</ButtonLink></div></Spread></section>
    </article>
  );
}
