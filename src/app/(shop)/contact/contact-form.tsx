"use client";
import { bind, FormNote, Submit } from "@/components/site/forms";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { useActionState } from "react";
import { sendMessage } from "../actions";
export function ContactForm() {
  const [state, action] = useActionState(sendMessage, {});
  const e = state.errors ?? {};
  if (state.ok) return <div><p role="status" className="display text-3xl">{state.message}</p></div>;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name" id="name" error={e.name}><Input required autoComplete="name" {...bind(state, "name")} /></Field>
      <Field label="Email" id="email" error={e.email}><Input required type="email" autoComplete="email" {...bind(state, "email")} /></Field>
      <Field label="What is it about?" id="topic" className="sm:col-span-2"><Select {...bind(state, "topic")}>{["An order", "Sizes and fit", "A return", "Alterations", "Personal styling", "Something else"].map((t) => <option key={t}>{t}</option>)}</Select></Field>
      <Field label="Message" id="body" error={e.body} className="sm:col-span-2"><Textarea required rows={7} maxLength={3000} {...bind(state, "body")} /></Field>
      <div className="grid justify-items-start gap-3 sm:col-span-2"><FormNote state={state} /><Submit size="lg" pending="Sending">Send message</Submit></div>
    </form>
  );
}
