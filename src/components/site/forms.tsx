"use client";
import { subscribe, type FormState } from "@/app/(shop)/actions";
import { Button } from "@/components/ui";
import { useActionState, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";

export function Submit({ children, pending: label = "One moment", ...p }: ComponentProps<typeof Button> & { pending?: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending || p.disabled} aria-busy={pending} {...p}>{pending ? label : children}</Button>;
}
export function FormNote({ state }: { state: FormState }) {
  return <p role="status" className={state.message ? (state.ok ? "font-medium text-good" : "font-medium text-bad") : "sr-only"}>{state.message}</p>;
}
/** aria + default value wiring for a field inside a useActionState form. */
export const bind = (state: FormState, name: string) => ({
  id: name, name, defaultValue: state.values?.[name],
  "aria-invalid": state.errors?.[name] ? true : undefined, "aria-describedby": state.errors?.[name] ? `${name}-error` : undefined,
});

export function Newsletter() {
  const [state, action] = useActionState(subscribe, {});
  if (state.ok) return <p role="status" className="text-lg font-semibold text-dusk">{state.message}</p>;
  return (
    <form action={action} className="grid gap-2">
      <label htmlFor="news-email" className="text-lg font-semibold">First look at new arrivals, about twice a month</label>
      <div className="flex max-w-md gap-2">
        <input id="news-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="h-12 min-w-0 flex-1 rounded-sm border border-white/50 bg-ink/30 px-3 text-white placeholder:text-white/70" />
        <Submit variant="white" className="h-12">Sign up</Submit>
      </div>
      {state.message && <p role="alert" className="text-sm font-medium text-dusk">{state.message}</p>}
    </form>
  );
}
