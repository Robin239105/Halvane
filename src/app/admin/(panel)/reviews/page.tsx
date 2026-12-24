import { moderateReview } from "@/app/admin/_actions/content";
import { PER_PAGE, pageNo, pick, type Search } from "@/app/admin/_lib/form";
import { keysOf, REVIEW } from "@/app/admin/_lib/labels";
import { Empty, PageHead, Pager, Panel, RowLink, Tabs, withQuery } from "@/components/admin/bits";
import { ActionButton } from "@/components/admin/form";
import { Badge } from "@/components/ui";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { date } from "@/lib/format";
import { count, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reviews" };
const { reviews, products } = schema;

export default async function Reviews({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams, status = pick(sp.status, keysOf(REVIEW)) ?? "pending", page = pageNo(sp.page);
  const per = new Map(db.select({ s: reviews.status, n: count() }).from(reviews).groupBy(reviews.status).all().map((r) => [r.s, r.n]));
  const rows = db.select({ r: reviews, product: products.name }).from(reviews).innerJoin(products, eq(products.id, reviews.productId)).where(eq(reviews.status, status)).orderBy(desc(reviews.createdAt)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all();
  return (
    <>
      <PageHead title="Reviews" note="Publish honest reviews, good or bad. Reject spam and abuse." />
      <Panel flush>
        <Tabs label="Review status" items={keysOf(REVIEW).map((s) => ({ href: `/admin/reviews?status=${s}`, label: REVIEW[s].label, count: per.get(s) ?? 0, current: s === status }))} />
        {!rows.length ? <Empty title={status === "pending" ? "All caught up" : `No ${status} reviews`}>{status === "pending" && "New reviews wait here before they show in the shop."}</Empty> : (
          <ul className="divide-y divide-line">
            {rows.map(({ r, product }) => (
              <li key={r.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6 sm:p-5">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-semibold tabular-nums">{r.rating} out of 5</span><RowLink href={`/admin/products/${r.productId}`}>{product}</RowLink>{r.verified && <Badge tone="good">Bought it</Badge>}</p>
                  <p className="mt-2 max-w-prose whitespace-pre-line break-words">{r.body}</p>
                  <p className="mt-2 text-sm text-soft">{r.name}, {date(r.createdAt)}</p>
                </div>
                <div className="flex items-start gap-2">
                  {r.status !== "published" && <ActionButton action={moderateReview} data={{ id: r.id, status: "published" }} variant="primary" aria-label={`Publish review by ${r.name}`}>Publish</ActionButton>}
                  {r.status !== "rejected" && <ActionButton action={moderateReview} data={{ id: r.id, status: "rejected" }} variant="danger" aria-label={`Reject review by ${r.name}`}>Reject</ActionButton>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pager page={page} total={per.get(status) ?? 0} per={PER_PAGE} href={(n) => withQuery("/admin/reviews", { status, page: n })} />
      </Panel>
    </>
  );
}
