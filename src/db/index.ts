import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import * as schema from "./schema";

const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "halvane.db");

function connect() {
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  return drizzle(sqlite, { schema });
}

// Reuse one connection across dev hot reloads.
const g = globalThis as unknown as { __halvaneDb?: ReturnType<typeof connect> };
export const db = (g.__halvaneDb ??= connect());
export { schema };
