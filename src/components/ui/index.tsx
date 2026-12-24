import { cx } from "@/lib/format";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const base = "inline-flex items-center justify-center gap-2 rounded-sm font-medium whitespace-nowrap transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed";
const variants = {
  primary: "bg-ink text-white hover:bg-lacquer",
  outline: "border border-ink text-ink hover:bg-ink hover:text-white",
  white: "bg-white text-ink hover:bg-lacquer hover:text-white",
  light: "border border-white/60 text-white hover:bg-white hover:text-ink",
  quiet: "text-ink hover:bg-mist",
  danger: "text-bad border border-bad/50 hover:bg-bad hover:text-white",
};
const sizes = { sm: "h-9 px-3.5 text-sm", md: "h-11 px-5 text-[0.95rem]", lg: "h-14 px-7 text-base" };
type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes };

export const buttonClass = ({ variant = "primary", size = "md" }: Look = {}, extra?: string) => cx(base, variants[variant], sizes[size], extra);

export function Button({ variant, size, className, type = "button", ...p }: ComponentProps<"button"> & Look) {
  return <button type={type} className={buttonClass({ variant, size }, className)} {...p} />;
}
export function ButtonLink({ variant, size, className, ...p }: ComponentProps<typeof Link> & Look) {
  return <Link className={buttonClass({ variant, size }, className as string)} {...p} />;
}

export const fieldClass = "w-full rounded-sm border border-ink/45 bg-white px-3 h-11 text-base text-ink placeholder:text-soft/80 aria-invalid:border-bad";

/** Label + control + hint/error. Pass the control as children with the same id. */
export function Field({ label, id, hint, error, children, className }: { label: string; id: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx("grid gap-1.5 content-start", className)}>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-sm text-soft">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}
export function Input({ className, ...p }: ComponentProps<"input">) { return <input className={cx(fieldClass, className)} {...p} />; }
export function Select({ className, ...p }: ComponentProps<"select">) { return <select className={cx(fieldClass, "pr-8", className)} {...p} />; }
export function Textarea({ className, ...p }: ComponentProps<"textarea">) { return <textarea className={cx(fieldClass, "h-auto min-h-28 py-2.5", className)} {...p} />; }

const tones = { neutral: "bg-mist text-ink", good: "bg-good/12 text-good", warn: "bg-warn/12 text-warn", bad: "bg-bad/10 text-bad", dusk: "bg-dusk text-ink" };
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cx("inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}
