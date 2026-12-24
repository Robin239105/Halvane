"use client";
import { useHydrated, useShop } from "@/lib/store";
import { Heart, Menu, Search, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { BagButton } from "./bag";
import { Drawer } from "./dialog";
import { Logo } from "./logo";
import { MegaMenu, MenuAccordion } from "./mega-menu";
import type { MenuEntry } from "@/lib/menu";

const MORE = [{ href: "/shop", label: "All clothes" }, { href: "/wishlist", label: "Saved" }, { href: "/account", label: "Your account" }, { href: "/track", label: "Track an order" }];
const icon = "grid size-11 place-items-center rounded-full hover:bg-mist";

export function Header({ announcement, freeOver, menu }: { announcement: string; freeOver: number; menu: MenuEntry[] }) {
  const path = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const { wishlist } = useShop();
  const brand = useRef<HTMLAnchorElement>(null);
  const home = path === "/";
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  useEffect(() => { setDrawer(false); setSearch(false); }, [path]);
  // Home only: the wordmark docks into the header over the first half screen of scrolling.
  useEffect(() => {
    const el = brand.current;
    if (!home || !el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const dock = () => {
      const raw = Math.min(1, scrollY / (innerHeight * 0.55)), p = still.matches ? Math.round(raw) : 1 - (1 - raw) ** 2;
      el.style.setProperty("--p", p.toFixed(4));
      el.toggleAttribute("data-docked", p > 0.98);
    };
    dock();
    addEventListener("scroll", dock, { passive: true }); addEventListener("resize", dock);
    return () => { removeEventListener("scroll", dock); removeEventListener("resize", dock); };
  }, [home]);
  return (
    <>
      {announcement && <p className="on-dark bg-ink px-4 py-2 text-center text-sm text-white">{announcement}</p>}
      <header className="sticky top-0 z-40 bg-paper">
        <div className="shell relative flex h-16 items-center">
          <button type="button" className={cx(icon, "-ml-3 lg:hidden")} aria-label="Menu" onClick={() => setDrawer(true)}><Menu className="size-5" /></button>
          <MegaMenu menu={menu} />
          <Link key={home ? "home" : "page"} ref={brand} href="/" data-hero={home || undefined} className="brand"><Logo /></Link>
          <span className="ml-auto" />
          <button type="button" className={icon} aria-label="Search" onClick={() => setSearch(true)}><Search className="size-5" strokeWidth={1.8} /></button>
          <Link href="/account" className={cx(icon, "max-sm:hidden")} aria-label="Your account"><User className="size-5" strokeWidth={1.8} /></Link>
          <Link href="/wishlist" className={cx(icon, "relative max-sm:hidden")} aria-label={`Saved pieces, ${hydrated ? wishlist.length : 0}`}>
            <Heart className="size-5" strokeWidth={1.8} fill={hydrated && wishlist.length ? "currentColor" : "none"} />
          </Link>
          <BagButton freeOver={freeOver} />
        </div>
      </header>
      <Drawer open={drawer} onClose={() => setDrawer(false)} title="Menu" side="left" dark>
        <nav aria-label="Menu" className="flex-1 overflow-y-auto px-5 pb-8">
          <MenuAccordion menu={menu} onGo={() => setDrawer(false)} />
          <ul className="mt-5 grid grid-cols-2 gap-x-5">
            {MORE.map((n) => <li key={n.href}><Link href={n.href} onClick={() => setDrawer(false)} className="block py-2.5 hover:underline">{n.label}</Link></li>)}
          </ul>
        </nav>
      </Drawer>
      <Drawer open={search} onClose={() => setSearch(false)} title="What are you after?">
        <form className="grid gap-5 px-5 pt-3" onSubmit={(e) => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q")).trim(); setSearch(false); router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop"); }}>
          <label htmlFor="q" className="sr-only">Search clothes</label>
          <input id="q" name="q" type="search" autoFocus placeholder="Linen shirt, black boots" className="h-14 w-full border-b-2 border-ink bg-transparent text-xl placeholder:text-soft/70 focus:outline-none" />
          <ul className="flex flex-wrap gap-2">
            {["dress", "white shirt", "denim", "jacket", "sneakers"].map((q) => <li key={q}><Link href={`/shop?q=${encodeURIComponent(q)}`} onClick={() => setSearch(false)} className="block rounded-full border border-ink/40 px-4 py-2 text-sm hover:bg-ink hover:text-white">{q}</Link></li>)}
          </ul>
        </form>
      </Drawer>
    </>
  );
}
