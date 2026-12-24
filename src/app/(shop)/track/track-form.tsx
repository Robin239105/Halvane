"use client";
import { bind, FormNote, Submit } from "@/components/site/forms";
import { Field, Input } from "@/components/ui";
import { useActionState } from "react";
import { trackOrder } from "../actions";
export function TrackForm() {
  const [state, action] = useActionState(trackOrder, {});
  return <form action={action} className="shell pb-24"><div className="grid max-w-md gap-4"><Field label="Number" id="number" error={state.errors?.number}><Input required autoCapitalize="characters" placeholder="HV-1A2B3C4D5E" {...bind(state, "number")} /></Field><Field label="Email you used" id="email" error={state.errors?.email}><Input required type="email" autoComplete="email" {...bind(state, "email")} /></Field><FormNote state={state} /><Submit className="justify-self-start">Find it</Submit></div></form>;
}
