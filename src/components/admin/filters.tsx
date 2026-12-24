"use client";
import Form from "next/form";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/** Filters answer as you type or pick. They stay plain GET forms, so the address bar and the back button keep working. */
export function Filters({ children, reset }: { children: ReactNode; reset?: string }) {
  const ref = useRef<HTMLFormElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const path = usePathname(), params = useSearchParams();
  // Clear, Back and links change the address without touching the boxes, so copy it into them.
  useEffect(() => {
    for (const el of ref.current?.elements ?? []) if ((el instanceof HTMLInputElement || el instanceof HTMLSelectElement) && el.name && el.type !== "hidden" && el !== document.activeElement) el.value = params.get(el.name) ?? "";
  }, [params]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Form ref={ref} action={path} replace scroll={false} className="flex flex-wrap items-center gap-2 border-b border-line p-3"
      onChange={(e) => { clearTimeout(timer.current); timer.current = setTimeout(() => ref.current?.requestSubmit(), (e.target as HTMLElement).tagName === "SELECT" ? 0 : 350); }}>
      {children}
      <button className="sr-only focus:not-sr-only focus:px-3">Show</button>
      {reset && <Link href={reset} replace scroll={false} onClick={() => clearTimeout(timer.current)} className="flex h-10 items-center px-3 text-sm font-medium underline underline-offset-4 hover:text-lacquer">Clear</Link>}
    </Form>
  );
}
