import "server-only";
import { db } from "@/db";
import { sql } from "drizzle-orm";

/**
 * A customer is an email address, with or without an account. Links use the id of an account, order or
 * booking (u12, o5, b7) so no email ends up in a URL.
 */
const people = sql`
  select lower(email) as email, name, 'u' || id as key, created_at as at, 1 as account from users where role = 'customer'
  union all select lower(email), name, 'o' || id, created_at, 0 from orders where email <> ''
  union all select lower(email), name, 'b' || id, created_at, 0 from bookings where email <> ''`;

export type Customer = { email: string; name: string; key: string; account: number; since: number; orders: number; spent: number; bookings: number };

export function listCustomers({ q = "", email, limit, offset = 0 }: { q?: string; email?: string; limit: number; offset?: number }) {
  const needle = q.toLowerCase();
  const filter = email ? sql`email = ${email}` : needle ? sql`email in (select email from people where instr(email, ${needle}) > 0 or instr(lower(name), ${needle}) > 0)` : sql`1 = 1`;
  // max() makes SQLite take name and key from that same row: the account if there is one, else the latest record.
  const rows = db.all<Customer>(sql`
    with people as (${people}),
    grouped as (select email, name, key, max(account * 100000000000 + at) as pick, max(account) as account from people where ${filter} group by email)
    select g.email, g.name, g.key, g.account,
      (select min(at) from people p where p.email = g.email) as since,
      (select count(*) from orders o where lower(o.email) = g.email) as orders,
      (select coalesce(sum(total_cents), 0) from orders o where lower(o.email) = g.email and o.status not in ('cancelled', 'returned')) as spent,
      (select count(*) from bookings b where lower(b.email) = g.email) as bookings
    from grouped g order by since desc, g.email limit ${limit} offset ${offset}`);
  const total = db.get<{ n: number }>(sql`with people as (${people}) select count(distinct email) as n from people where ${filter}`).n;
  return { rows, total };
}

export function customerByKey(key: string): Customer | null {
  const m = /^([uob])([1-9]\d{0,9})$/.exec(key);
  if (!m) return null;
  const table = { u: sql`users`, o: sql`orders`, b: sql`bookings` }[m[1] as "u" | "o" | "b"];
  const row = db.get<{ email: string } | undefined>(sql`select lower(email) as email from ${table} where id = ${Number(m[2])} and email <> ''`);
  return row ? listCustomers({ email: row.email, limit: 1 }).rows[0] ?? null : null;
}
