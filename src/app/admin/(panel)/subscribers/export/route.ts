import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { desc } from "drizzle-orm";

/** Quoted, and with a leading apostrophe where a spreadsheet would otherwise run the cell as a formula. */
const cell = (v: string) => `"${(/^\s*[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;

export async function GET() {
  await requireAdmin();
  const rows = db.select().from(schema.subscribers).orderBy(desc(schema.subscribers.createdAt)).all();
  const csv = ["Email,Joined", ...rows.map((r) => `${cell(r.email)},${cell(r.createdAt.toLocaleDateString("en-CA"))}`)].join("\r\n");
  return new Response(`\uFEFF${csv}\r\n`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="halvane-subscribers.csv"', "Cache-Control": "no-store" } });
}
