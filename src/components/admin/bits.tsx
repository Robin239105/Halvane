import { Badge, buttonClass, fieldClass } from "@/components/ui";
import { cx } from "@/lib/format";
import { ArrowLeft, ImageIcon, Search as SearchIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function PageHead({ title, note, children, back }: { title: string; note?: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-soft hover:text-ink"><ArrowLeft size={15} aria-hidden />{back.label}</Link>}
        <h1 className="display text-2xl break-words">{title}</h1>
        {note && <div className="mt-1.5 max-w-2xl text-sm text-soft">{note}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Panel({ title, action, children, className, flush }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cx("min-w-0 rounded-sm border border-line bg-white", className)}>
      {title && <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2.5 sm:px-5"><h2 className="text-sm font-semibold">{title}</h2>{action}</div>}
      <div className={flush ? "" : "p-4 sm:p-5"}>{children}</div>
    </section>
  );
}
/** Heading, explanation on the left; fields on the right. */
export function FormSection({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-b border-line p-4 last:border-b-0 sm:p-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <div><h2 className="font-semibold">{title}</h2>{note && <div className="mt-1 text-sm text-soft">{note}</div>}</div>
      <div className="grid min-w-0 content-start gap-5">{children}</div>
    </section>
  );
}
export const formSurface = "rounded-sm border border-line bg-white";

const hidden = { sm: "max-sm:hidden", md: "max-md:hidden", lg: "max-lg:hidden" };
type Col = string | { label: string; end?: boolean; hide?: keyof typeof hidden; quiet?: boolean };
/** Scrolls sideways on its own when it must; low-priority columns drop out first. */
export function Table({ caption, cols, children, className }: { caption: string; cols: Col[]; children: ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className={cx("w-full border-collapse text-sm", className)}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line bg-mist/50 text-left text-xs text-soft">
            {cols.map((c) => {
              const col = typeof c === "string" ? { label: c } : c;
              return <th key={col.label} scope="col" className={cx("px-3 py-2 font-medium whitespace-nowrap first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5", col.end && "text-right", col.hide && hidden[col.hide])}>{col.quiet ? <span className="sr-only">{col.label}</span> : col.label}</th>;
            })}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-line [&>tr:last-child]:border-b-0 [&>tr:hover]:bg-mist/60">{children}</tbody>
      </table>
    </div>
  );
}
export function Td({ end, hide, className, ...p }: ComponentProps<"td"> & { end?: boolean; hide?: keyof typeof hidden }) {
  return <td className={cx("px-3 py-2 align-middle first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5", end && "text-right tabular-nums", hide && hidden[hide], className)} {...p} />;
}
export const RowLink = ({ className, ...p }: ComponentProps<typeof Link>) => <Link className={cx("font-semibold underline-offset-4 hover:text-lacquer hover:underline", className as string)} {...p} />;

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="px-5 py-10 text-center"><p className="font-semibold">{title}</p>{children && <div className="mx-auto mt-1 max-w-md text-soft">{children}</div>}</div>;
}
export function Status<K extends string>({ of, value }: { of: Record<K, { label: string; tone: "neutral" | "good" | "warn" | "bad" }>; value: K }) {
  return <span className="whitespace-nowrap"><Badge tone={of[value].tone}>{of[value].label}</Badge></span>;
}
export function Thumb({ src, alt = "", className }: { src?: string | null; alt?: string; className?: string }) {
  const box = cx("shrink-0 rounded-sm bg-mist object-cover", className ?? "h-12 w-10");
  if (!src) return <span className={cx(box, "grid place-items-center text-soft")}><ImageIcon size={16} aria-hidden /></span>;
  return <Image src={src} alt={alt} width={160} height={200} unoptimized={!src.startsWith("/")} className={box} />;
}

export { Filters } from "./filters";
export const compactField = cx(fieldClass.replace("h-11", "h-10").replace("w-full", "").replace("text-base", "text-sm max-sm:text-base"), "min-w-0");
export function Search({ value, label }: { value: string; label: string }) {
  return <label className="relative min-w-0 grow sm:max-w-xs"><span className="sr-only">{label}</span><SearchIcon size={16} aria-hidden className="absolute top-3 left-3 text-soft" /><input type="search" name="q" defaultValue={value} maxLength={100} placeholder={label} className={cx(compactField, "w-full pl-9")} /></label>;
}
export function FilterSelect({ name, label, value, options }: { name: string; label: string; value?: string | number; options: readonly (readonly [string | number, string])[] }) {
  return <label className="flex h-10 items-center border border-ink/45 bg-white pl-3 text-sm text-soft">{label}<select name={name} defaultValue={value ?? ""} className="h-full bg-white pr-2 pl-2 font-medium text-ink">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
}
export function Tabs({ label, items }: { label: string; items: { href: string; label: string; count?: number; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line px-2 sm:px-3">
      {items.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.current ? "page" : undefined} className={cx("border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap", t.current ? "border-lacquer text-ink" : "border-transparent text-soft hover:text-ink")}>
          {t.label}{t.count !== undefined && <span className="ml-1.5 tabular-nums">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
/** Picks how the same things are shown. */
export function Views({ items }: { items: { href: string; label: string; current: boolean }[] }) {
  return <nav aria-label="View" className="flex border border-ink bg-white">{items.map((v) => <Link key={v.label} href={v.href} aria-current={v.current ? "page" : undefined} className={cx("flex h-9 items-center px-4 text-sm font-medium", v.current ? "bg-ink text-white" : "hover:bg-mist")}>{v.label}</Link>)}</nav>;
}
export function Pager({ page, total, per, href }: { page: number; total: number; per: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages === 1 && page === 1) return null;
  const link = buttonClass({ variant: "outline", size: "sm" });
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 border-t border-line px-4 py-3 text-sm sm:px-5">
      <span className="tabular-nums text-soft">Page {page} of {pages}, {total} in all</span>
      <span className="flex gap-2">
        {page > 1 && <Link className={link} href={href(page - 1)}>Previous</Link>}
        {page < pages && <Link className={link} href={href(page + 1)}>Next</Link>}
      </span>
    </nav>
  );
}
/** Builds a link keeping the filters that are set. */
export const withQuery = (path: string, q: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();
  return s ? `${path}?${s}` : path;
};
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return <dl className="grid gap-3 text-sm">{items.map(([k, v]) => <div key={k} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3"><dt className="text-soft">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>;
}

/** The steps something moves through, with where it is now. */
export function Steps({ steps, at }: { steps: string[]; at: number }) {
  return (
    <ol className="flex gap-1 text-xs">
      {steps.map((s, i) => <li key={s} aria-current={i === at ? "step" : undefined} className={cx("flex-1 border-t-3 pt-1.5", i <= at ? "border-ink" : "border-line text-soft", i === at && "font-semibold")}>{s}</li>)}
    </ol>
  );
}
