import { PageHead } from "@/components/site/page-head";
import { addressLines, getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { ContactForm } from "./contact-form";
export const metadata: Metadata = { title: "Contact the shop", description: "Ask about an order, a size, a return or an alteration. Write, call or come in.", alternates: { canonical: "/contact" } };
export default function ContactPage() {
  const s = getSettings(), at = addressLines(s);
  return <><PageHead title="Ask us anything" tiles={[{ image: "/images/site/store-interior.webp", alt: "Inside the store" }]}><p>Sizes, returns, a wedding in three weeks. Tell us what is going on and a person from the shop will write back.</p></PageHead>
    <div className="shell grid gap-12 pb-24 md:grid-cols-[1.4fr_1fr] md:gap-20"><ContactForm />{(s.email || s.phone || at.length > 0) && <address className="grid content-start gap-6 not-italic">{s.email && <p><b className="block">Email</b><a href={`mailto:${s.email}`} className="underline underline-offset-4">{s.email}</a></p>}{s.phone && <p><b className="block">Phone</b><a href={`tel:${s.phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4">{s.phone}</a></p>}{at.length > 0 && <p><b className="block">Shop</b>{at.map((l) => <span key={l} className="block">{l}</span>)}</p>}</address>}</div></>;
}
