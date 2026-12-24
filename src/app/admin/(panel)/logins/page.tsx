import { addLogin, removeLogin, resetLogin } from "@/app/admin/_actions/logins";
import { PageHead, Panel } from "@/components/admin/bits";
import { ActionButton, ActionForm, SelectField, SubmitButton, TextField } from "@/components/admin/form";
import { Badge } from "@/components/ui";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { date } from "@/lib/format";
import { asc, ne } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Logins" };

export default async function Logins() {
  const me = await requireAdmin();
  const { id, name, email, role, createdAt } = schema.users;
  const people = db.select({ id, name, email, role, createdAt }).from(schema.users).where(ne(role, "customer")).orderBy(asc(role), asc(name)).all();
  return (
    <>
      <PageHead title="Logins" note="Give everyone their own login. Staff handle orders, bookings, products, stock, customers, messages and reviews. Admins also see sales, coupons, services, the journal, settings and this page." />
      <div className="grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title="Who can log in" flush>
          <ul className="divide-y divide-line">
            {people.map((p) => (
              <li key={p.id} className="p-4 sm:px-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="grid size-9 place-items-center rounded-full bg-dusk text-sm font-semibold" aria-hidden>{p.name.slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 grow"><p className="font-semibold">{p.name}{p.id === me.id && " (you)"}</p><p className="text-sm break-words text-soft">{p.email}, since {date(p.createdAt)}</p></div>
                  <Badge tone={p.role === "admin" ? "dusk" : "neutral"}>{p.role === "admin" ? "Admin" : "Staff"}</Badge>
                  {p.id !== me.id && <ActionButton action={removeLogin} data={{ id: p.id }} variant="danger" aria-label={`Remove ${p.name}`} confirm={{ title: `Remove ${p.name}?`, body: "They are logged out at once and cannot log in again. Nothing they did is lost.", yes: "Remove login", no: "Keep" }}>Remove</ActionButton>}
                </div>
                {p.id !== me.id && (
                  <details className="mt-2 text-sm sm:pl-13">
                    <summary className="font-medium underline underline-offset-4">Set a new password</summary>
                    <ActionForm action={resetLogin} resetOnDone className="mt-3 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <TextField label="New password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters." wrap="grow max-w-xs" />
                      <SubmitButton variant="outline">Save password</SubmitButton>
                    </ActionForm>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Add a login">
          <ActionForm action={addLogin} resetOnDone className="grid gap-4">
            <TextField label="Name" name="name" maxLength={120} autoComplete="off" />
            <TextField label="Email" name="email" type="email" maxLength={200} autoComplete="off" />
            <SelectField label="Can do" name="role" options={[["staff", "Staff, daily work"], ["admin", "Admin, everything"]]} />
            <TextField label="First password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters. They can change it once they are in." />
            <div><SubmitButton>Add login</SubmitButton></div>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
