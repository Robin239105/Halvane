"use client";
import type { CardProduct } from "@/lib/catalog";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const Color = createContext<[string, (name: string) => void]>(["", () => {}]);
export const useColor = () => useContext(Color);

/** The chosen colour, shared by the photos and the buy box. It lives in the address, so a link opens on the same colour. */
export function ColorProvider({ p, children }: { p: CardProduct; children: ReactNode }) {
  const [color, setColor] = useState(p.variants.find((v) => v.stock > 0)?.color ?? p.colors[0]?.name ?? "");
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("color");
    if (asked && p.colors.some((c) => c.name === asked)) setColor(asked);
  }, [p]);
  const choose = (name: string) => {
    setColor(name);
    const url = new URL(location.href);
    url.searchParams.set("color", name);
    history.replaceState(history.state, "", url);
  };
  return <Color value={[color, choose]}>{children}</Color>;
}
