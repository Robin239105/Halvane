"use server";
import { requireStaff } from "@/lib/auth";
import { storeImage } from "../_lib/uploads";

/** Takes one image under "file" and returns the address it is served from. */
export async function uploadImage(fd: FormData): Promise<{ url?: string; problem?: string }> {
  await requireStaff();
  const file = fd.get("file");
  if (!(file instanceof File)) return { problem: "Choose an image first." };
  return storeImage(file);
}
