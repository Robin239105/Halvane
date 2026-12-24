"use client";
import { addReview } from "../../actions";
import { bind, FormNote, Submit } from "@/components/site/forms";
import { Field, Input, Textarea } from "@/components/ui";
import { useActionState } from "react";

export function ReviewForm({ productId }: { productId: number }) {
  const [state, action] = useActionState(addReview, {});
  if (state.ok) return <FormNote state={state} />;
  return (
    <details className="group">
      <summary className="inline-flex h-11 list-none items-center rounded-sm border border-ink/70 px-5 font-semibold hover:bg-ink hover:text-white">Write a review</summary>
      <form action={action} className="mt-5 grid max-w-lg gap-4">
        <input type="hidden" name="productId" value={productId} />
        <fieldset><legend className="mb-1.5 text-sm font-semibold">Rating</legend>
          <div className="flex gap-2">{[1, 2, 3, 4, 5].map((n) => <label key={n} className="grid size-11 place-items-center rounded-sm border border-ink/45 bg-white font-semibold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-lacquer"><input type="radio" name="rating" value={n} required className="sr-only" aria-label={`${n} out of 5`} />{n}</label>)}</div>
          {state.errors?.rating && <p className="mt-1 text-sm text-bad">{state.errors.rating}</p>}
        </fieldset>
        <Field label="Your name" id="name" error={state.errors?.name}><Input required maxLength={60} autoComplete="name" {...bind(state, "name")} /></Field>
        <Field label="How does it fit and wear?" id="body" error={state.errors?.body}><Textarea required maxLength={2000} {...bind(state, "body")} /></Field>
        <FormNote state={state} /><Submit className="justify-self-start">Send review</Submit>
      </form>
    </details>
  );
}
