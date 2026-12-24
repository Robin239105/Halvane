import { PageHead } from "@/components/site/page-head";
import { JsonLd } from "@/components/site/seo";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Questions we hear a lot", description: "Answers about sizes, the online fitting room, delivery, returns, paying, alterations and styling at Halvane.", alternates: { canonical: "/faq" } };
export default function FaqPage() {
  const s = getSettings();
  const groups: [string, [string, string][]][] = [
    ["Size and fit", [
      ["How does the online fitting room work?", "Set the figure to your height, chest, waist and hips, then choose clothes to put on it. Each size is drawn to its real cutting measurements, so you can see where it sits close and where it hangs loose."],
      ["Can I see clothes on myself?", "Yes. Choose \"On you\" in the fitting room, then use your camera or a photo. It works best standing straight, facing the camera, with your shoulders and hips in view."],
      ["Do you keep my photo?", "No. The photo never leaves your device."],
      ["How accurate is it?", "Think of it as a good guide to size and shape. Fabric behaves a little differently on every body, which is why returns are free."],
    ]],
    ["Orders", [
      ["How do I pay?", "When your order arrives, or at the counter if you collect. We do not take card details on this site."],
      ["What does delivery cost?", `${money(s.shippingCents)}, or free over ${money(s.freeShippingOverCents)}. Collecting from the shop is always free.`],
      ["Can I return something?", `Yes, within ${s.returnDays} days, unworn and with its tags on. Returns are free.`],
      ["Where is my order?", "Open Track an order and enter your order number and email. The page shows the current status."],
    ]],
    ["Tailoring and styling", [
      ["Do I need to book?", "Booking guarantees your time. If a tailor is free when you walk in, we will see you then."],
      ["Can I cancel?", "Yes, online, any time before your visit. Open your booking and press Cancel booking."],
      ["Can you alter clothes I bought elsewhere?", "Yes. Bring the piece along and wear the shoes you plan to wear with it."],
    ]],
  ];
  return (
    <><JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: groups.flatMap(([, q]) => q.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } }))) }} />
      <PageHead title="Questions we hear a lot"><p>Not here? <Link href="/contact" className="text-ink underline underline-offset-4">Ask us</Link> and a person will answer.</p></PageHead>
      <div className="shell grid gap-14 pb-24">{groups.map(([t, q]) => <section key={t} className="grid gap-4 md:grid-cols-[1fr_2fr]"><h2 className="display text-3xl">{t}</h2><div className="border-t border-line">{q.map(([a, b]) => <details key={a} className="group border-b border-line"><summary className="flex min-h-15 list-none items-center justify-between gap-4 text-lg font-semibold">{a}<span aria-hidden className="text-2xl transition-transform group-open:rotate-45">+</span></summary><p className="max-w-[62ch] pb-6 text-soft">{b}</p></details>)}</div></section>)}</div></>
  );
}
