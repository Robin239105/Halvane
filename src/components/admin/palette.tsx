"use client";
import { searchDesk, type Hit } from "@/app/admin/_actions/search";
import { cx } from "@/lib/format";
import { CalendarDays, CornerDownLeft, Package, Plus, Search, ShoppingBag, UserRound, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { areasFor, CREATE } from "./areas";

type Row = { group: string; label: string; detail?: string; href: string; icon: LucideIcon };
const ICON: Record<Hit["kind"], LucideIcon> = { Order: ShoppingBag, Booking: CalendarDays, Customer: UserRound, Product: Package };
const PLURAL: Record<Hit["kind"], string> = { Order: "Orders", Booking: "Bookings", Customer: "Customers", Product: "Products" };

/** Cmd K. Finds any order, booking, customer or product, and goes to any screen. */
export function Palette({ dialog, admin }: { dialog: RefObject<HTMLDialogElement | null>; admin: boolean }) {
  const router = useRouter(), id = useId(), list = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(""), [at, setAt] = useState(0);
  const [found, setFound] = useState<{ q: string; hits: Hit[] }>({ q: "", hits: [] });
  const term = q.trim().toLowerCase();

  useEffect(() => {
    if (term.length < 2) return;
    let live = true;
    const t = setTimeout(() => searchDesk(term).then((hits) => { if (live) setFound({ q: term, hits }); }, () => { if (live) setFound({ q: term, hits: [] }); }), 160);
    return () => { live = false; clearTimeout(t); };
  }, [term]);

  const places: Row[] = [
    ...CREATE.filter((p) => admin || !p.admin).map((p) => ({ group: "Create", label: p.label, href: p.href, icon: Plus })),
    ...areasFor(admin).flatMap((a) => a.pages.map((p) => ({ group: "Go to", label: p.label, href: p.href, icon: a.icon }))),
  ].filter((r) => r.label.toLowerCase().includes(term));
  const hits = term.length < 2 ? [] : found.hits, waiting = term.length >= 2 && found.q !== term;
  const rows: Row[] = [...hits.map((h) => ({ group: PLURAL[h.kind], label: h.label, detail: h.detail, href: h.href, icon: ICON[h.kind] })), ...places];
  const cur = Math.min(at, Math.max(0, rows.length - 1));
  const go = (r?: Row) => { if (!r) return; dialog.current?.close(); router.push(r.href); };
  const move = (n: number) => { const next = (cur + n + rows.length) % rows.length; setAt(next); list.current?.querySelector(`#${CSS.escape(`${id}-${next}`)}`)?.scrollIntoView({ block: "nearest" }); };

  return (
    <dialog ref={dialog} aria-label="Search" onClose={() => { setQ(""); setAt(0); }} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="mx-auto mt-[12vh] mb-auto w-[min(40rem,calc(100vw-1.5rem))] border border-line bg-white p-0 text-ink shadow-lift">
      <label className="flex h-14 items-center gap-3 border-b border-line px-4">
        <Search size={19} aria-hidden className="shrink-0 text-soft" /><span className="sr-only">Search everything</span>
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} maxLength={100} placeholder="Order, customer, booking, product or screen" autoComplete="off" spellCheck={false}
          role="combobox" aria-expanded aria-controls={`${id}-list`} aria-activedescendant={rows.length ? `${id}-${cur}` : undefined}
          onKeyDown={(e) => { if (!rows.length || e.nativeEvent.isComposing) return; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); } if (e.key === "Enter") { e.preventDefault(); if (!waiting) go(rows[cur]); } }}
          className="h-full min-w-0 grow bg-transparent text-lg outline-none placeholder:text-soft" />
        <button type="button" onClick={() => dialog.current?.close()} className="border border-line px-2 py-0.5 text-xs text-soft hover:text-ink">Esc</button>
      </label>
      <div ref={list} id={`${id}-list`} role="listbox" aria-label="Results" className="max-h-[55vh] overflow-y-auto py-2">
        {rows.map((r, i) => (
          <div key={`${r.group}-${r.href}`}>
            {r.group !== rows[i - 1]?.group && <p role="presentation" className="px-4 pt-3 pb-1 text-xs font-medium text-soft">{r.group}</p>}
            <div id={`${id}-${i}`} role="option" aria-selected={i === cur} onMouseMove={() => { if (i !== cur) setAt(i); }} onClick={() => go(r)} className={cx("flex h-11 cursor-pointer items-center gap-3 px-4", i === cur && "bg-dusk")}>
              <r.icon size={17} aria-hidden className="shrink-0" /><span className="min-w-0 truncate font-medium">{r.label}</span>
              {r.detail && <span className="ml-auto max-w-[45%] shrink-0 truncate text-sm">{r.detail}</span>}
              {i === cur && !r.detail && <CornerDownLeft size={15} aria-hidden className="ml-auto" />}
            </div>
          </div>
        ))}
        {!rows.length && <p className="px-4 py-8 text-center text-soft">{waiting ? "Looking" : `Nothing matches "${q.trim()}".`}</p>}
      </div>
      <p role="status" className="sr-only">{term.length >= 2 && !waiting ? `${rows.length} ${rows.length === 1 ? "result" : "results"}` : ""}</p>
    </dialog>
  );
}
