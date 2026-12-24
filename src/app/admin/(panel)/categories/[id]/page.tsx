import { deleteCategory, saveCategory } from "@/app/admin/_actions/categories";
import { routeIdOrNew } from "@/app/admin/_lib/form";
import { formSurface, FormSection, PageHead } from "@/components/admin/bits";
import { ActionButton, ActionForm, SaveBar, TextArea, TextField } from "@/components/admin/form";
import { ImageField } from "@/components/admin/image-field";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { eq, max } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Edit category" };

export default async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = routeIdOrNew((await params).id);
  const c = id ? db.select().from(schema.categories).where(eq(schema.categories.id, id)).get() : null;
  if (id && !c) notFound();
  const nextSort = (db.select({ n: max(schema.categories.sort) }).from(schema.categories).get()?.n ?? 0) + 1;
  return (
    <>
      <PageHead title={c?.name ?? "Add category"} back={{ href: "/admin/categories", label: "All categories" }}>
        {c && <ActionButton action={deleteCategory} data={{ id: c.id }} variant="danger" confirm={{ title: `Delete ${c.name}?`, body: "This cannot be undone. Categories that still hold products are kept.", yes: "Delete category", no: "Keep category" }}>Delete</ActionButton>}
      </PageHead>
      <ActionForm action={saveCategory}>
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <div className={formSurface}>
          <FormSection title="Category">
            <TextField label="Name" name="name" defaultValue={c?.name} maxLength={60} required />
            <TextArea label="Description" name="description" defaultValue={c?.description} maxLength={400} />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Web address" name="slug" defaultValue={c?.slug} maxLength={80} hint={c ? "Changing this breaks saved links." : "Leave empty to make one from the name."} />
              <TextField label="Order" name="sort" defaultValue={c?.sort ?? nextSort} inputMode="numeric" hint="Lower numbers come first." />
            </div>
            <ImageField name="image" label="Image" value={c?.image ?? ""} />
          </FormSection>
        </div>
        <SaveBar label="Save category" cancelHref="/admin/categories" />
      </ActionForm>
    </>
  );
}
