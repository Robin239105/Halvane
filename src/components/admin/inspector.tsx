"use client";
import { Maximize2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/** A panel beside the list, so staff never lose their place. Esc closes it and focus goes back to the row it came from. */
export function Inspector({ id, label, close, full, children }: { id: number; label: string; close: string; full?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null), router = useRouter();
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollTo(0, 0);
    return () => document.querySelector<HTMLElement>(`[data-opens="${id}"]`)?.focus({ preventScroll: true });
  }, [id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open], [popover]:popover-open")) router.push(close, { scroll: false }); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [router, close]);
  const button = "grid size-10 place-items-center text-soft hover:bg-mist hover:text-ink";
  return (
    <aside ref={ref} data-inspector tabIndex={-1} aria-label={label} className="fixed top-(--head) right-0 bottom-(--foot) z-20 w-full overflow-y-auto border-l border-line bg-white outline-none sm:w-[30rem] sm:shadow-lift print:hidden">
      <div className="sticky top-0 z-10 flex h-12 items-center border-b border-line bg-white pr-1 pl-5">
        <p className="grow truncate text-sm font-medium text-soft">{label}</p>
        {full && <Link href={full} aria-label="Open the full page" title="Open the full page" className={button}><Maximize2 size={16} aria-hidden /></Link>}
        <Link href={close} scroll={false} aria-label="Close panel" title="Close (Esc)" className={button}><X size={18} aria-hidden /></Link>
      </div>
      <div className="@container p-5">{children}</div>
    </aside>
  );
}
