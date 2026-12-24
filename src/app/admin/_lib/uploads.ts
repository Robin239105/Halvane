import "server-only";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const UPLOAD_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads");
export const UPLOAD_NAME = /^[a-f0-9]{32}\.webp$/;
const MAX_BYTES = 10 * 1024 * 1024;
const FORMATS = ["jpeg", "png", "webp", "gif", "heif"];

/** Decodes whatever was sent and writes a fresh webp, so nothing from the original file survives. */
export async function storeImage(file: File): Promise<{ url: string } | { problem: string }> {
  if (!file.size) return { problem: "That file is empty." };
  if (file.size > MAX_BYTES) return { problem: "That image is over 10 MB. Export a smaller one." };
  let out: Buffer;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    const { format } = await image.metadata();
    if (!format || !FORMATS.includes(format)) return { problem: "Use a JPG, PNG, WebP or AVIF image." };
    out = await image.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  } catch {
    return { problem: "That file could not be read as an image. Use a JPG, PNG, WebP or AVIF." };
  }
  const name = `${randomBytes(16).toString("hex")}.webp`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), out, { flag: "wx" });
  return { url: `/uploads/${name}` };
}

/** Deletes uploaded files nothing points at any more. Order lines keep their picture. */
export async function dropUnused(urls: (string | null | undefined)[]) {
  for (const url of new Set(urls)) {
    const name = url?.startsWith("/uploads/") ? url.slice(9) : "";
    if (!url || !UPLOAD_NAME.test(name)) continue;
    const used = [
      db.select({ id: schema.productImages.id }).from(schema.productImages).where(eq(schema.productImages.url, url)).get(),
      db.select({ id: schema.orderItems.id }).from(schema.orderItems).where(eq(schema.orderItems.image, url)).get(),
      db.select({ id: schema.categories.id }).from(schema.categories).where(eq(schema.categories.image, url)).get(),
      db.select({ id: schema.services.id }).from(schema.services).where(eq(schema.services.image, url)).get(),
      db.select({ id: schema.posts.id }).from(schema.posts).where(eq(schema.posts.image, url)).get(),
    ].some(Boolean);
    if (!used) await fs.rm(path.join(UPLOAD_DIR, name), { force: true });
  }
}
