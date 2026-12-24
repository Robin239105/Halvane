import { PageHead } from "@/components/site/page-head";
import { ButtonLink } from "@/components/ui";
import { cx } from "@/lib/format";
import { SIZE_CHART } from "@/lib/garment";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Size guide", description: "Women's and men's clothing sizes in centimetres and inches, shoe size conversions, and how to measure yourself.", alternates: { canonical: "/size-guide" } };
const inch = (cm: number) => (Math.round((cm / 2.54) * 2) / 2).toString();
const SHOES = [["36", "5.5", "", "3.5", "23"], ["37", "6.5", "", "4", "23.5"], ["38", "7.5", "", "5", "24"], ["39", "8.5", "", "6", "25"], ["40", "9", "7", "6.5", "25.5"], ["41", "10", "8", "7.5", "26"], ["42", "", "9", "8", "26.5"], ["43", "", "10", "9", "27.5"], ["44", "", "11", "10", "28"], ["45", "", "12", "11", "29"], ["46", "", "13", "12", "29.5"]];
const th = "border-b border-ink py-3 pr-4 text-left font-semibold", td = "border-b border-line py-3 pr-4 tabular-nums";
export default function SizeGuide() {
  return (
    <><PageHead title="Find your size"><p>These are body measurements, not garment measurements. If you fall between two sizes, take the larger one for a relaxed fit.</p></PageHead>
      <div className="shell grid grid-cols-[minmax(0,1fr)] gap-16 pb-24">
        {(["women", "men"] as const).map((g) => <section key={g} aria-labelledby={g}><h2 id={g} className="display mb-4 text-4xl capitalize">{g}</h2><div className="overflow-x-auto"><table className="w-full min-w-120"><thead><tr>{["Size", "Chest", "Waist", "Hip"].map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead><tbody>{Object.entries(SIZE_CHART[g]).map(([s, m]) => <tr key={s}><th scope="row" className={cx("border-b border-line py-2 text-left font-display text-2xl font-bold", `fit-${s}`)}>{s}</th>{[m.chestCm, m.waistCm, m.hipCm].map((v, i) => <td key={i} className={td}>{v} cm <span className="text-soft">/ {inch(v)} in</span></td>)}</tr>)}</tbody></table></div></section>)}
        <section aria-labelledby="shoes" className="scroll-mt-20"><h2 id="shoes" className="display mb-4 text-4xl">Shoes</h2><div className="overflow-x-auto"><table className="w-full min-w-120"><thead><tr>{["EU", "US women", "US men", "UK", "Foot length"].map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead><tbody>{SHOES.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={td}>{i === 4 ? `${c} cm` : c || <span className="text-soft">n/a</span>}</td>)}</tr>)}</tbody></table></div></section>
        <section className="grid gap-8 md:grid-cols-2" aria-labelledby="how"><div><h2 id="how" className="display text-4xl">How to measure</h2><p className="mt-4 text-soft">Use a soft tape over thin clothes. Keep it level and snug, not tight.</p><ButtonLink href="/fitting-room" className="mt-6">See your size in the fitting room</ButtonLink></div>
          <dl className="grid gap-4 [&_dd]:text-soft [&_dt]:font-semibold"><div><dt>Chest</dt><dd>Around the fullest part, under your arms.</dd></div><div><dt>Waist</dt><dd>Around the narrowest part, usually just above the navel.</dd></div><div><dt>Hip</dt><dd>Around the fullest part, feet together.</dd></div><div><dt>Foot</dt><dd>Heel to longest toe, standing, at the end of the day.</dd></div></dl></section>
      </div></>
  );
}
