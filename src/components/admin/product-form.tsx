"use client";
import { saveProduct } from "@/app/admin/_actions/products";
import { Button, Field, Input, Select } from "@/components/ui";
import { cx } from "@/lib/format";
import { slotOf, type GarmentSpec, type GarmentType } from "@/lib/garment";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { compactField, formSurface, FormSection, Thumb } from "./bits";
import { ActionForm, CheckField, SaveBar, SelectField, TextArea, TextField, useProblem } from "./form";
import { UploadButton } from "./image-field";

type Img = { id: number | null; url: string; alt: string; color: string };
type Var = { id: number; size: string; color: string; colorHex: string; sku: string; stock: number };
export type ProductInput = {
  id: number | null; name: string; slug: string; categoryId: number | ""; gender: string; status: string; featured: boolean; price: string; compareAt: string;
  summary: string; description: string; fabric: string; care: string; fitNote: string; garment: GarmentSpec | null; images: Img[]; variants: Var[];
};

export function ProductForm({ product: p, categories }: { product: ProductInput; categories: { id: number; name: string }[] }) {
  // Colours belong to the variants below. Photos point at their keys, so a renamed colour keeps its photos.
  const [colors, setColors] = useState<Line[]>(() => colorLines(p.variants));
  return (
    <ActionForm action={saveProduct}>
      <input type="hidden" name="id" value={p.id ?? ""} />
      <div className={formSurface}>
        <FormSection title="Basics" note="What customers read first.">
          <TextField label="Name" name="name" defaultValue={p.name} maxLength={120} required />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField label="Category" name="categoryId" defaultValue={p.categoryId} options={[["", "Pick a category"], ...categories.map((c) => [c.id, c.name] as const)]} />
            <SelectField label="Cut for" name="gender" defaultValue={p.gender} options={[["women", "Women"], ["men", "Men"], ["unisex", "Everyone"]]} />
          </div>
          <TextField label="Summary" name="summary" defaultValue={p.summary} maxLength={240} hint="One line under the name." />
          <TextArea label="Description" name="description" defaultValue={p.description} rows={6} maxLength={5000} />
        </FormSection>
        <FormSection title="Price and visibility">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Price" name="priceCents" defaultValue={p.price} inputMode="decimal" autoComplete="off" required />
            <TextField label="Price before the sale" name="compareAtCents" defaultValue={p.compareAt} inputMode="decimal" autoComplete="off" hint="Leave empty when it is not on sale." />
            <SelectField label="Status" name="status" defaultValue={p.status} options={[["draft", "Draft: only you can see it"], ["active", "Active: on sale"], ["archived", "Archived: hidden from the shop"]]} />
            <TextField label="Web address" name="slug" defaultValue={p.slug} maxLength={120} hint={p.id ? "Changing this breaks links people have saved." : "Leave empty to make one from the name."} />
          </div>
          <CheckField label="Feature this product" name="featured" defaultChecked={p.featured} hint="Featured products are picked first for New in on the home page." />
        </FormSection>
        <Images initial={p.images} colors={colors} />
        <Variants initial={p.variants} onColors={setColors} />
        <FormSection title="Fabric and fit">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextArea label="Fabric" name="fabric" defaultValue={p.fabric} maxLength={500} />
            <TextArea label="Care" name="care" defaultValue={p.care} maxLength={500} />
          </div>
          <TextField label="Fit note" name="fitNote" defaultValue={p.fitNote} maxLength={500} hint="For example: runs small, take one size up." />
        </FormSection>
        <TryOn initial={p.garment} />
      </div>
      <SaveBar label="Save product" cancelHref="/admin/products" />
    </ActionForm>
  );
}

const iconButton = "grid size-9 shrink-0 place-items-center rounded-sm hover:bg-mist disabled:opacity-30";
const Problem = ({ name }: { name: string }) => {
  const error = useProblem(name);
  return error ? <p tabIndex={-1} aria-invalid="true" role="alert" className="text-sm font-medium text-bad outline-none">{error}</p> : null;
};

