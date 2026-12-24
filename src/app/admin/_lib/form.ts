import "server-only";
import { sql, type AnyColumn } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { fail, type FormState } from "./state";

/** Reads a form through a zod schema. Names ending in "[]" become arrays. */
export function parse<T extends z.ZodType>(schema: T, fd: FormData): { data: z.output<T>; error?: undefined } | { data?: undefined; error: FormState } {
  const raw: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    if (key.startsWith("$ACTION")) continue;
    if (key.endsWith("[]")) raw[key.slice(0, -2)] = fd.getAll(key);
    else raw[key] = fd.get(key);
  }
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.map(String);
    errors[path.join(".")] ??= issue.message;
    if (path.length > 1) errors[path[0]] ??= issue.message;
  }
  return { error: fail("Not saved. Check the marked fields.", errors) };
}

export const zid = z.string().regex(/^[1-9]\d{0,9}$/, "Pick one from the list").transform(Number);
/** An id, or null while creating. */
export const zidOrNew = z.union([z.literal("").transform(() => null), zid]);
export const zflag = z.string().optional().transform((v) => v === "on" || v === "true");
export const ztext = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
export const zneed = (what: string, max = 120) => ztext(max).min(1, `Enter ${what}`);
export const zwhole = (min: number, max: number) =>
  z.string().trim().regex(/^\d{1,9}$/, "Enter a whole number").transform(Number)
    .pipe(z.number().min(min, `Must be ${min} or more`).max(max, `Must be ${max} or less`));
const cents = (s: string) => Math.round(Number(s) * 100);
const amount = z.string().trim().regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter an amount like 49 or 49.50");
export const zmoney = amount.transform(cents);
export const zmoneyOrNone = z.union([z.string().trim().length(0).transform(() => null), zmoney], { error: "Enter an amount like 49 or 49.50" });
export const zdate = z.iso.date("Choose a date");
/** Only files this site serves itself. */
export const zimage = z.string().max(1_500_000).regex(/^(\/images\/[\w/-]+\.(webp|avif|jpe?g|png)|data:image\/webp;base64,[A-Za-z0-9+/]+={0,2})$/, "Upload the image again");
export const zimageOrNone = z.union([z.literal(""), zimage], { error: "Upload the image again" });
export const zjson = <T extends z.ZodType>(inner: T) =>
  z.string().max(500_000).transform((s, ctx) => {
    try { return JSON.parse(s) as unknown; } catch { ctx.addIssue({ code: "custom", message: "Reload the page and try again" }); return z.NEVER; }
  }).pipe(inner as unknown as z.ZodType<z.output<T>, unknown>);

/** Every admin change can show up in the shop, so refresh everything. */
export const refreshShop = () => revalidatePath("/", "layout");

export const isUniqueClash = (e: unknown) => {
  const code = (x: unknown) => (x as { code?: string } | null)?.code;
  return code(e) === "SQLITE_CONSTRAINT_UNIQUE" || code((e as { cause?: unknown })?.cause) === "SQLITE_CONSTRAINT_UNIQUE";
};

/* Page helpers */
export type Search = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) ?? "";
export const pick = <T extends string>(v: string | string[] | undefined, allowed: readonly T[]) => allowed.find((a) => a === one(v));
export const PER_PAGE = 50;
export const pageNo = (v: string | string[] | undefined) => (/^[1-9]\d{0,5}$/.test(one(v)) ? Number(one(v)) : 1);
/** The record opened beside a list, from ?open=12. */
export const openId = (v: string | string[] | undefined) => (/^[1-9]\d{0,9}$/.test(one(v)) ? Number(one(v)) : 0);
/** Route id or 404. "new" gives null when allowed. */
export function routeId(id: string): number {
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
export const routeIdOrNew = (id: string) => (id === "new" ? null : routeId(id));
/** Case-insensitive "contains" with no wildcard surprises. */
export const contains = (col: AnyColumn, q: string) => sql`instr(lower(${col}), ${q.toLowerCase()}) > 0`;
/** 4950 -> "49.50" for form fields. */
export const amountOf = (c: number | null | undefined) => (c == null ? "" : c % 100 ? (c / 100).toFixed(2) : String(c / 100));
