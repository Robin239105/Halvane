"use server";
import { requireAdmin } from "@/lib/auth";
import { saveSettings, settingsSchema, type Settings } from "@/lib/settings";
import { z } from "zod";
import { parse, refreshShop, zflag, zmoney, zneed, ztext, zwhole } from "../_lib/form";
import { done, fail, type FormState } from "../_lib/state";

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const ztime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time").transform(mins);
const social = (host: string) => z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Paste the full link, starting with https://" }).max(200)
  .refine((u) => `.${new URL(u).hostname}`.endsWith(`.${host}`), `This should be a ${host} link`)], { error: `Paste the full ${host} link, starting with https://` });

export async function saveShopSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parse(z.object({
    shopName: zneed("the shop name", 60), announcement: ztext(160), email: z.union([z.literal(""), z.email()], { error: "Enter a full email address, or leave it empty" }), phone: ztext(40),
    addressLine: ztext(120), city: ztext(80), postcode: ztext(20), country: ztext(80),
    currency: z.string().refine((c) => Intl.supportedValuesOf("currency").includes(c), "Pick a currency"),
    shippingCents: zmoney, freeShippingOverCents: zmoney, returnDays: zwhole(0, 365),
    instagram: social("instagram.com"), tiktok: social("tiktok.com"), pinterest: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(200).refine((u) => /(^|\.)(pinterest\.[a-z.]+|pin\.it)$/.test(new URL(u).hostname))], { error: "Paste the full Pinterest link, starting with https://" }),
  }), fd);
  const errors = { ...p.error?.errors };
  const hours: Settings["hours"] = [];
  for (let d = 0; d < 7; d++) {
    const h = z.object({ open: ztime, close: ztime, closed: zflag }).safeParse({ open: fd.get(`open${d}`), close: fd.get(`close${d}`), closed: fd.get(`closed${d}`) ?? undefined });
    if (!h.success) errors[`hours${d}`] = "Enter both times";
    else if (!h.data.closed && h.data.close <= h.data.open) errors[`hours${d}`] = "Closing must be after opening";
    else hours.push(h.data);
  }
  if (p.error || Object.keys(errors).length) return fail("Not saved. Check the marked fields.", errors);
  const next = settingsSchema.safeParse({ ...p.data, hours });
  if (!next.success) return fail(`Not saved. ${next.error.issues[0].path.join(" ")}: ${next.error.issues[0].message}`);
  saveSettings(next.data);
  refreshShop();
  return done("Settings saved.");
}
