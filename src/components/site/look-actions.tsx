"use client";
import { Button } from "@/components/ui";
import type { WornItem, BodyShape } from "@/lib/garment";
import { useShop } from "@/lib/store";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
/** Dresses the form in a whole outfit, then walks the shopper to the fitting room. */
export function TryLook({ items, shape, children = "Try this look on", ...p }: { items: WornItem[]; shape: BodyShape } & ComponentProps<typeof Button>) {
  const router = useRouter();
  return <Button {...p} onClick={() => { const s = useShop.getState(); if (s.shape !== shape) s.setShape(shape); s.undress(); items.forEach((i) => useShop.getState().wear(i)); router.push("/fitting-room"); }}>{children}</Button>;
}
