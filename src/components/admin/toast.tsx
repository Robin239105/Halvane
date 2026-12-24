"use client";
import { cx } from "@/lib/format";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type Toast = { id: number; text: string; ok: boolean };
const Ctx = createContext<(text: string, ok?: boolean) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** One message at a time, bottom right, announced to screen readers. Problems stay until closed. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((text: string, ok = true) => setToast({ id: Date.now(), text, ok }), []);
  // A problem belongs to the page it happened on; good news may follow a redirect.
  const path = usePathname();
  useEffect(() => setToast((t) => (t?.ok ? t : null)), [path]);
  useEffect(() => {
    if (!toast?.ok) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <Ctx value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 lg:bottom-14 z-50 flex justify-end print:hidden">
        {toast && (
          <div key={toast.id} className={cx("on-dark pointer-events-auto flex max-w-md items-start gap-3 rounded-sm px-4 py-3 text-sm font-medium text-white shadow-lift", toast.ok ? "bg-ink" : "bg-bad")}>
            {toast.ok ? <CircleCheck size={18} className="mt-px shrink-0 text-dusk" aria-hidden /> : <CircleAlert size={18} className="mt-px shrink-0" aria-hidden />}
            <span>{toast.text}</span>
            <button type="button" aria-label="Close message" className="-m-1 p-1" onClick={() => setToast(null)}><X size={16} aria-hidden /></button>
          </div>
        )}
      </div>
    </Ctx>
  );
}
