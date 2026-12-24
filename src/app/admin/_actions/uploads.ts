"use server";
import { requireStaff } from "@/lib/auth";
import sharp from "sharp";

const MAX_BYTES = 4 * 1024 * 1024;
const FORMATS = ["jpeg", "png", "webp", "gif", "heif"];

/**
 * Takes one image under "file" and hands it back as a small webp in a data address, kept with the record that uses it.
 * There is no file storage: the shop's own photos are in `public/images`. Everything is redrawn, so nothing from the original file survives.
 */
export async function uploadImage(fd: FormData): Promise<{ url?: string; problem?: string }> {
  await requireStaff();
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { problem: "Choose an image first." };
  if (file.size > MAX_BYTES) return { problem: "That image is over 4 MB. Export a smaller one." };
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    const { format } = await image.metadata();
    if (!format || !FORMATS.includes(format)) return { problem: "Use a JPG, PNG, WebP or AVIF image." };
    const small = await image.rotate().resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    return { url: `data:image/webp;base64,${small.toString("base64")}` };
  } catch {
    return { problem: "That file could not be read as an image. Use a JPG, PNG, WebP or AVIF." };
  }
}
