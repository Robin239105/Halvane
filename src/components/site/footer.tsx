import { allCategories } from "@/lib/catalog";
import { addressLines, type Settings } from "@/lib/settings";
import Link from "next/link";
import { CookieSettingsButton } from "./cookies";
import { Newsletter } from "./forms";
import { Logo, SocialLinks } from "./logo";

export function Footer({ settings: s }: { settings: Settings }) {
  const groups = [
    { title: "Shop", links: [...allCategories().map((c) => [c.name, `/shop/${c.slug}`]), ["Lookbook", "/lookbook"]] },
    { title: "In store", links: [["Tailoring", "/services#tailoring"], ["Personal styling", "/services#styling"], ["Book a visit", "/book"], ["Find the store", "/visit"]] },
    { title: "Help", links: [["Contact", "/contact"], ["Questions", "/faq"], ["Size guide", "/size-guide"], ["Fitting room", "/fitting-room"], ["Delivery and returns", "/legal/delivery-and-returns"], ["Track an order", "/track"], ["About Halvane", "/about"], ["Journal", "/journal"]] },
    { title: "Legal", links: [["Privacy", "/legal/privacy"], ["Terms of sale", "/legal/terms"], ["Cookies", "/legal/cookies"], ["Accessibility", "/legal/accessibility"]] },
  ];
  return (
    <footer className="on-dark bg-ink text-white">
      <div className="shell grid gap-12 pt-16 pb-8">
        <div className="grid gap-8 md:grid-cols-2 md:items-end"><Newsletter /><SocialLinks links={s} className="md:justify-end" /></div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 border-t border-white/25 pt-10 md:grid-cols-4">
          {groups.map((g) => (
            <div key={g.title}>
              <h2 className="mb-3 text-lg font-medium">{g.title}</h2>
              <ul>{g.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-block py-1.5 underline-offset-4 hover:underline">{label}</Link></li>)}
                {g.title === "Legal" && <li><CookieSettingsButton /></li>}</ul>
            </div>
          ))}
        </nav>
        <Link href="/" className="rise block py-4 text-lacquer"><Logo /></Link>
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-3 text-sm">
          <p>© {[`${new Date().getFullYear()} ${s.shopName}`, addressLines(s).join(", ")].filter(Boolean).join(". ")}</p>
          <p>Developed by <a href="https://alaminrobin.com" target="_blank" rel="noopener" className="font-medium underline underline-offset-4 hover:text-dusk">Al Amin Robin</a></p>
        </div>
      </div>
    </footer>
  );
}
