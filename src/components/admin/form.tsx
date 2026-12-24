"use client";
import type { Action, FormState } from "@/app/admin/_lib/state";
import { Button, ButtonLink, Field, Input, Select, Textarea } from "@/components/ui";
import { cx } from "@/lib/format";
import { useRouter } from "next/navigation";
import { createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { useToast } from "./toast";

/** Runs a server action, shows its message and follows its redirect. */
export function useAdminAction(action: Action, after?: (s: FormState) => void) {
  const toast = useToast();
  const router = useRouter();
  return useActionState(async (prev: FormState, fd: FormData) => {
    let next: FormState;
    try { next = await action(prev, fd); } catch (e) {
      // Redirects (signed out) are thrown as errors and must reach the router.
      if (typeof (e as { digest?: unknown }).digest === "string" && String((e as { digest: string }).digest).startsWith("NEXT_")) throw e;
      next = { ok: false, message: "Something went wrong and nothing was saved. Try again." };
    }
    if (!next) return prev;
    if (next.message) toast(next.message, next.ok);
    if (next.to) router.push(next.to);
    after?.(next);
    return next;
  }, {} as FormState);
}

const Ctx = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });
export const useFormStatusAdmin = () => useContext(Ctx);
export const useProblem = (name: string) => useContext(Ctx).state.errors?.[name];

/** Keeps what was typed when the server says no, and moves focus to the first problem. */
export function ActionForm({ action, after, resetOnDone, children, ...p }: Omit<ComponentProps<"form">, "action"> & { action: Action; after?: (s: FormState) => void; resetOnDone?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const [state, dispatch, pending] = useAdminAction(action, (s) => { busy.current = false; if (s.ok && resetOnDone) ref.current?.reset(); after?.(s); });
  useEffect(() => { if (state.errors) ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [state]);
  return (
    <Ctx value={{ state, pending }}>
      <form {...p} ref={ref} noValidate onSubmit={(e) => {
        e.preventDefault();
        if (busy.current) return;
        busy.current = true;
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => dispatch(fd));
      }}>{children}</form>
    </Ctx>
  );
}

type Extra = { label: string; name: string; hint?: ReactNode; wrap?: string };
const describe = (id: string, error?: string, hint?: ReactNode) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function TextField({ label, name, hint, wrap, ...p }: ComponentProps<"input"> & Extra) {
  const id = useId(), error = useProblem(name);
  return <Field label={label} id={id} hint={hint} error={error} className={wrap}><Input id={id} name={name} aria-invalid={!!error} aria-describedby={describe(id, error, hint)} {...p} /></Field>;
}
export function TextArea({ label, name, hint, wrap, ...p }: ComponentProps<"textarea"> & Extra) {
  const id = useId(), error = useProblem(name);
  return <Field label={label} id={id} hint={hint} error={error} className={wrap}><Textarea id={id} name={name} aria-invalid={!!error} aria-describedby={describe(id, error, hint)} {...p} /></Field>;
}
export function SelectField({ label, name, hint, wrap, options, ...p }: ComponentProps<"select"> & Extra & { options: readonly (readonly [string | number, string])[] }) {
  const id = useId(), error = useProblem(name);
  return (
    <Field label={label} id={id} hint={hint} error={error} className={wrap}>
      <Select id={id} name={name} aria-invalid={!!error} aria-describedby={describe(id, error, hint)} {...p}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </Select>
    </Field>
  );
}
export function CheckField({ label, hint, className, ...p }: ComponentProps<"input"> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div className={cx("flex items-start gap-3", className)}>
      <input id={id} type="checkbox" className="mt-0.5 size-5 shrink-0 accent-lacquer" aria-describedby={hint ? `${id}-hint` : undefined} {...p} />
      <div><label htmlFor={id} className="font-semibold">{label}</label>{hint && <p id={`${id}-hint`} className="text-sm text-soft">{hint}</p>}</div>
    </div>
  );
}

export function SubmitButton({ children, pendingLabel = "Saving", ...p }: ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useContext(Ctx);
  return <Button type="submit" {...p} disabled={pending || p.disabled} aria-busy={pending}>{pending ? pendingLabel : children}</Button>;
}

/** Stays at the bottom of the window on long forms. */
export function SaveBar({ label, cancelHref, children }: { label: string; cancelHref?: string; children?: ReactNode }) {
  const { state } = useContext(Ctx);
  return (
    <div className="sticky bottom-(--foot) z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-line bg-white px-4 py-3 sm:-mx-6 sm:px-6">
      <SubmitButton>{label}</SubmitButton>
      {cancelHref && <ButtonLink href={cancelHref} variant="quiet">Back without saving</ButtonLink>}
      {state.ok === false && <p className="text-sm font-medium text-bad">{state.message}</p>}
      {children && <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

type Confirm = { title: string; body: ReactNode; yes: string; no?: string };
/** A single-purpose button that runs an action, asking first when it cannot be undone. */
export function ActionButton({ action, data, confirm, children, variant = "outline", size = "sm", ...p }: Omit<ComponentProps<typeof Button>, "action"> & { action: Action; data: Record<string, string | number>; confirm?: Confirm }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const busy = useRef(false); // stops a double click before React re-renders the button
  const [, dispatch, pending] = useAdminAction(action, () => { busy.current = false; dialog.current?.close(); });
  const run = () => {
    if (busy.current) return;
    busy.current = true;
    const fd = new FormData();
    for (const [k, v] of Object.entries(data)) fd.set(k, String(v));
    startTransition(() => dispatch(fd));
  };
  return (
    <>
      <Button variant={variant} size={size} {...p} disabled={pending || p.disabled} aria-busy={pending} onClick={() => (confirm ? dialog.current?.showModal() : run())}>{children}</Button>
      {confirm && (
        <dialog ref={dialog} aria-labelledby={titleId} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md bg-white p-6 text-left font-normal whitespace-normal text-ink shadow-lift backdrop:bg-black/60">
          <h2 id={titleId} className="text-lg font-semibold">{confirm.title}</h2>
          <div className="mt-2 text-base text-soft">{confirm.body}</div>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="quiet" onClick={() => dialog.current?.close()}>{confirm.no ?? "Go back"}</Button>
            <Button variant="danger" disabled={pending} aria-busy={pending} onClick={run}>{confirm.yes}</Button>
          </div>
        </dialog>
      )}
    </>
  );
}
