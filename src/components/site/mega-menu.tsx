"use client";
import { cx } from "@/lib/format";
import type { MenuEntry } from "@/lib/menu";
import { ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Desktop menu. Mouse: hover opens, click follows the link. Touch: the first tap opens.
 * Keyboard: each item has its own toggle button, Escape closes and returns to it.
 */
export function MegaMenu({ menu }: { menu: MenuEntry[] }) {
  const path = usePathname();
  const [open, setOpen] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), nav = useRef<HTMLElement>(null);
  const later = (fn: () => void, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };
  const close = () => { clearTimeout(timer.current); setOpen(null); };
  useEffect(() => { clearTimeout(timer.current); setOpen(null); }, [path]);
  useEffect(() => {
    if (open === null) return;
    const outside = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) setOpen(null); };
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <nav ref={nav} aria-label="Main" className="-ml-2.5 hidden lg:block"
      onPointerLeave={(e) => { if (e.pointerType === "mouse") later(() => setOpen(null), 180); }}
      onPointerEnter={() => clearTimeout(timer.current)}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}
      onKeyDown={(e) => { if (e.key === "Escape" && open !== null) { const i = open; close(); nav.current?.querySelectorAll<HTMLElement>("[data-toggle]")[i]?.focus(); } }}>
      <ul className="flex">
        {menu.map((m, i) => (
          <li key={m.label} className="group/item flex h-16 items-center">
            <Link href={m.href} aria-current={!m.href.includes("?") && path.startsWith(m.href) ? "page" : undefined}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") later(() => setOpen(i), open === null ? 90 : 0); }}
              onClick={(e) => { const touch = (e.nativeEvent as PointerEvent).pointerType === "touch"; if (touch && open !== i) { e.preventDefault(); setOpen(i); } else close(); }}
              className={cx("flex h-full items-center px-2.5 font-medium decoration-2 underline-offset-8 aria-[current]:underline xl:px-3", open === i && "text-lacquer underline")}>{m.label}</Link>
            <button type="button" data-toggle aria-expanded={open === i} aria-controls={`menu-${i}`} aria-label={`${m.label} menu`} onClick={() => setOpen(open === i ? null : i)} className="sr-only focus-visible:not-sr-only focus-visible:-ml-2 focus-visible:grid focus-visible:size-7 focus-visible:place-items-center"><ChevronDown className={cx("size-4", open === i && "rotate-180")} /></button>
            <div id={`menu-${i}`} hidden={open !== i} className="absolute inset-x-0 top-full z-20 border-t border-line bg-paper text-ink shadow-lift">
              <div className="grid min-h-[22rem] grid-cols-[1fr_minmax(18rem,34%)] xl:min-h-[25rem]">
                <div className="grid auto-cols-fr grid-flow-col content-start gap-x-6 py-9 pr-8 pl-(--gutter)">
                  {m.groups.map((g) => <div key={g.title}><h2 className="mb-3 text-lg font-medium text-lacquer">{g.title}</h2>
                    <ul>{g.links.map((l) => <li key={l.href + l.label}><Link href={l.href} onClick={close} className="block py-1.5 leading-snug underline-offset-4 hover:text-lacquer hover:underline">{l.label}</Link></li>)}</ul></div>)}
                </div>
                <ul className="grid auto-cols-fr grid-flow-col">
                  {m.tiles.map((t) => <li key={t.href} className="relative overflow-hidden bg-mist"><Link href={t.href} onClick={close} className="group absolute inset-0 -outline-offset-4!">
                    <Image src={t.image} alt="" fill sizes="17vw" className="object-cover object-[50%_22%] transition-transform duration-700 group-hover:scale-104" />
                    <span className="absolute top-0 left-0 max-w-[88%] bg-paper px-3 py-2 text-[0.95rem] leading-tight font-medium group-hover:text-lacquer">{t.label}</span></Link></li>)}
                </ul>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The same menu for phones: tap a department to unfold it. */
export function MenuAccordion({ menu, onGo }: { menu: MenuEntry[]; onGo: () => void }) {
  return (
    <ul>
      {menu.map((m) => (
        <li key={m.label} className="border-b border-white/20">
          <details name="menu" className="group">
            <summary className="display flex list-none items-center justify-between py-3.5 text-[1.9rem]">{m.label}<ChevronDown aria-hidden className="size-6 transition-transform group-open:rotate-180" /></summary>
            <div className="grid grid-cols-2 gap-x-5 gap-y-6 pb-7">
              {m.groups.map((g) => <div key={g.title}><h2 className="mb-1 text-white/65">{g.title}</h2><ul>{g.links.map((l) => <li key={l.href + l.label}><Link href={l.href} onClick={onGo} className="block py-2 leading-snug hover:underline">{l.label}</Link></li>)}</ul></div>)}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
