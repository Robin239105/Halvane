import { CookieBanner } from "@/components/site/cookies";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { JsonLd, siteUrl } from "@/components/site/seo";
import { getMenu } from "@/lib/menu";
import { getSettings } from "@/lib/settings";

/** Never saved ahead: on Vercel saved pages run in a process of their own, and would not see what was changed in the admin. */
export const dynamic = "force-dynamic";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const t = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return (
    <div data-site className="contents">
      <a href="#main" className="sr-only z-50 bg-dusk px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <Header announcement={s.announcement} freeOver={s.freeShippingOverCents} menu={getMenu()} />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer settings={s} />
      <CookieBanner />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "ClothingStore", "@id": siteUrl("/#store"), name: s.shopName, url: siteUrl("/"),
        image: siteUrl("/images/site/store-interior.webp"), logo: siteUrl("/icon-512.png"), email: s.email || undefined, telephone: s.phone || undefined, priceRange: "$$",
        ...(s.addressLine && { address: { "@type": "PostalAddress", streetAddress: s.addressLine, addressLocality: s.city || undefined, postalCode: s.postcode || undefined, addressCountry: s.country || undefined } }),
        sameAs: [s.instagram, s.tiktok, s.pinterest].filter(Boolean),
        openingHoursSpecification: s.hours.flatMap((h, i) => (h.closed ? [] : [{ "@type": "OpeningHoursSpecification", dayOfWeek: days[i], opens: t(h.open), closes: t(h.close) }])),
      }} />
    </div>
  );
}
