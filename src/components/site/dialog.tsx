"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "@/lib/format";

/** Native modal dialog: focus trap, Escape and inert background come from the browser. */
export function Drawer({ open, onClose, title, side = "right", dark, children }: { open: boolean; onClose: () => void; title: string; side?: "left" | "right"; dark?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} data-side={side} aria-label={title}
      className={cx("drawer overflow-hidden", dark ? "on-dark bg-ink text-white" : "bg-paper text-ink")}>
      <div className="flex h-full flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between pr-2 pl-5">
          <p className="display text-2xl">{title}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full hover:bg-current/10"><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
