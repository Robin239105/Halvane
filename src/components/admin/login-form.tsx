"use client";
import { login } from "@/app/admin/_actions/session";
import { Button, Field, Input } from "@/components/ui";
import { useActionState, useState } from "react";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="grid gap-4">
      {state.message && <p role="alert" className="rounded-sm bg-bad/10 px-3 py-2 text-sm font-medium text-bad">{state.message}</p>}
      <Field label="Email" id="email"><Input id="email" name="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
      <Field label="Password" id="password"><Input id="password" name="password" type="password" autoComplete="current-password" required /></Field>
      <Button type="submit" disabled={pending} aria-busy={pending}>{pending ? "Logging in" : "Log in"}</Button>
    </form>
  );
}
