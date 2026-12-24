import { deleteService, saveService } from "@/app/admin/_actions/services";
import { amountOf, routeIdOrNew } from "@/app/admin/_lib/form";
import { DEPARTMENT, keysOf } from "@/app/admin/_lib/labels";
import { formSurface, FormSection, PageHead } from "@/components/admin/bits";
import { ActionButton, ActionForm, CheckField, SaveBar, SelectField, TextArea, TextField } from "@/components/admin/form";
import { ImageField } from "@/components/admin/image-field";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditService({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = routeIdOrNew((await params).id);
  const s = id ? db.select().from(schema.services).where(eq(schema.services.id, id)).get() : null;
  if (id && !s) notFound();
  return (
    <>
      <PageHead title={s?.name ?? "Add service"} back={{ href: "/admin/services", label: "All services" }}>
        {s && <ActionButton action={deleteService} data={{ id: s.id }} variant="danger" confirm={{ title: `Delete ${s.name}?`, body: "This cannot be undone. A service with bookings is kept; turn it off instead.", yes: "Delete service", no: "Keep service" }}>Delete</ActionButton>}
      </PageHead>
      <ActionForm action={saveService}>
        <input type="hidden" name="id" value={s?.id ?? ""} />
        <div className={formSurface}>
          <FormSection title="Service">
            <TextField label="Name" name="name" defaultValue={s?.name} maxLength={80} required />
            <div className="grid gap-5 sm:grid-cols-3">
              <SelectField label="Department" name="department" defaultValue={s?.department ?? "tailoring"} options={keysOf(DEPARTMENT).map((d) => [d, DEPARTMENT[d]] as const)} />
              <TextField label="Length in minutes" name="durationMin" defaultValue={s?.durationMin ?? 30} inputMode="numeric" />
              <TextField label="Price" name="priceCents" defaultValue={amountOf(s?.priceCents)} inputMode="decimal" />
            </div>
            <CheckField label="People can book this" name="active" defaultChecked={s?.active ?? true} hint="Turn off to hide it. Bookings already made stay." />
          </FormSection>
          <FormSection title="Description">
            <TextField label="Summary" name="summary" defaultValue={s?.summary} maxLength={240} hint="One line for lists." />
            <TextArea label="Description" name="description" defaultValue={s?.description} rows={5} maxLength={4000} />
            <TextArea label="What is included" name="includes" defaultValue={s?.includes.join("\n")} rows={5} hint="One thing per line." />
            <ImageField name="image" label="Image" value={s?.image ?? ""} />
          </FormSection>
          <FormSection title="In the shop">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Web address" name="slug" defaultValue={s?.slug} maxLength={100} hint={s ? "Changing this breaks saved links." : "Leave empty to make one from the name."} />
              <TextField label="Order" name="sort" defaultValue={s?.sort ?? 0} inputMode="numeric" hint="Lower numbers come first." />
            </div>
          </FormSection>
        </div>
        <SaveBar label="Save service" cancelHref="/admin/services" />
      </ActionForm>
    </>
  );
}
