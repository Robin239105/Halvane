import { POST } from "@/app/admin/_lib/labels";
import { Empty, PageHead, Panel, RowLink, Status, Table, Td, Thumb } from "@/components/admin/bits";
import { ButtonLink } from "@/components/ui";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { date } from "@/lib/format";
import { desc } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Journal" };

export default async function Journal() {
  await requireAdmin();
  const rows = db.select().from(schema.posts).orderBy(desc(schema.posts.createdAt), desc(schema.posts.id)).all();
  return (
    <>
      <PageHead title="Journal"><ButtonLink href="/admin/journal/new">Write article</ButtonLink></PageHead>
      <Panel flush>
        {!rows.length ? <Empty title="No articles yet">Share a fitting tip, a fabric or a way to wear it.</Empty> : (
          <Table caption="Articles" cols={["Article", "Status", { label: "Published", hide: "sm" }]}>
            {rows.map((p) => <tr key={p.id}><Td><div className="flex items-center gap-3"><Thumb src={p.image} /><RowLink href={`/admin/journal/${p.id}`}>{p.title}</RowLink></div></Td><Td><Status of={POST} value={p.status} /></Td><Td hide="sm">{p.status === "published" && p.publishedAt ? date(p.publishedAt) : "Not yet"}</Td></tr>)}
          </Table>
        )}
      </Panel>
    </>
  );
}
