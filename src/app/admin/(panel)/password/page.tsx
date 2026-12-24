import { changePassword } from "@/app/admin/_actions/session";
import { formSurface, FormSection, PageHead } from "@/components/admin/bits";
import { ActionForm, SubmitButton, TextField } from "@/components/admin/form";
import { requireStaff } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Change password" };

export default async function PasswordPage() {
  const me = await requireStaff();
  return (
    <>
      <PageHead title="Change password" />
      <ActionForm action={changePassword} resetOnDone className={formSurface}>
        <FormSection title="Your password" note={`Changing it logs ${me.email} out everywhere else.`}>
          <input type="text" name="username" autoComplete="username" defaultValue={me.email} readOnly hidden />
          <TextField label="Current password" name="current" type="password" autoComplete="current-password" wrap="max-w-md" />
          <TextField label="New password" name="next" type="password" autoComplete="new-password" hint="At least 10 characters." wrap="max-w-md" />
          <TextField label="New password again" name="again" type="password" autoComplete="new-password" wrap="max-w-md" />
          <div><SubmitButton variant="outline">Change password</SubmitButton></div>
        </FormSection>
      </ActionForm>
    </>
  );
}
