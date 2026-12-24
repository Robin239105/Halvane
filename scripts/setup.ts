/** Creates the database, the first admin login and the starter catalogue. Safe to re-run: never overwrites existing rows. */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq } from "drizzle-orm";

fs.mkdirSync("data", { recursive: true });
if (!fs.existsSync(".env.local")) {
  fs.writeFileSync(".env.local", `NEXT_PUBLIC_SITE_URL=http://localhost:3000\nADMIN_EMAIL=admin@halvane.test\nADMIN_PASSWORD=${randomBytes(9).toString("base64url")}\n`, { mode: 0o600 });
  console.log("Created .env.local with a random admin password.");
}
process.loadEnvFile(".env.local");

const { db, schema } = await import("../src/db/index");
const { hashPassword } = await import("../src/lib/password");
migrate(db, { migrationsFolder: "drizzle" });

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local");
if (!db.select().from(schema.users).where(eq(schema.users.email, ADMIN_EMAIL)).get()) {
  db.insert(schema.users).values({ email: ADMIN_EMAIL, name: "Store admin", role: "admin", passwordHash: await hashPassword(ADMIN_PASSWORD) }).run();
}
if (fs.existsSync("scripts/seed.ts")) await (await import("./seed")).seed();
console.log("Setup complete.");
