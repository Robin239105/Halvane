import { setHandled } from "@/app/admin/_actions/content";
import { one, openId, PER_PAGE, pageNo, type Search } from "@/app/admin/_lib/form";
import { Empty, PageHead, Pager, Panel, Tabs, withQuery } from "@/components/admin/bits";
import { Inspector } from "@/components/admin/inspector";
import { Live } from "@/components/admin/live";
import { ActionButton } from "@/components/admin/form";
import { buttonClass } from "@/components/ui";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { ago, cx, date } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Messages" };
const { messages } = schema;

export default async function Messages({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams, handled = one(sp.show) === "handled", page = pageNo(sp.page);
  const [inbox, closed] = [await db.$count(messages, eq(messages.handled, false)), await db.$count(messages, eq(messages.handled, true))];
  const rows = db.select().from(messages).where(eq(messages.handled, handled)).orderBy(desc(messages.createdAt)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all();
  const { shopName } = getSettings();
  const open = db.select().from(messages).where(eq(messages.id, openId(sp.open))).get();
  const link = (id?: number) => withQuery("/admin/messages", { show: handled ? "handled" : undefined, page: page > 1 ? page : undefined, open: id });
  return (
    <>
      <Live />
      <PageHead title="Messages" />
      <Panel flush>
        <Tabs label="Messages" items={[{ href: "/admin/messages", label: "Inbox", count: inbox, current: !handled }, { href: "/admin/messages?show=handled", label: "Handled", count: closed, current: handled }]} />
        {!rows.length ? <Empty title={handled ? "Nothing handled yet" : "Inbox is empty"} /> : (
          <ul className="divide-y divide-line">
            {rows.map((m) => (
              <li key={m.id} className={cx("relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-4 py-3 hover:bg-mist/60 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:px-5", m.id === open?.id && "bg-dusk/50")}>
                <Link href={link(m.id)} scroll={false} data-opens={m.id} className="truncate font-semibold after:absolute after:inset-0">{m.name}</Link>
                <p className="truncate max-sm:order-last max-sm:col-span-2"><span className="font-medium">{m.topic || "No topic"}</span> <span className="text-soft">{m.body.slice(0, 160)}</span></p>
                <span className="text-sm text-soft tabular-nums">{ago(m.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
        <Pager page={page} total={handled ? closed : inbox} per={PER_PAGE} href={(n) => withQuery("/admin/messages", { show: handled ? "handled" : undefined, page: n })} />
      </Panel>
      {open && (
        <Inspector id={open.id} label={open.handled ? "Handled" : "Inbox"} close={link()}>
          <h1 className="display text-2xl break-words">{open.topic || "No topic"}</h1>
          <p className="mt-2 text-sm break-words text-soft">{open.name}, {open.email}<br />{date(open.createdAt)}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a className={buttonClass({ size: "sm" })} href={`mailto:${encodeURIComponent(open.email)}?subject=${encodeURIComponent(`Re: ${open.topic || `Your message to ${shopName}`}`)}`}>Reply by email</a>
            <ActionButton action={setHandled} data={{ id: open.id, handled: String(!open.handled) }}>{open.handled ? "Move back to inbox" : "Mark as handled"}</ActionButton>
          </div>
          <p className="mt-6 border-t border-line pt-5 break-words whitespace-pre-line">{open.body}</p>
        </Inspector>
      )}
    </>
  );
}
