import { removeSubscriber } from "@/app/admin/_actions/content";
import { PER_PAGE, pageNo, type Search } from "@/app/admin/_lib/form";
import { Empty, PageHead, Pager, Panel, Table, Td, withQuery } from "@/components/admin/bits";
import { ActionButton } from "@/components/admin/form";
import { buttonClass } from "@/components/ui";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { date } from "@/lib/format";
import { desc } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Subscribers" };
const { subscribers } = schema;

export default async function Subscribers({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const page = pageNo((await searchParams).page), total = await db.$count(subscribers);
  const rows = db.select().from(subscribers).orderBy(desc(subscribers.createdAt), desc(subscribers.id)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all();
  return (
    <>
      <PageHead title="Subscribers" note="People who asked for the newsletter.">{total > 0 && <a href="/admin/subscribers/export" download className={buttonClass({ variant: "outline" })}>Export as CSV</a>}</PageHead>
      <Panel flush>
        {!rows.length ? <Empty title="No subscribers yet">Sign-ups from the shop footer land here.</Empty> : (
          <Table caption="Subscribers" cols={["Email", { label: "Joined", hide: "sm" }, { label: "Actions", quiet: true }]}>
            {rows.map((s) => <tr key={s.id}><Td className="break-all">{s.email}</Td><Td hide="sm">{date(s.createdAt)}</Td><Td end><ActionButton action={removeSubscriber} data={{ id: s.id }} variant="quiet" aria-label={`Remove ${s.email}`} confirm={{ title: "Remove this subscriber?", body: `${s.email} is deleted from the list. They can sign up again.`, yes: "Remove subscriber", no: "Keep subscriber" }}>Remove</ActionButton></Td></tr>)}
          </Table>
        )}
        <Pager page={page} total={total} per={PER_PAGE} href={(n) => withQuery("/admin/subscribers", { page: n })} />
      </Panel>
    </>
  );
}
