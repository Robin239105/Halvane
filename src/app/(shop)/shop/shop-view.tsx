"use client";
import { ProductCard } from "@/components/site/product-card";
import { Drawer } from "@/components/site/dialog";
import { Button, Select } from "@/components/ui";
import type { CardProduct } from "@/lib/catalog";
import { cx } from "@/lib/format";
import { compareSizes } from "@/lib/garment";
import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

type Cat = { slug: string; name: string };
const SORTS = { new: "Newest", low: "Price, low to high", high: "Price, high to low" };

/** Filters live in the URL, so a filtered page can be shared, bookmarked and stepped back through. */
export function ShopView({ products, categories, current }: { products: CardProduct[]; categories: Cat[]; current?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const get = (k: string) => params.get(k) ?? "";
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    router.replace(`${path}${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const q = get("q").toLowerCase().trim(), who = get("for"), size = get("size"), color = get("color"), sort = get("sort") || "new";

  const sizes = useMemo(() => [...new Set(products.flatMap((p) => p.sizes))].sort(compareSizes), [products]);
  const colors = useMemo(() => [...new Map(products.flatMap((p) => p.colors.map((c) => [c.name, c.hex] as const)))], [products]);
  const shown = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean).map((w) => w.replace(/(es|s)$/, ""));
    const list = products.filter((p) => {
      const hay = `${p.name} ${p.category} ${p.gender} ${p.garment?.type ?? ""} ${p.garment?.shoe ?? ""} ${p.garment?.pattern ?? ""} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase();
      return words.every((w) => hay.includes(w)) && (!who || p.gender === who || p.gender === "unisex")
        && (!size || p.variants.some((v) => v.size === size && v.stock > 0 && (!color || v.color === color))) && (!color || p.colors.some((c) => c.name === color));
    });
    return list.sort((a, b) => (sort === "low" ? a.priceCents - b.priceCents : sort === "high" ? b.priceCents - a.priceCents : b.id - a.id));
  }, [products, q, who, size, color, sort]);

  const active = [who, size, color].filter(Boolean).length;
  const chip = (on: boolean) => cx("min-h-10 rounded-full border px-4 text-sm font-medium transition-colors", on ? "border-ink bg-ink text-white" : "border-ink/35 hover:border-ink");
  const suffix = who ? `?for=${who}` : "";
  return (
    <>
      <div className="sticky top-16 z-20 border-y border-line bg-paper">
        <div className="shell flex items-center gap-3 py-2.5">
          <nav aria-label="Departments" className="no-scrollbar -ml-2 flex flex-1 gap-1 overflow-x-auto">
            {[{ slug: "", name: "All" }, ...categories].map((c) => {
              const on = (current ?? "") === c.slug;
              return <Link key={c.slug} href={`/shop${c.slug ? `/${c.slug}` : ""}${suffix}`} aria-current={on ? "page" : undefined} className={cx("rounded-sm px-3 py-2 whitespace-nowrap", on ? "font-medium underline underline-offset-8" : "hover:bg-mist")}>{c.name}</Link>;
            })}
          </nav>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}><SlidersHorizontal className="size-4" />Filter{active > 0 && ` (${active})`}</Button>
        </div>
      </div>
      <p role="status" className="shell py-5 text-soft">{shown.length} {shown.length === 1 ? "piece" : "pieces"}{q && <> for “{get("q")}” <button type="button" className="ml-2 text-ink underline underline-offset-4" onClick={() => set("q", "")}>Clear search</button></>}</p>
      {shown.length === 0 ? (
        <div className="shell grid justify-items-start gap-5 pt-6 pb-24">
          <p className="display text-3xl">Nothing matches</p>
          <p className="text-soft">Try another size or colour, or start again with everything.</p>
          <Button onClick={() => router.replace("/shop")}>Show everything</Button>
        </div>
      ) : (
        <div className="shell grid grid-cols-2 gap-x-1.5 gap-y-10 pb-24 md:grid-cols-3">
          {shown.map((p, i) => <ProductCard key={`${p.id}${color}`} p={p} color={color} priority={i < 3} sizes="(min-width: 768px) 32vw, 50vw" />)}
        </div>
      )}
      <Drawer open={open} onClose={() => setOpen(false)} title="Filter">
        <div className="grid flex-1 content-start gap-7 overflow-y-auto px-5 py-4">
          <fieldset><legend className="mb-2.5 font-semibold">For</legend><div className="flex flex-wrap gap-2">{[["", "Everyone"], ["women", "Women"], ["men", "Men"]].map(([v, l]) => <button key={v} type="button" aria-pressed={who === v} onClick={() => set("for", v)} className={chip(who === v)}>{l}</button>)}</div></fieldset>
          <fieldset><legend className="mb-2.5 font-semibold">Size, in stock now</legend><div className="flex flex-wrap gap-2">{sizes.map((s) => <button key={s} type="button" aria-pressed={size === s} onClick={() => set("size", size === s ? "" : s)} className={chip(size === s)}>{s}</button>)}</div></fieldset>
          <fieldset><legend className="mb-2.5 font-semibold">Colour</legend><div className="flex flex-wrap gap-2">{colors.map(([n, hex]) => <button key={n} type="button" aria-pressed={color === n} onClick={() => set("color", color === n ? "" : n)} className={cx(chip(color === n), "inline-flex items-center gap-2")}><span className="size-4 rounded-full border border-ink/25" style={{ background: hex }} />{n}</button>)}</div></fieldset>
          <div className="grid gap-1.5"><label htmlFor="sort" className="font-semibold">Sort by</label><Select id="sort" value={sort} onChange={(e) => set("sort", e.target.value === "new" ? "" : e.target.value)}>{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-line p-5"><Button variant="outline" onClick={() => router.replace(path, { scroll: false })}>Clear all</Button><Button onClick={() => setOpen(false)}>Show {shown.length}</Button></div>
      </Drawer>
    </>
  );
}
