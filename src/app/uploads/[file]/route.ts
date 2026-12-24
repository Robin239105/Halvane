import fs from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

const DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads");

/** `next start` only serves public files that existed at build time, so later uploads come through here. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-f0-9]{32}\.webp$/.test(file)) return new Response("Not found", { status: 404 });
  const full = path.join(DIR, file);
  const info = await stat(full).catch(() => null);
  if (!info?.isFile()) return new Response("Not found", { status: 404 });
  return new Response(Readable.toWeb(fs.createReadStream(full)) as ReadableStream, {
    headers: { "Content-Type": "image/webp", "Content-Length": String(info.size), "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
