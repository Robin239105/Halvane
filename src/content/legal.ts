import { money } from "@/lib/format";
import { addressLines, type Settings } from "@/lib/settings";

/** For the middle of a sentence. */
const writeTo = (s: Settings) => (s.email ? `write to ${s.email}` : "write to us on the contact page");

export type Policy = { title: string; description: string; body: string };
export const UPDATED = "December 25, 2026";

/** Plain-text bodies rendered by <Prose>. Figures come from shop settings so they cannot drift. */
export const policies = (s: Settings): Record<string, Policy> => ({
  privacy: {
    title: "Privacy policy", description: `What ${s.shopName} collects, why, how long we keep it and how to have it deleted.`,
    body: `This page explains what we know about you when you use this site, what we do with it and what you can ask us to do.

## What we collect
- Orders: your name, email, phone number, delivery address, what you bought and any note you add.
- Bookings: your name, email, phone number, the service and time, and any note you add.
- Accounts: your name, email and a scrambled version of your password that we cannot read.
- Messages, reviews and newsletter sign-ups: whatever you type into the form.

## Photos in the fitting room stay with you
When you try clothes on using a photo or your camera, the picture is processed on your own device. It is not uploaded and we never see it. Body measurements you enter are saved in your browser only.

## Why we use it
We use order and booking details to carry out our agreement with you. We use messages to answer them. We send the newsletter only if you sign up, and you can leave at any time. We keep sales records because tax law requires it.

## Who sees it
Couriers see the name, address and phone number they need to deliver. The company that hosts this site stores the data for us. We do not sell your details.

## How long we keep it
- Order records: as long as tax law requires, usually up to seven years.
- Bookings: two years after your visit.
- Messages: one year after we answer.
- Accounts and newsletter sign-ups: until you ask us to delete them.

## Your rights
Depending on where you live, you can ask for a copy of your data, correct it, delete it, limit how we use it or take it elsewhere. To do that, ${writeTo(s)}. If you are unhappy with our answer you can complain to your local data protection authority.

## Contact
${[[s.shopName, ...addressLines(s)].join(", "), s.email].filter(Boolean).join(". ")}${s.email ? "" : ". Reach us on the contact page."}`,
  },
  terms: {
    title: "Terms of sale", description: `The agreement between you and ${s.shopName} when you buy clothes or book a service.`,
    body: `These terms apply when you order from this site or book a service with us. They do not reduce any rights the law gives you.

## Orders
Your order is a request to buy. The contract starts when we begin packing it. If something is out of stock or was priced by mistake, we will tell you and you will not be charged.

## Prices and payment
Prices are in ${s.currency}. Delivery is ${money(s.shippingCents, s.currency)}, or free over ${money(s.freeShippingOverCents, s.currency)}. You pay when the order arrives, or at the counter if you collect. Orders sent abroad may be charged import duty by your country, which is yours to pay.

## Colours and fit
We photograph clothes as faithfully as we can, but screens differ. The fitting room on this site is a guide to size and shape. It is an illustration, not a promise of an exact fit.

## Bookings
Your time is held as soon as you book and confirmed by the shop. You can cancel online at any time before your visit. If you are more than 15 minutes late we may need to shorten the service or move it.

## Allergies and skin

## If something goes wrong
If a piece is faulty, bring it back or write to us and we will repair, replace or refund it. We are responsible for losses that were a foreseeable result of our mistake. We are not responsible for losses that were not.

## Law
These terms follow the law of ${s.country || "the country our shop is in"}, and any stronger consumer protection where you live also applies.`,
  },
  cookies: {
    title: "Cookie policy", description: "The cookies and browser storage this site uses, what each one does and how to change your choice.",
    body: `Cookies are small files a site leaves in your browser. We keep ours to a minimum.

## Essential, always on
- halvane_session keeps you signed in. It lasts 30 days.
- halvane_receipts lets this browser open the orders and bookings you made as a guest. It lasts 60 days.
- halvane_consent remembers your cookie choice. It lasts 180 days.

## Kept in your browser
Your bag, saved pieces, fitting room outfit and measurements are stored on your device under the name halvane-shop. We do not receive the measurements.

## Optional
Analytics and marketing cookies are off unless you switch them on. We do not run any at the moment. If that changes, they will respect the choice you made and this page will list them.

## Change your mind
Use "Cookie settings" at the bottom of any page. You can also clear cookies in your browser, which signs you out and empties your bag.`,
  },
  "delivery-and-returns": {
    title: "Delivery and returns", description: `Delivery costs, collection from the shop and how to send something back within ${s.returnDays} days.`,
    body: `## Delivery
Delivery costs ${money(s.shippingCents, s.currency)} and is free when you spend ${money(s.freeShippingOverCents, s.currency)} or more. You pay when it arrives. We will phone if the courier needs anything.

## Collect from the shop
Collecting is free. Your order page shows when it is ready, and we keep it for 7 days. Try it on again in a real fitting room before you pay.

## Returns
You have ${s.returnDays} days from the day you receive your order. Pieces should be unworn, unwashed and still have their tags. Returns are free.
- Bring it to the shop with your order number, or
- With your order number ready, ${writeTo(s)} and we will arrange collection.

## Refunds
We refund the price of the piece once we have checked it, within 14 days of getting it back.

## What we cannot take back
Pieces altered for you, and shoes with worn soles, unless they are faulty.

## Swap a size
Bring it in or tell us the size you need. If we have it, we swap it at no cost.`,
  },
  accessibility: {
    title: "Accessibility", description: "How we make this site and the shop easy to use for everyone, and how to tell us when we fall short.",
    body: `We want everyone to be able to shop here, on this site and in person.

## On the site
We build to the WCAG 2.2 AA guidelines. You can use every page with a keyboard, text can be enlarged, and motion is reduced when your device asks for it. The fitting room describes fit in words as well as pictures.

## Known limits
The rotating figure is visual. Each piece also has written fit notes and a size guide with the same information. Fitting clothes to your own photo needs a device with a recent browser.

## In the shop
If you need step-free access, a quieter time, a larger fitting room or help with dressing, tell us in the note when you book and we will have it ready.

## Tell us
If anything gets in your way, ${writeTo(s)}. We will answer and fix what we can.`,
  },
});
