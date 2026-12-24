"use client";
import { subtotalOf } from "@/components/site/bag";
import { bind, Submit } from "@/components/site/forms";
import { Button, ButtonLink, Field, Input, Textarea } from "@/components/ui";
import { money } from "@/lib/format";
import { shippingFor } from "@/lib/pricing";
import { useHydrated, useShop } from "@/lib/store";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { checkCoupon, placeOrder } from "../actions";

type Shop = { shippingCents: number; freeShippingOverCents: number; address: string; returnDays: number };
export function CheckoutForm({ user, shop }: { user: { name: string; email: string } | null; shop: Shop }) {
  const [state, action] = useActionState(placeOrder, user ? { values: user } : {});
  const bag = useShop((s) => s.bag);
  const ready = useHydrated();
  const [how, setHow] = useState<"delivery" | "collect">("delivery");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number; at: number } | null>(null);
  const [codeError, setCodeError] = useState<string>();
  const [checking, start] = useTransition();
  if (!ready) return <div className="min-h-[70vh]" />;
  if (!bag.length) return <div className="shell grid min-h-[60vh] content-center justify-items-start gap-5"><h1 className="display text-5xl">Your bag is empty</h1><ButtonLink href="/shop">Shop the collection</ButtonLink></div>;
  const subtotal = subtotalOf(bag);
  const discount = coupon && coupon.at === subtotal ? coupon.discount : 0; // changing the bag means re-applying the code
  const shipping = shippingFor(how, subtotal - discount, shop);
  const total = subtotal - discount + shipping;
  const apply = () => start(async () => {
    const r = await checkCoupon(code, subtotal);
    setCodeError(r.error); setCoupon(r.error ? null : { code: code.trim(), discount: r.discount, at: subtotal });
  });
  const f = (name: string) => bind(state, name);
  const err = state.errors ?? {};
  const radio = "flex min-h-14 items-start gap-3 rounded-sm border border-ink/40 bg-white p-4 has-checked:border-ink has-checked:outline-1 has-checked:outline-ink";
  return (
    <form action={action} className="shell grid gap-12 py-10 pb-24 md:py-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
      <div className="grid content-start gap-10">
        <h1 className="title">Check out</h1>
        {!user && <p>Have an account? <Link href="/account/sign-in?next=/checkout" className="underline underline-offset-4">Sign in</Link> to keep this order in it. Guests are welcome too.</p>}
        <fieldset className="grid gap-4 sm:grid-cols-2"><legend className="display mb-4 text-2xl">You</legend>
          <Field label="Name" id="name" error={err.name}><Input required autoComplete="name" {...f("name")} /></Field>
          <Field label="Phone" id="phone" error={err.phone}><Input required type="tel" autoComplete="tel" {...f("phone")} /></Field>
          <Field label="Email" id="email" error={err.email} className="sm:col-span-2"><Input required type="email" autoComplete="email" {...f("email")} /></Field>
        </fieldset>
        <fieldset><legend className="display mb-4 text-2xl">How would you like it?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={radio}><input type="radio" name="fulfilment" value="delivery" checked={how === "delivery"} onChange={() => setHow("delivery")} className="mt-1 size-4 accent-lacquer" /><span><b>Deliver it</b><span className="block text-sm text-soft">{subtotal - discount >= shop.freeShippingOverCents ? "Free" : money(shop.shippingCents)}. Pay when it arrives.</span></span></label>
            <label className={radio}><input type="radio" name="fulfilment" value="collect" checked={how === "collect"} onChange={() => setHow("collect")} className="mt-1 size-4 accent-lacquer" /><span><b>Collect from the shop</b><span className="block text-sm text-soft">Free. Try it on again, then pay at the counter.</span></span></label>
          </div>
          {how === "delivery" ? <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Address" id="line1" error={err.line1} className="sm:col-span-2"><Input required autoComplete="address-line1" {...f("line1")} /></Field>
            <Field label="Flat or building (optional)" id="line2" className="sm:col-span-2"><Input autoComplete="address-line2" {...f("line2")} /></Field>
            <Field label="City" id="city" error={err.city}><Input required autoComplete="address-level2" {...f("city")} /></Field>
            <Field label="State or region (optional)" id="region"><Input autoComplete="address-level1" {...f("region")} /></Field>
            <Field label="Postcode" id="postcode" error={err.postcode}><Input required autoComplete="postal-code" {...f("postcode")} /></Field>
            <Field label="Country" id="country" error={err.country}><Input required autoComplete="country-name" {...f("country")} /></Field>
          </div> : <p className="mt-4 text-soft">{shop.address}. We will hold it for 7 days.</p>}
        </fieldset>
        <Field label="Note for the shop (optional)" id="note"><Textarea maxLength={500} {...f("note")} /></Field>
      </div>
      <aside className="grid gap-5 self-start rounded-sm bg-white p-6 lg:sticky lg:top-24" aria-label="Order summary">
        <h2 className="display text-2xl">In your bag</h2>
        <ul className="grid gap-3">{bag.map((l) => <li key={l.variantId} className="flex items-center gap-3"><div className="relative aspect-4/5 w-12 shrink-0 bg-mist">{l.image && <Image src={l.image} alt="" fill sizes="48px" className="object-cover" />}</div><p className="flex-1 leading-snug"><b className="font-semibold">{l.name}</b><span className="block text-sm text-soft">{l.color}, {l.size}, quantity {l.qty}</span></p><p className="tabular-nums">{money(l.priceCents * l.qty)}</p></li>)}</ul>
        <div><label htmlFor="code" className="text-sm font-semibold">Discount code</label><div className="mt-1.5 flex gap-2"><Input id="code" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} className="uppercase" /><Button variant="outline" onClick={apply} disabled={checking || !code.trim()}>Apply</Button></div><p role="status" className={codeError ? "mt-1 text-sm text-bad" : "mt-1 text-sm text-good"}>{codeError ?? (discount ? `${coupon!.code.toUpperCase()} applied.` : "")}</p></div>
        <dl className="grid grid-cols-2 gap-y-2 border-t border-line pt-4 tabular-nums [&>dd]:text-right"><dt>Subtotal</dt><dd>{money(subtotal)}</dd>{discount > 0 && <><dt>Discount</dt><dd>-{money(discount)}</dd></>}<dt>{how === "collect" ? "Collection" : "Delivery"}</dt><dd>{shipping ? money(shipping) : "Free"}</dd><dt className="text-lg font-bold">Total</dt><dd className="text-lg font-bold">{money(total)}</dd></dl>
        <input type="hidden" name="items" value={JSON.stringify(bag.map(({ variantId, qty }) => ({ variantId, qty })))} /><input type="hidden" name="expected" value={total} /><input type="hidden" name="coupon" value={discount ? coupon!.code : ""} />
        {state.message && <p role="alert" className="font-semibold text-bad">{state.message}</p>}
        <Submit size="lg" pending="Placing your order">Place order</Submit>
        <p className="text-sm text-soft">You pay {how === "collect" ? "at the counter" : "on delivery"}. Return within {shop.returnDays} days. By ordering you accept our <Link href="/legal/terms" className="underline">terms of sale</Link> and <Link href="/legal/privacy" className="underline">privacy policy</Link>.</p>
      </aside>
    </form>
  );
}
