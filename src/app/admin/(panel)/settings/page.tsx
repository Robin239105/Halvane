import { saveShopSettings } from "@/app/admin/_actions/settings";
import { amountOf } from "@/app/admin/_lib/form";
import { formSurface, FormSection, PageHead } from "@/components/admin/bits";
import { ActionForm, SaveBar, SelectField, TextField } from "@/components/admin/form";
import { HoursField } from "@/components/admin/hours-field";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Shop settings" };
// Prices are stored in hundredths, so only currencies with two decimals are offered.
const CURRENCIES = ["USD", "EUR", "GBP", "AED", "AUD", "CAD", "CHF", "CNY", "DKK", "HKD", "INR", "MXN", "NOK", "NZD", "PKR", "PLN", "SAR", "SEK", "SGD", "TRY", "ZAR"];

export default async function SettingsPage() {
  await requireAdmin();
  const s = getSettings();
  const names = new Intl.DisplayNames("en", { type: "currency" });
  return (
    <>
      <PageHead title="Shop settings" />
      <ActionForm action={saveShopSettings}>
        <div className={formSurface}>
          <FormSection title="Shop" note="Shown in the footer, contact, visit and legal pages. Anything left empty is not shown.">
            <TextField label="Shop name" name="shopName" defaultValue={s.shopName} maxLength={60} required />
            <TextField label="Announcement" name="announcement" defaultValue={s.announcement} maxLength={160} hint="The strip at the top of every page. Leave empty to hide it." />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Email" name="email" type="email" defaultValue={s.email} />
              <TextField label="Phone" name="phone" type="tel" defaultValue={s.phone} maxLength={40} />
              <TextField label="Street address" name="addressLine" defaultValue={s.addressLine} maxLength={120} />
              <TextField label="City" name="city" defaultValue={s.city} maxLength={80} />
              <TextField label="Postcode" name="postcode" defaultValue={s.postcode} maxLength={20} />
              <TextField label="Country" name="country" defaultValue={s.country} maxLength={80} />
            </div>
          </FormSection>
          <FormSection title="Opening hours" note="These decide which times people can book."><HoursField hours={s.hours} /></FormSection>
          <FormSection title="Money and delivery">
            <SelectField label="Currency" name="currency" defaultValue={s.currency} options={[...new Set([s.currency, ...CURRENCIES])].sort().map((c) => [c, `${c}, ${names.of(c) ?? c}`] as const)} hint="Changes the symbol only. Prices are not converted." />
            <div className="grid gap-5 sm:grid-cols-3">
              <TextField label="Delivery charge" name="shippingCents" defaultValue={amountOf(s.shippingCents)} inputMode="decimal" />
              <TextField label="Free delivery from" name="freeShippingOverCents" defaultValue={amountOf(s.freeShippingOverCents)} inputMode="decimal" />
              <TextField label="Days to return" name="returnDays" defaultValue={s.returnDays} inputMode="numeric" />
            </div>
          </FormSection>
          <FormSection title="Social links" note="Leave empty to hide the icon.">
            <TextField label="Instagram" name="instagram" type="url" defaultValue={s.instagram} placeholder="https://instagram.com/yourshop" />
            <TextField label="TikTok" name="tiktok" type="url" defaultValue={s.tiktok} placeholder="https://tiktok.com/@yourshop" />
            <TextField label="Pinterest" name="pinterest" type="url" defaultValue={s.pinterest} placeholder="https://pinterest.com/yourshop" />
          </FormSection>
        </div>
        <SaveBar label="Save settings" />
      </ActionForm>
    </>
  );
}
