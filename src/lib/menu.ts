import "server-only";
import { DEPT } from "@/content/departments";
import { db, schema } from "@/db";
import { DEPARTMENTS } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { activeProducts, allCategories, type FullProduct } from "./catalog";
import type { ShoeStyle } from "./garment";
import { getLooks } from "./looks";

export type MenuLink = { label: string; href: string };
export type MenuEntry = MenuLink & { groups: { title: string; links: MenuLink[] }[]; tiles: (MenuLink & { image: string })[] };

const STYLE: Record<ShoeStyle, string> = { sneaker: "Sneakers", boot: "Boots", heel: "Heels", loafer: "Loafers", sandal: "Sandals" };

/** The main menu, built from what is on sale, so it never lists an empty shelf. */
export function getMenu(): MenuEntry[] {
  const products = activeProducts(), looks = getLooks(), cats = allCategories();
  const services = db.select().from(schema.services).where(eq(schema.services.active, true)).orderBy(asc(schema.services.sort)).all();
  const posts = db.select().from(schema.posts).where(eq(schema.posts.status, "published")).orderBy(desc(schema.posts.publishedAt)).limit(3).all();
  const fits = (p: FullProduct, g?: string) => !g || p.gender === g || p.gender === "unisex";
  const isShoe = (p: FullProduct) => p.garment?.type === "shoes";
  const styles = (g?: string) => [...new Set(products.filter((p) => isShoe(p) && fits(p, g)).flatMap((p) => p.garment?.shoe ?? []))].map((s) => ({ label: STYLE[s], href: `/shop/shoes?${new URLSearchParams({ ...(g && { for: g }), q: s })}` }));
  const tile = (p?: FullProduct) => (p?.images[0] ? [{ label: p.name, href: `/product/${p.slug}`, image: p.images[0].url }] : []);
  const help = [{ label: "Size guide", href: "/size-guide" }, { label: "Fitting room", href: "/fitting-room" }];

  const forWhom = (g: "women" | "men", label: string): MenuEntry => {
    const mine = products.filter((p) => fits(p, g)), clothes = mine.filter((p) => !isShoe(p)), stars = clothes.filter((p) => p.featured && p.gender === g);
    return {
      label, href: `/shop?for=${g}`,
      groups: [
        { title: "Clothing", links: [{ label: g === "women" ? "All womenswear" : "All menswear", href: `/shop?for=${g}` }, ...cats.filter((c) => clothes.some((p) => p.categoryId === c.id)).map((c) => ({ label: c.name, href: `/shop/${c.slug}?for=${g}` }))] },
        { title: "Shoes", links: [{ label: "All shoes", href: `/shop/shoes?for=${g}` }, ...styles(g)] },
        { title: "Outfits", links: looks.filter((l) => l.shape === g).map((l) => ({ label: l.label, href: `/lookbook#${l.id}` })) },
        { title: "Get the fit right", links: [...help, ...DEPARTMENTS.map((d) => ({ label: DEPT[d].name, href: `/services#${d}` }))] },
      ],
      tiles: stars.slice(-2).flatMap(tile),
    };
  };
  const shoes = products.filter(isShoe);
  return [
    forWhom("women", "Women"), forWhom("men", "Men"),
    { label: "Shoes", href: "/shop/shoes", groups: [
      { title: "By style", links: [{ label: "All shoes", href: "/shop/shoes" }, ...styles()] },
      { title: "For", links: [{ label: "Women's shoes", href: "/shop/shoes?for=women" }, { label: "Men's shoes", href: "/shop/shoes?for=men" }] },
      { title: "Help", links: [{ label: "Shoe size chart", href: "/size-guide#shoes" }, { label: "Delivery and returns", href: "/legal/delivery-and-returns" }] },
    ], tiles: [shoes.find((p) => p.gender === "women"), shoes.find((p) => p.gender === "men")].flatMap(tile) },
    { label: "Lookbook", href: "/lookbook", groups: (["women", "men"] as const).map((g) => ({ title: g === "women" ? "Women's looks" : "Men's looks", links: looks.filter((l) => l.shape === g).map((l) => ({ label: l.label, href: `/lookbook#${l.id}` })) })), tiles: [looks.find((l) => l.shape === "women"), looks.find((l) => l.shape === "men")].flatMap((l) => (l?.image ? [{ label: l.label, href: `/lookbook#${l.id}`, image: l.image }] : [])) },
    { label: "Tailoring", href: "/services", groups: [
      ...DEPARTMENTS.map((d) => ({ title: DEPT[d].name, links: services.filter((s) => s.department === d).map((s) => ({ label: s.name, href: `/services/${s.slug}` })) })),
      { title: "Plan your visit", links: [{ label: "Book a visit", href: "/book" }, { label: "Find the store", href: "/visit" }, { label: "Find a booking", href: "/track" }] },
    ], tiles: DEPARTMENTS.map((d) => ({ label: DEPT[d].name, href: `/services#${d}`, image: DEPT[d].image })) },
    { label: "About", href: "/about", groups: [
      { title: "Halvane", links: [{ label: "About us", href: "/about" }, { label: "Find the store", href: "/visit" }, { label: "Journal", href: "/journal" }] },
      { title: "Latest reads", links: posts.map((p) => ({ label: p.title, href: `/journal/${p.slug}` })) },
      { title: "Help", links: [{ label: "Contact", href: "/contact" }, { label: "Questions", href: "/faq" }, { label: "Track an order", href: "/track" }, { label: "Delivery and returns", href: "/legal/delivery-and-returns" }] },
    ], tiles: posts.filter((p) => p.image).slice(0, 2).map((p) => ({ label: p.title, href: `/journal/${p.slug}`, image: p.image })) },
  ].map((m) => ({ ...m, groups: m.groups.filter((g) => g.links.length) }));
}
