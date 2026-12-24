import "server-only";
import { db, schema } from "@/db";
import { slugify } from "@/lib/format";
import { and, eq, ne } from "drizzle-orm";
import { isUniqueClash } from "./form";
import { fail, type FormState } from "./state";

/** Throw inside `atomic` to undo everything and show a message. */
export class Stop extends Error {
  constructor(readonly state: FormState) { super(state.message); }
}
export function stop(message: string, errors?: Record<string, string>): never { throw new Stop(fail(message, errors)); }

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export function atomic<T>(work: (tx: Tx) => T): { value: T; problem?: undefined } | { value?: undefined; problem: FormState } {
  try {
    return { value: db.transaction(work, { behavior: "immediate" }) };
  } catch (e) {
    if (e instanceof Stop) return { problem: e.state };
    if (isUniqueClash(e)) return { problem: fail("Not saved. Something else already uses that name, link or code.") };
    throw e;
  }
}

type Slugged = typeof schema.categories | typeof schema.products | typeof schema.services | typeof schema.posts;
/** Typed slug, or one made from the name. Stops when it is empty or taken. */
export function claimSlug(tx: Tx, table: Slugged, typed: string, name: string, id: number | null): string {
  const slug = slugify(typed || name);
  if (!slug) return stop("Not saved. Check the marked fields.", { slug: "Use letters or numbers" });
  const taken = tx.select({ id: table.id }).from(table).where(id ? and(eq(table.slug, slug), ne(table.id, id)) : eq(table.slug, slug)).get();
  if (taken) return stop("Not saved. Check the marked fields.", { slug: `"${slug}" is already used. Choose another.` });
  return slug;
}
