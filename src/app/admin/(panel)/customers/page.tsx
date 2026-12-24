import { listCustomers } from "@/app/admin/_lib/customers";
import { one, PER_PAGE, pageNo, type Search } from "@/app/admin/_lib/form";
import { Empty, Filters, PageHead, Pager, Panel, RowLink, Search as SearchBox, Table, Td, withQuery } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { date, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams, q = one(sp.q), page = pageNo(sp.page);
  const { rows, total } = listCustomers({ q, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  const { currency } = getSettings();
  return (
    <>
      <PageHead title="Customers" note="Everyone with an account, an order or a booking. Spending leaves out cancelled and returned orders." />
      <Panel flush>
        <Filters reset={q ? "/admin/customers" : undefined}><SearchBox value={q} label="Name or email" /></Filters>
        {!rows.length ? <Empty title={q ? "No customers match" : "No customers yet"}>{q ? "Try part of the name or email." : "They appear with their first order, booking or account."}</Empty> : (
          <Table caption="Customers" cols={["Customer", { label: "Account", hide: "md" }, { label: "Since", hide: "md" }, { label: "Orders", end: true }, { label: "Bookings", end: true, hide: "sm" }, { label: "Spent", end: true }]}>
            {rows.map((c) => (
              <tr key={c.email}><Td className="max-w-48 break-words sm:max-w-none"><RowLink href={`/admin/customers/${c.key}`}>{c.name}</RowLink><span className="block text-soft">{c.email}</span></Td><Td hide="md">{c.account ? "Yes" : "Guest"}</Td><Td hide="md" className="whitespace-nowrap">{date(new Date(c.since * 1000))}</Td><Td end>{c.orders}</Td><Td end hide="sm">{c.bookings}</Td><Td end>{money(c.spent, currency)}</Td></tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} per={PER_PAGE} href={(n) => withQuery("/admin/customers", { q, page: n })} />
      </Panel>
    </>
  );
}
