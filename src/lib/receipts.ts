import "server-only";
import { cookies } from "next/headers";

/** Orders and bookings this browser may open without an account: placed here, or proven with number + email. */
const COOKIE = "halvane_receipts";
export async function rememberReceipt(ref: string) {
  const jar = await cookies();
  const refs = [ref, ...(jar.get(COOKIE)?.value.split(".") ?? []).filter((r) => r && r !== ref)].slice(0, 20);
  jar.set(COOKIE, refs.join("."), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60, secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false });
}
export async function hasReceipt(ref: string) {
  return (await cookies()).get(COOKIE)?.value.split(".").includes(ref) ?? false;
}
