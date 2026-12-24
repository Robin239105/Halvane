"use client";
import { saveStock } from "@/app/admin/_actions/products";
import { Badge, Button } from "@/components/ui";
import { cx } from "@/lib/format";
import { useState, type ReactNode } from "react";
import { compactField, RowLink, Table, Td, Thumb } from "./bits";
import { ActionForm, SaveBar } from "./form";

type Row = { id: number; productId: number; product: string; image: string | null; size: string; color: string; hex: string; sku: string; stock: number };

/** Counts typed in stay put while staff search, filter or turn the page, and are saved together. */
export function InventoryForm({ rows, low, empty }: { rows: Row[]; low: number; empty: ReactNode }) {
  const [edits, setEdits] = useState<Record<number, { row: Row; text: string }>>({});
  const value = (r: Row) => edits[r.id]?.text ?? String(r.stock);
  const type = (r: Row, text: string) => setEdits((e) => ({ ...e, [r.id]: { row: e[r.id]?.row ?? r, text } }));
  const changed = Object.values(edits).filter((e) => e.text.trim() !== String(e.row.stock)).map((e) => e.row);
  const hidden = changed.filter((r) => !rows.some((x) => x.id === r.id)).length;
  const isBad = (r: Row) => !/^\d{1,5}$/.test(value(r).trim());
  const bump = (r: Row, by: number) => type(r, String(Math.max(0, (Number(value(r)) || 0) + by)));
  return (
    <ActionForm action={saveStock} after={(s) => { if (s.ok) setEdits({}); }}>
      <input type="hidden" name="changes" value={JSON.stringify(changed.map((r) => ({ id: r.id, was: r.stock, stock: isBad(r) ? null : Number(value(r)) })))} />
      {!rows.length ? empty : <Table caption="Stock by variant" cols={["Product", { label: "Colour", hide: "sm" }, { label: "Size", hide: "sm" }, { label: "SKU", hide: "lg" }, { label: "Level", hide: "md" }, { label: "In stock", end: true }]}>
        {rows.map((r) => (
          <tr key={r.id} className={cx(changed.some((c) => c.id === r.id) && "bg-dusk/50")}>
            <Td><div className="flex items-center gap-3"><Thumb src={r.image} /><div className="min-w-0"><RowLink href={`/admin/products/${r.productId}`}>{r.product}</RowLink><p className="text-soft sm:hidden">{r.color}, {r.size}</p></div></div></Td>
            <Td hide="sm"><span className="flex items-center gap-2"><span className="size-4 shrink-0 rounded-full border border-line" style={{ background: r.hex }} aria-hidden />{r.color}</span></Td>
            <Td hide="sm">{r.size}</Td>
            <Td hide="lg" className="text-soft">{r.sku}</Td>
            <Td hide="md">{r.stock === 0 ? <Badge tone="bad">Out of stock</Badge> : r.stock <= low ? <Badge tone="warn">Low</Badge> : <span className="text-soft">Fine</span>}</Td>
            <Td end>
              <div className="flex items-center justify-end gap-1">
                <button type="button" tabIndex={-1} aria-label={`One fewer ${r.product}, ${r.color}, ${r.size}`} className="size-9 rounded-sm text-lg hover:bg-mist" onClick={() => bump(r, -1)}>-</button>
                <input aria-label={`Stock of ${r.product}, ${r.color}, ${r.size}`} aria-invalid={isBad(r)} inputMode="numeric" value={value(r)} onFocus={(e) => e.target.select()} onChange={(e) => type(r, e.target.value)} className={cx(compactField, "h-9 w-16 text-right tabular-nums")} />
                <button type="button" tabIndex={-1} aria-label={`One more ${r.product}, ${r.color}, ${r.size}`} className="size-9 rounded-sm text-lg hover:bg-mist" onClick={() => bump(r, 1)}>+</button>
              </div>
            </Td>
          </tr>
        ))}
      </Table>}
      {changed.length > 0 && <div className="px-4 sm:px-6"><SaveBar label={`Save ${changed.length} ${changed.length === 1 ? "change" : "changes"}`}>{hidden > 0 && <span className="text-sm text-soft">{hidden} not shown right now</span>}<Button variant="quiet" onClick={() => setEdits({})}>Undo changes</Button></SaveBar></div>}
    </ActionForm>
  );
}
