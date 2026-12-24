import { deleteStaff, saveStaff } from "@/app/admin/_actions/services";
import { routeIdOrNew } from "@/app/admin/_lib/form";
import { formSurface, FormSection, PageHead } from "@/components/admin/bits";
import { DepartmentsField } from "@/components/admin/departments-field";
import { ActionButton, ActionForm, CheckField, SaveBar, TextArea, TextField } from "@/components/admin/form";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Edit team member" };

export default async function EditStaff({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = routeIdOrNew((await params).id);
  const s = id ? db.select().from(schema.staff).where(eq(schema.staff.id, id)).get() : null;
  if (id && !s) notFound();
  return (
    <>
      <PageHead title={s?.name ?? "Add team member"} back={{ href: "/admin/team", label: "Whole team" }}>
        {s && <ActionButton action={deleteStaff} data={{ id: s.id }} variant="danger" confirm={{ title: `Delete ${s.name}?`, body: "This cannot be undone. Someone with bookings, past or future, is kept; turn them off instead.", yes: "Delete team member", no: "Keep team member" }}>Delete</ActionButton>}
      </PageHead>
      <ActionForm action={saveStaff}>
        <input type="hidden" name="id" value={s?.id ?? ""} />
        <div className={formSurface}>
          <FormSection title="Person">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Name" name="name" defaultValue={s?.name} maxLength={80} required />
              <TextField label="Job title" name="title" defaultValue={s?.title} maxLength={80} />
            </div>
            <TextArea label="About them" name="bio" defaultValue={s?.bio} maxLength={1000} hint="Shown to customers choosing who to book." />
          </FormSection>
          <FormSection title="Bookings" note="They can be booked for every service in these departments.">
            <DepartmentsField value={s?.departments ?? []} />
            <CheckField label="Taking bookings" name="active" defaultChecked={s?.active ?? true} hint="Turn off for leave. Bookings already made stay in the calendar." />
          </FormSection>
        </div>
        <SaveBar label="Save team member" cancelHref="/admin/team" />
      </ActionForm>
    </>
  );
}
