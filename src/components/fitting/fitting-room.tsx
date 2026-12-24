"use client";
import { Button, ButtonLink } from "@/components/ui";
import type { CardProduct } from "@/lib/catalog";
import { photosIn } from "@/lib/colors";
import { cx, money } from "@/lib/format";
import { DEFAULT_BODY, fitReport, recommendSize, type BodyShape, type FitReport, type FitVerdict, type Measurements, type WornItem } from "@/lib/garment";
import { useHydrated, useShop } from "@/lib/store";
import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { DressForm, PhotoMirror, type DressFormHandle, type View } from ".";

// ---- fit advice in plain words -------------------------------------------------------------------------------------
const WORD: Record<FitVerdict, string> = { tight: "too tight", close: "close", right: "right", roomy: "roomy", loose: "loose" };
const join = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
export function fitWords(report: FitReport | null, size: string, best: string | null) {
  if (!report) return "Shoes are true to size. Between two? Take the larger.";
  const by = new Map<FitVerdict, string[]>(); for (const a of report.areas) by.set(a.verdict, [...(by.get(a.verdict) ?? []), a.area]);
  const text = [...by].map(([v, areas]) => `${WORD[v]} at the ${join(areas)}`).join(", ");
  return `${text[0].toUpperCase()}${text.slice(1)}.${best && best !== size ? ` Try ${best}.` : best === size ? " This is your size." : ""}`;
}

/** The size to hang on the form first: the one cut for this body, if it is in stock. */
function firstSize(p: CardProduct, hex: string, body: Measurements, shape: BodyShape) {
  const stocked = p.sizes.filter((s) => p.variants.some((v) => v.size === s && v.colorHex === hex && v.stock > 0)), best = recommendSize(body, shape, p.garment!.type, p.sizes);
  if (best) return best;
  const from = stocked.length ? stocked : p.sizes; return from[Math.floor((from.length - 1) / 2)] ?? "M";
}
const toWorn = (p: CardProduct, hex: string, size: string): WornItem => ({ productId: p.id, name: p.name, spec: p.garment!, colorHex: hex, size });

const chip = "min-h-11 rounded-sm border px-3.5 text-[0.95rem] font-semibold transition-colors border-ink/40 bg-white hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white";

