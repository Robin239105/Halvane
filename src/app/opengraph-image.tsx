import { readFile } from "node:fs/promises";
import path from "node:path";

export const alt = "Halvane: clothing for women and men";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
/** src/assets/og.png is the finished card: campaign frames with the wordmark across them. */
export default async function OgImage() {
  const card = await readFile(path.join(process.cwd(), "src/assets/og.png"));
  return new Response(new Uint8Array(card), { headers: { "Content-Type": contentType } });
}
