import { deleteCoupon, saveCoupon } from "@/app/admin/_actions/content";
import { amountOf, routeIdOrNew } from "@/app/admin/_lib/form";
import { formSurface, FormSection, PageHead } from "@/components/admin/bits";
import { ActionButton, ActionForm, CheckField, SaveBar, SelectField, TextField } from "@/components/admin/form";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Edit coupon" };
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default async function EditCoupon({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = routeIdOrNew((await params).id);
  const c = id ? db.select().from(schema.coupons).where(eq(schema.coupons.id, id)).get() : null;
  if (id && !c) notFound();
  return (
    <>
      <PageHead title={c?.code ?? "Add coupon"} back={{ href: "/admin/coupons", label: "All coupons" }}>
        {c && <ActionButton action={deleteCoupon} data={{ id: c.id }} variant="danger" confirm={{ title: `Delete ${c.code}?`, body: "The code stops working at once. Orders that used it keep their discount.", yes: "Delete coupon", no: "Keep coupon" }}>Delete</ActionButton>}
      </PageHead>
      <ActionForm action={saveCoupon}>
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <div className={formSurface}>
          <FormSection title="Discount">
            <TextField label="Code" name="code" defaultValue={c?.code} maxLength={30} className="uppercase" autoComplete="off" hint="What customers type at checkout." required />
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField label="Kind" name="type" defaultValue={c?.type ?? "percent"} options={[["percent", "Percent off"], ["fixed", "Amount off"]]} />
              <TextField label="How much" name="value" defaultValue={c ? (c.type === "percent" ? c.value : amountOf(c.value)) : ""} inputMode="decimal" hint="15 means 15% or 15.00 off." />
            </div>
          </FormSection>
          <FormSection title="Limits">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Minimum spend" name="minSubtotalCents" defaultValue={c?.minSubtotalCents ? amountOf(c.minSubtotalCents) : ""} inputMode="decimal" hint="Leave empty for no minimum." />
              <TextField label="Last day" name="expiresOn" type="date" defaultValue={c?.expiresAt ? isoDay(c.expiresAt) : ""} hint="Leave empty to keep it running." />
            </div>
            <CheckField label="Coupon works" name="active" defaultChecked={c?.active ?? true} />
          </FormSection>
        </div>
        <SaveBar label="Save coupon" cancelHref="/admin/coupons" />
      </ActionForm>
    </>
  );
}