export function FittingRoom({ products, add, size, color }: { products: CardProduct[]; add?: string; size?: string; color?: string }) {
  const ready = useHydrated(), shop = useShop(), form = useRef<DressFormHandle>(null), arrived = useRef("");
  const shape = ready ? shop.shape : "women", body = ready ? shop.body : DEFAULT_BODY.women, stored = ready ? shop.worn : null;
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const worn = useMemo(() => (stored ?? []).filter((w) => byId.has(w.productId)), [stored, byId]);
  const [tab, setTab] = useState<"form" | "you">("form"), [view, setView] = useState<View>("front"), [bagged, setBagged] = useState(false), [said, setSaid] = useState("");

  // A piece that has left the catalogue comes off, so the count in the header matches the figure.
  useEffect(() => { if (products.length) for (const w of stored ?? []) if (!byId.has(w.productId)) useShop.getState().takeOff(w.productId); }, [stored, byId, products]);

  // Arriving from a product page: hang that piece on the form straight away.
  useEffect(() => {
    const p = products.find((x) => x.slug === add), key = `${add}|${size}|${color}`;
    if (!ready || !p?.garment || arrived.current === key) return; arrived.current = key;
    const s = useShop.getState(); if (p.gender !== "unisex" && p.gender !== s.shape) s.setShape(p.gender);
    const now = useShop.getState(), hex = (p.colors.find((c) => c.name === color) ?? p.colors[0])?.hex ?? "#888888";
    now.wear(toWorn(p, hex, size && p.sizes.includes(size) ? size : firstSize(p, hex, now.body, now.shape)));
  }, [ready, products, add, size, color]);

  const say = (w: WornItem) => setSaid(`${w.name}, size ${w.size}. ${fitWords(fitReport(body, shape, w.spec.type, w.size), w.size, null)}`);
  const put = (w: WornItem) => { shop.wear(w); setBagged(false); say(w); };
  const toggle = (p: CardProduct) => {
    if (worn.some((w) => w.productId === p.id)) { shop.takeOff(p.id); setBagged(false); setSaid(`${p.name} is off.`); return; }
    const hex = (p.colors.find((c) => p.variants.some((v) => v.colorHex === c.hex && v.stock > 0)) ?? p.colors[0])?.hex ?? "#888888"; put(toWorn(p, hex, firstSize(p, hex, body, shape)));
  };
  const look = (v: View) => { setView(v); form.current?.setView(v); };

  const lines = worn.map((w) => { const p = byId.get(w.productId)!; return { w, p, variant: p.variants.find((v) => v.size === w.size && v.colorHex === w.colorHex && v.stock > 0) }; });
  const buy = lines.filter((l) => l.variant), total = buy.reduce((n, l) => n + l.p.priceCents, 0), missing = lines.length - buy.length;
  const addOutfit = () => {
    for (const { p, variant: v } of buy) shop.addToBag({ variantId: v!.id, productId: p.id, slug: p.slug, name: p.name, size: v!.size, color: v!.color, image: photosIn(p.images, v!.color)[0]?.url ?? "", priceCents: p.priceCents, qty: 1 });
    setBagged(true); setSaid(`${buy.length === 1 ? "1 piece" : `${buy.length} pieces`} added to your bag.`);
  };

  return (
    <div className="shell grid gap-x-8 gap-y-6 pt-5 pb-16 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <p role="status" className="sr-only">{said}</p>
      <div className="grid min-w-0 content-start gap-4 max-lg:contents lg:sticky lg:top-20 lg:self-start">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h1 className="display text-[clamp(1.9rem,3.1vw,2.7rem)]">The fitting room</h1>
          <div className="flex gap-1 rounded-sm bg-mist p-1" role="group" aria-label="Where to try it on">
            {([["form", "On a figure"], ["you", "On you"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className="min-h-11 rounded-sm px-4 font-semibold transition-colors hover:bg-white/60 aria-pressed:bg-ink aria-pressed:text-white">{l}</button>)}
          </div>
        </div>

        <div className={cx("relative isolate flex overflow-hidden bg-mist", tab === "form" ? "h-[48svh] min-h-88 max-lg:sticky max-lg:top-[var(--room-top,4.5rem)] max-lg:z-10 lg:h-[min(48rem,calc(100svh-19rem))] lg:min-h-120" : "h-[80svh] min-h-136 lg:h-[min(56rem,calc(100svh-12rem))]")}>
          <div className="relative min-w-0 flex-1 bg-paper">
            {tab === "form" ? <>
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-[13%] border-t border-line bg-mist" />
              <DressForm ref={form} shape={shape} body={body} items={worn} className="absolute inset-0" />
              <div className="absolute top-2 left-2 flex flex-col gap-1.5 sm:top-3 sm:left-3" role="group" aria-label="Turn the figure">
                {(["front", "side", "back"] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => look(v)} className={cx(chip, "capitalize max-sm:px-2.5 max-sm:text-sm")}>{v}</button>)}
              </div>
            </> : <PhotoMirror items={worn} shape={shape} body={body} className="absolute inset-0 bg-paper" />}
          </div>
        </div>

        <ClothesRail products={products} worn={worn} onToggle={toggle} shape={shape} />
      </div>

      {/* Keeps focused controls clear of the pinned mirror on small screens. */}
      <div className="grid content-start gap-8 max-lg:[&_button]:scroll-mt-[calc(48svh+6rem)] max-lg:[&_input]:scroll-mt-[calc(48svh+6rem)]">
        <section aria-labelledby="wearing">
          <div className="flex items-baseline justify-between gap-4"><h2 id="wearing" className="display text-2xl">Wearing now</h2>{worn.length > 0 && <button type="button" onClick={() => { shop.undress(); setBagged(false); setSaid("Everything is off."); }} className="min-h-11 text-sm underline underline-offset-4 hover:text-lacquer">Take it all off</button>}</div>
          {!worn.length ? <p className="mt-2 text-soft">{products.length ? "Nothing yet. Choose a piece to put it on, and tap it again to take it off." : "The collection is being restocked."}</p>
            : <ul className="mt-1 divide-y divide-line border-y border-line">{lines.map(({ w, p, variant }) => <WornRow key={p.id} w={w} p={p} soldOut={!variant} body={body} shape={shape} onChange={put} onRemove={() => toggle(p)} />)}</ul>}
          {worn.length > 0 && <div className="mt-4 grid gap-2">
            <Button size="lg" className="w-full tabular-nums" disabled={!buy.length} onClick={addOutfit}>{!buy.length ? "Sold out in these sizes" : bagged ? "In your bag" : `Add this outfit to bag, ${money(total)}`}</Button>
            {missing > 0 && buy.length > 0 && <p className="text-sm text-soft">{missing === 1 ? "1 piece is" : `${missing} pieces are`} sold out in this size and will not be added.</p>}
            {bagged && <ButtonLink href="/bag" variant="outline">Go to your bag</ButtonLink>}
          </div>}
        </section>
        <BodyPanel shape={shape} body={body} onShape={shop.setShape} onBody={shop.setBody} />
      </div>
    </div>
  );
}

// ---- one piece on the form -------------------------------------------------------------------------------------------
function WornRow({ w, p, soldOut, body, shape, onChange, onRemove }: { w: WornItem; p: CardProduct; soldOut: boolean; body: Measurements; shape: BodyShape; onChange: (w: WornItem) => void; onRemove: () => void }) {
  const best = recommendSize(body, shape, w.spec.type, p.sizes), report = fitReport(body, shape, w.spec.type, w.size), color = p.colors.find((c) => c.hex === w.colorHex)?.name;
  return (
    <li className="grid gap-2.5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="font-semibold">{p.name}</h3><p className="text-sm text-soft">{money(p.priceCents)}{color && `, ${color}`}</p></div>
        <button type="button" onClick={onRemove} aria-label={`Take off ${p.name}`} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-mist"><X className="size-5" /></button>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Size of ${p.name}`}>
        {p.sizes.map((s) => {
          const out = !p.variants.some((v) => v.size === s && v.colorHex === w.colorHex && v.stock > 0);
          return <button key={s} type="button" aria-pressed={s === w.size} aria-label={`${s}${s === best ? ", your size" : ""}${out ? ", sold out" : ""}`} onClick={() => onChange({ ...w, size: s })} className={cx(chip, "relative min-w-11 px-2", out && "line-through opacity-70")}>{s}{s === best && <span aria-hidden className="absolute -top-1.5 -right-1.5 size-4 rounded-full border-2 border-paper bg-dusk" />}</button>;
        })}
      </div>
      {p.colors.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label={`Colour of ${p.name}`}>{p.colors.map((c) => <button key={c.name} type="button" aria-pressed={c.hex === w.colorHex} aria-label={c.name} title={c.name} onClick={() => onChange({ ...w, colorHex: c.hex })} className="size-11 rounded-full border-4 border-paper ring-1 ring-ink/30 aria-pressed:ring-2 aria-pressed:ring-ink" style={{ background: c.hex }} />)}</div>}
      <p className="text-[0.95rem]">{fitWords(report, w.size, best)}{soldOut && <span className="font-semibold text-bad"> Sold out in {w.size}.</span>}</p>
    </li>
  );
}

// ---- the rail ----------------------------------------------------------------------------------------------------------
function ClothesRail({ products, worn, onToggle, shape }: { products: CardProduct[]; worn: WornItem[]; onToggle: (p: CardProduct) => void; shape: BodyShape }) {
  const [cat, setCat] = useState(""), [who, setWho] = useState<"mine" | "all">("mine");
  const cats = useMemo(() => [...new Map(products.map((p) => [p.categorySlug, p.category]))], [products]);
  const list = products.filter((p) => (!cat || p.categorySlug === cat) && (who === "all" || p.gender === "unisex" || p.gender === shape));
  if (!products.length) return <section aria-labelledby="rail" className="border-t border-ink pt-5"><h2 id="rail" className="display text-2xl">Nothing to try just now</h2><p className="mt-2 max-w-[52ch] text-soft">New pieces are on their way. You can still save your measurements for later.</p></section>;
  return (
    <section aria-labelledby="rail" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <h2 id="rail" className="display text-2xl">Choose pieces</h2>
        <div className="flex gap-1.5 lg:order-3" role="group" aria-label="Collection">{([["mine", shape === "women" ? "Women" : "Men"], ["all", "Everything"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={chip}>{l}</button>)}</div>
        <div className="no-scrollbar -mx-1 flex min-w-0 max-lg:basis-full lg:flex-1 gap-1.5 overflow-x-auto p-1" role="group" aria-label="Category">{[["", "All"] as const, ...cats].map(([k, l]) => <button key={k} type="button" aria-pressed={cat === k} onClick={() => setCat(k)} className={cx(chip, "shrink-0")}>{l}</button>)}</div>
      </div>
      <div className="relative mt-3">
        {list.length ? <ul className="relative flex gap-3 overflow-x-auto pb-3">{list.map((p) => {
          const on = worn.some((w) => w.productId === p.id);
          return (
            <li key={p.id} className="w-28 shrink-0 sm:w-32">
              <button type="button" aria-pressed={on} onClick={() => onToggle(p)} className="group block w-full text-left" aria-label={`${p.name}, ${money(p.priceCents)}${p.inStock ? "" : ", sold out"}`}>
                <span className={cx("relative block aspect-4/5 overflow-hidden bg-mist ring-inset", on && "outline-3 -outline-offset-3 outline-lacquer")}>
                  {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="128px" className="object-cover transition-transform duration-500 group-hover:scale-104" />}
                  {on && <span className="absolute inset-x-0 bottom-0 bg-lacquer py-1 text-center text-sm font-semibold text-white">On</span>}
                </span>
                <span className="mt-1.5 block text-sm leading-tight font-medium">{p.name}</span><span className="block text-sm text-soft tabular-nums">{money(p.priceCents)}</span>
              </button>
            </li>
          );
        })}</ul> : <p className="pt-9 pb-4 text-soft">Nothing here for this figure. Try Everything, or another category.</p>}
      </div>
    </section>
  );
}

// ---- measurements ------------------------------------------------------------------------------------------------------
const FIELDS = [["heightCm", "Height", 145, 200], ["chestCm", "Chest", 74, 130], ["waistCm", "Waist", 56, 125], ["hipCm", "Hip", 80, 135]] as const;
function BodyPanel({ shape, body, onShape, onBody }: { shape: BodyShape; body: Measurements; onShape: (s: BodyShape) => void; onBody: (b: Measurements) => void }) {
  const [inches, setInches] = useState(false);
  const show = (k: keyof Measurements, cm: number) => { if (!inches) return `${cm} cm`; const n = Math.round((cm / 2.54) * 2) / 2; return k === "heightCm" ? `${Math.floor(Math.round(cm / 2.54) / 12)} ft ${Math.round(cm / 2.54) % 12} in` : `${n} in`; };
  return (
    <section aria-labelledby="body">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="body" className="display text-2xl">Your measurements</h2>
        <div className="flex gap-1" role="group" aria-label="Units">{([[false, "cm"], [true, "in"]] as const).map(([v, l]) => <button key={l} type="button" aria-pressed={inches === v} onClick={() => setInches(v)} className={cx(chip, "min-w-11 px-2.5")}>{l}</button>)}</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-1.5" role="group" aria-label="Figure">{(["women", "men"] as const).map((s) => <button key={s} type="button" aria-pressed={shape === s} onClick={() => s !== shape && onShape(s)} className={cx(chip, "capitalize")}>{s}</button>)}</div>
      <div className="mt-3 grid gap-1">
        {FIELDS.map(([k, label, min, max]) => (
          <label key={k} className="grid grid-cols-[4rem_1fr_4.75rem] items-center gap-3 font-semibold">{label}
            <input type="range" min={min} max={max} value={body[k]} aria-valuetext={show(k, body[k])} onChange={(e) => onBody({ ...body, [k]: +e.target.value })} className="h-11 w-full accent-lacquer" />
            <output className="text-right font-normal tabular-nums">{show(k, body[k])}</output>
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-soft">Measure over thin clothes. We keep these on this device only, to suggest sizes as you shop.</p>
    </section>
  );
}
