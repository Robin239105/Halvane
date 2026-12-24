"use client";
import { bind, FormNote, Submit } from "@/components/site/forms";
import { Field, Input } from "@/components/ui";
import Link from "next/link";
import { useActionState, useState } from "react";
import { login, register } from "../../actions";
export function SignIn({ next }: { next?: string }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  return (
    <div className="shell grid min-h-[70vh] max-w-lg! content-center gap-7 py-14">
      <h1 className="title">{mode === "in" ? "Welcome back" : "Make yourself at home"}</h1>
      <div className="flex gap-6 border-b border-line">{([["in", "Sign in"], ["up", "Create account"]] as const).map(([m, l]) => <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)} className="-mb-px min-h-11 border-b-3 border-transparent font-semibold text-soft aria-pressed:border-lacquer aria-pressed:text-ink">{l}</button>)}</div>
      <Form key={mode} mode={mode} next={next} />
    </div>
  );
}
function Form({ mode, next }: { mode: "in" | "up"; next?: string }) {
  const [state, action] = useActionState(mode === "in" ? login : register, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="grid gap-4"><input type="hidden" name="next" value={next ?? ""} />
      {mode === "up" && <Field label="Name" id="name" error={e.name}><Input required autoComplete="name" {...bind(state, "name")} /></Field>}
      <Field label="Email" id="email" error={e.email}><Input required type="email" autoComplete="email" {...bind(state, "email")} /></Field>
      <Field label="Password" id="password" error={e.password} hint={mode === "up" ? "At least 8 characters" : undefined}><Input required type="password" minLength={mode === "up" ? 8 : undefined} autoComplete={mode === "up" ? "new-password" : "current-password"} {...bind(state, "password")} /></Field>
      <FormNote state={state} /><Submit size="lg">{mode === "in" ? "Sign in" : "Create account"}</Submit>
      {mode === "in" && <p className="text-soft">Forgotten your password? <Link href="/contact" className="text-ink underline underline-offset-4">Ask the shop</Link> and we will sort it out.</p>}
    </form>
  );
}
