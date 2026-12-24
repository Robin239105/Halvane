import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";
import * as schema from "./schema";
import { seedActivity } from "./seed/activity";
import { seedShop } from "./seed/shop";

export type Db = BetterSQLite3Database<typeof schema>;

/**
 * There is no database to set up. Every server process builds its own in memory when it starts, from the files in this repo.
 * What visitors and the admin change lasts as long as that process, then the shop is back as it was.
 */
function start(): Db {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  seedShop(db);
  seedActivity(db);
  return db;
}

// One per process, shared by every page and kept across dev hot reloads.
const g = globalThis as unknown as { __halvaneDb?: Db };
export const db = (g.__halvaneDb ??= start());
export { schema };