const colorLines = (vs: Var[]) => [...new Map(vs.map((v) => [v.color, v.colorHex]))].map(([text, hex], i) => ({ key: 1000 + i, text, hex }));

function Images({ initial, colors }: { initial: Img[]; colors: Line[] }) {
  const [images, setImages] = useState(() => initial.map(({ color, ...i }) => ({ ...i, colorKey: colors.find((c) => c.text === color)?.key ?? null })));
  const payload = images.map(({ colorKey, ...i }) => ({ ...i, color: colors.find((c) => c.key === colorKey)?.text.trim() ?? "" }));
  const move = (i: number, by: number) => setImages((all) => { const next = [...all]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; });
  return (
    <FormSection title="Photos" note="The first photo is the cover. Say which colour each photo shows, and shoppers see it when they choose that colour. Up to 40, each under 10 MB.">
      <input type="hidden" name="images" value={JSON.stringify(payload)} />
      {images.length > 0 && (
        <ol className="divide-y divide-line border-y border-line">
          {images.map((img, i) => (
            <li key={img.url + (img.id ?? "")} className="flex items-center gap-3 py-3">
              <Thumb src={img.url} className="h-20 w-16" />
              <label className="grid min-w-0 grow gap-1 text-sm font-medium">
                {i === 0 ? "Describe the cover photo" : `Describe photo ${i + 1}`}
                <input value={img.alt} maxLength={200} onChange={(e) => setImages((all) => all.map((x, n) => (n === i ? { ...x, alt: e.target.value } : x)))} className={compactField} />
                {colors.length > 1 && <select aria-label={`Colour in photo ${i + 1}`} value={colors.some((c) => c.key === img.colorKey) ? img.colorKey! : ""} onChange={(e) => setImages((all) => all.map((x, n) => (n === i ? { ...x, colorKey: Number(e.target.value) || null } : x)))} className={cx(compactField, "max-w-60")}><option value="">Shows with every colour</option>{colors.map((c) => <option key={c.key} value={c.key}>{c.text}</option>)}</select>}
              </label>
              <div className="flex max-sm:flex-col">
                <button type="button" className={iconButton} disabled={i === 0} aria-label={`Move photo ${i + 1} up`} onClick={() => move(i, -1)}><ArrowUp size={16} aria-hidden /></button>
                <button type="button" className={iconButton} disabled={i === images.length - 1} aria-label={`Move photo ${i + 1} down`} onClick={() => move(i, 1)}><ArrowDown size={16} aria-hidden /></button>
                <button type="button" className={cx(iconButton, "text-bad")} aria-label={`Remove photo ${i + 1}`} onClick={() => setImages((all) => all.filter((_, n) => n !== i))}><Trash2 size={16} aria-hidden /></button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <UploadButton label="Upload photos" multiple onAdd={(url) => setImages((all) => [...all, { id: null, url, alt: "", colorKey: null }])} />
      <Problem name="images" />
    </FormSection>
  );
}

const LETTERS = ["XS", "S", "M", "L", "XL", "XXL"];
const EU = Array.from({ length: 11 }, (_, i) => String(36 + i));
const rank = (s: string) => { const l = LETTERS.indexOf(s.toUpperCase()); return l >= 0 ? l : /^\d+(\.\d+)?$/.test(s) ? 100 + Number(s) : 1000; };
type Line = { key: number; text: string };
type Cell = { id: number | null; sku: string; stock: string; was: number | null; off?: boolean };
const blank: Cell = { id: null, sku: "", stock: "0", was: null };

function Variants({ initial, onColors }: { initial: Var[]; onColors: (c: Line[]) => void }) {
  // Sizes and colours have their own keys, so renaming one keeps every variant id.
  const [state, setState] = useState(() => {
    const names = [...new Set(initial.map((v) => v.size))].sort((a, b) => rank(a) - rank(b));
    const sizes: Line[] = names.map((text, key) => ({ key, text }));
    const colors = colorLines(initial);
    const cells: Record<string, Cell> = {};
    for (const c of colors) for (const s of sizes) {
      const v = initial.find((x) => x.size === s.text && x.color === c.text);
      cells[`${c.key}:${s.key}`] = v ? { id: v.id, sku: v.sku, stock: String(v.stock), was: v.stock } : { ...blank, off: true };
    }
    return { sizes, colors, cells, next: 2000 };
  });
  const [size, setSize] = useState("");
  const [color, setColor] = useState({ text: "", hex: "#111112" });
  const { sizes, colors, cells } = state;
  useEffect(() => onColors(colors), [colors, onColors]);
  const cell = (c: number, s: number) => cells[`${c}:${s}`] ?? blank;
  const setCell = (c: number, s: number, part: Partial<Cell>) => setState((x) => ({ ...x, cells: { ...x.cells, [`${c}:${s}`]: { ...(x.cells[`${c}:${s}`] ?? blank), ...part } } }));

  const addSizes = (list: string[]) => setState((x) => {
    const fresh = list.map((t) => t.trim()).filter((t) => t && !x.sizes.some((s) => s.text.toLowerCase() === t.toLowerCase()));
    return { ...x, next: x.next + fresh.length, sizes: [...x.sizes, ...fresh.map((text, i) => ({ key: x.next + i, text }))].sort((a, b) => rank(a.text) - rank(b.text)) };
  });
  const addColor = () => {
    const text = color.text.trim();
    if (!text || colors.some((c) => c.text.toLowerCase() === text.toLowerCase())) return;
    setState((x) => ({ ...x, next: x.next + 1, colors: [...x.colors, { key: x.next, text, hex: color.hex }] }));
    setColor({ text: "", hex: color.hex });
  };
  const onEnter = (run: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); run(); } };

  const payload = colors.flatMap((c) => sizes.flatMap((s) => {
    const v = cell(c.key, s.key);
    // Anything that is not a whole number goes to the server as null and comes back as a message.
    return v.off ? [] : [{ id: v.id, size: s.text, color: c.text, colorHex: c.hex, sku: v.sku, stock: /^\d+$/.test(v.stock.trim()) ? Number(v.stock) : null, was: v.was }];
  }));

  return (
    <FormSection title="Sizes, colours and stock" note="Every size is offered in every colour unless you turn it off. Leave a SKU empty to have one made.">
      <input type="hidden" name="variants" value={JSON.stringify(payload)} />
      <Problem name="variants" />
      <div>
        <h3 className="text-sm font-semibold">Sizes</h3>
        {sizes.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {sizes.map((s) => (
              <li key={s.key} className="flex items-center rounded-sm border border-line">
                <input aria-label={`Size name ${s.text}`} value={s.text} maxLength={20} onChange={(e) => setState((x) => ({ ...x, sizes: x.sizes.map((y) => (y.key === s.key ? { ...y, text: e.target.value } : y)) }))} className="h-9 w-14 rounded-sm bg-transparent px-2 text-center text-sm" />
                <button type="button" className={iconButton} aria-label={`Remove size ${s.text}`} onClick={() => setState((x) => ({ ...x, sizes: x.sizes.filter((y) => y.key !== s.key) }))}><Trash2 size={14} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm font-medium">New size<input value={size} maxLength={20} onChange={(e) => setSize(e.target.value)} onKeyDown={onEnter(() => { addSizes([size]); setSize(""); })} className={cx(compactField, "w-24")} /></label>
          <Button variant="outline" size="sm" className="h-10" onClick={() => { addSizes([size]); setSize(""); }}>Add size</Button>
          <Button variant="quiet" size="sm" className="h-10" onClick={() => addSizes(LETTERS)}>Add XS to XXL</Button>
          <Button variant="quiet" size="sm" className="h-10" onClick={() => addSizes(EU)}>Add EU 36 to 46</Button>
        </div>
      </div>
      <div>
        <h3 className="text-sm font-semibold">Colours</h3>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm font-medium">New colour<input value={color.text} maxLength={40} onChange={(e) => setColor({ ...color, text: e.target.value })} onKeyDown={onEnter(addColor)} className={cx(compactField, "w-40")} /></label>
          <label className="grid gap-1 text-sm font-medium">Shade<input type="color" value={color.hex} onChange={(e) => setColor({ ...color, hex: e.target.value })} className="h-10 w-14 rounded-sm border border-ink/45 bg-white p-1" /></label>
          <Button variant="outline" size="sm" className="h-10" onClick={addColor}>Add colour</Button>
        </div>
      </div>
      {colors.map((c) => (
        <fieldset key={c.key} className="min-w-0 rounded-sm border border-line">
          <legend className="sr-only">{c.text}</legend>
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
            <input type="color" aria-label={`Shade of ${c.text}`} value={c.hex} onChange={(e) => setState((x) => ({ ...x, colors: x.colors.map((y) => (y.key === c.key ? { ...y, hex: e.target.value } : y)) }))} className="h-9 w-10 rounded-sm border border-line bg-white p-0.5" />
            <input aria-label={`Colour name ${c.text}`} value={c.text} maxLength={40} onChange={(e) => setState((x) => ({ ...x, colors: x.colors.map((y) => (y.key === c.key ? { ...y, text: e.target.value } : y)) }))} className="h-9 min-w-0 grow rounded-sm px-2 text-sm font-semibold" />
            <button type="button" className={cx(iconButton, "text-bad")} aria-label={`Remove colour ${c.text}`} onClick={() => setState((x) => ({ ...x, colors: x.colors.filter((y) => y.key !== c.key) }))}><Trash2 size={16} aria-hidden /></button>
          </div>
          {sizes.length === 0 ? <p className="p-3 text-sm text-soft">Add a size to set stock.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-soft"><th scope="col" className="px-3 py-2 font-medium">Size</th><th scope="col" className="px-2 py-2 font-medium">Stock</th><th scope="col" className="px-2 py-2 font-medium">SKU</th><th scope="col" className="px-3 py-2 font-medium">Offer</th></tr></thead>
              <tbody>
                {sizes.map((s) => {
                  const v = cell(c.key, s.key), label = `${c.text}, ${s.text}`;
                  return (
                    <tr key={s.key} className="border-t border-line">
                      <th scope="row" className="px-3 py-1.5 text-left font-medium">{s.text}</th>
                      <td className="px-2 py-1.5"><input aria-label={`Stock, ${label}`} inputMode="numeric" value={v.stock} disabled={v.off} onChange={(e) => setCell(c.key, s.key, { stock: e.target.value })} className={cx(compactField, "h-9 w-16 text-right tabular-nums disabled:opacity-40")} /></td>
                      <td className="px-2 py-1.5"><input aria-label={`SKU, ${label}`} value={v.sku} disabled={v.off} maxLength={60} placeholder="Automatic" onChange={(e) => setCell(c.key, s.key, { sku: e.target.value })} className={cx(compactField, "h-9 w-full disabled:opacity-40")} /></td>
                      <td className="px-3 py-1.5"><input type="checkbox" aria-label={`Offer ${label}`} checked={!v.off} onChange={(e) => setCell(c.key, s.key, { off: !e.target.checked })} className="size-5 accent-lacquer" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </fieldset>
      ))}
    </FormSection>
  );
}

const TYPES: Record<GarmentType, string> = { tee: "T-shirt", shirt: "Shirt", knit: "Knit", jacket: "Jacket", coat: "Coat", dress: "Dress", skirt: "Skirt", trousers: "Trousers or jeans", shorts: "Shorts", shoes: "Shoes" };
const START: GarmentSpec = { type: "tee", easeCm: 8, length: 0.5, sleeve: "short", neckline: "crew", flare: 0, pattern: "solid", shoe: "sneaker" };
const easeWord = (n: number) => (n <= 3 ? "Skin tight" : n <= 7 ? "Close" : n <= 13 ? "Regular" : n <= 20 ? "Relaxed" : "Oversized");
const lengthWord = (n: number) => (n < 0.2 ? "Cropped" : n < 0.4 ? "Short" : n <= 0.6 ? "Regular" : n <= 0.8 ? "Long" : "Longest");
const flareWord = (n: number) => (n < 0.1 ? "Straight" : n < 0.4 ? "Slight flare" : n < 0.75 ? "Full" : "Full circle");

function TryOn({ initial }: { initial: GarmentSpec | null }) {
  const [on, setOn] = useState(!!initial);
  const [g, setG] = useState<GarmentSpec>({ ...START, ...initial });
  const set = (part: Partial<GarmentSpec>) => setG((x) => ({ ...x, ...part }));
  const slot = slotOf(g.type);
  const upper = slot === "top" || slot === "outer", hem = ["dress", "skirt", "trousers", "coat"].includes(g.type), shoes = slot === "shoes";
  const spec: GarmentSpec = shoes
    ? { type: g.type, easeCm: 0, length: 0.5, shoe: g.shoe }
    : { type: g.type, easeCm: g.easeCm, length: g.length, pattern: g.pattern, ...(upper && { sleeve: g.sleeve, neckline: g.neckline }), ...(hem && { flare: g.flare }) };
  const select = <K extends "sleeve" | "neckline" | "pattern" | "shoe">(key: K, label: string, options: [NonNullable<GarmentSpec[K]>, string][]) => (
    <Field label={label} id={`tryon-${key}`}>
      <Select id={`tryon-${key}`} value={g[key]} onChange={(e) => set({ [key]: e.target.value } as Partial<GarmentSpec>)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
    </Field>
  );
  const range = (key: "easeCm" | "length" | "flare", label: string, max: number, step: number, word: string) => (
    <Field label={label} id={`tryon-${key}`} hint={word}>
      <Input id={`tryon-${key}`} type="range" min={0} max={max} step={step} value={g[key] ?? 0} aria-valuetext={word} aria-describedby={`tryon-${key}-hint`} onChange={(e) => set({ [key]: Number(e.target.value) })} className="border-transparent px-0 accent-lacquer" />
    </Field>
  );
  return (
    <FormSection title="Try-on" note="Tells the fitting room how to cut this piece on the 3D figure. Colour comes from the variants above.">
      <input type="hidden" name="garment" value={JSON.stringify(on ? spec : null)} />
      <CheckField label="Customers can try this on" checked={on} onChange={(e) => setOn(e.target.checked)} hint={on ? undefined : "Off: the product page hides the fitting room button."} />
      {on && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="What is it?" id="tryon-type"><Select id="tryon-type" value={g.type} onChange={(e) => set({ type: e.target.value as GarmentType })}>{Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
          {shoes ? select("shoe", "Kind of shoe", [["sneaker", "Trainer"], ["boot", "Boot"], ["heel", "Heel"], ["loafer", "Loafer"], ["sandal", "Sandal"]]) : select("pattern", "Pattern", [["solid", "Plain"], ["stripe", "Stripes"], ["check", "Checks"], ["denim", "Denim"], ["knit", "Knitted"], ["floral", "Floral"]])}
          {!shoes && range("easeCm", "Room in the fit", 30, 1, `${easeWord(g.easeCm)}, ${g.easeCm} cm over the body`)}
          {!shoes && range("length", "Length", 1, 0.05, `${lengthWord(g.length)} for this kind of piece`)}
          {upper && select("sleeve", "Sleeves", [["none", "Sleeveless"], ["short", "Short"], ["long", "Long"]])}
          {upper && select("neckline", "Neckline", [["crew", "Round neck"], ["v", "V-neck"], ["collar", "Collar"], ["turtle", "Roll neck"], ["strap", "Straps"]])}
          {hem && range("flare", "Flare at the hem", 1, 0.05, flareWord(g.flare ?? 0))}
        </div>
      )}
    </FormSection>
  );
}
