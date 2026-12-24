import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const kdf = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await kdf(password, salt, 64)).toString("hex")}`;
}
/** For the login set in the environment. Its salt comes from the password, so every server process ends up with the same hash. */
export function seededHash(password: string) {
  const salt = createHash("sha256").update(`halvane:${password}`).digest().subarray(0, 16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":").map((h) => Buffer.from(h, "hex"));
  return timingSafeEqual(await kdf(password, salt, 64), key);
}
