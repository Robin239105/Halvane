"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import { DEFAULT_BODY, slotOf, type BodyShape, type Measurements, type WornItem } from "./garment";

/** Display snapshot; checkout re-reads price and stock from the database by variantId. */
export type BagLine = { variantId: number; productId: number; slug: string; name: string; size: string; color: string; image: string; priceCents: number; qty: number };

type ShopState = {
  bag: BagLine[];
  wishlist: number[];
  /** What the form is wearing now. At most one item per slot; a dress clears bottoms. */
  worn: WornItem[];
  shape: BodyShape;
  body: Measurements;
  addToBag: (line: BagLine) => void;
  setQty: (variantId: number, qty: number) => void;
  clearBag: () => void;
  toggleWish: (productId: number) => void;
  wear: (item: WornItem) => void;
  takeOff: (productId: number) => void;
  undress: () => void;
  setShape: (shape: BodyShape) => void;
  setBody: (body: Measurements) => void;
};

const MAX_QTY = 10;

export const useShop = create<ShopState>()(
  persist(
    (set) => ({
      bag: [], wishlist: [], worn: [], shape: "women", body: DEFAULT_BODY.women,
      addToBag: (line) => set((s) => {
        const found = s.bag.find((l) => l.variantId === line.variantId);
        return { bag: found ? s.bag.map((l) => (l === found ? { ...line, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l)) : [...s.bag, line] };
      }),
      setQty: (variantId, qty) => set((s) => ({ bag: qty < 1 ? s.bag.filter((l) => l.variantId !== variantId) : s.bag.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)) })),
      clearBag: () => set({ bag: [] }),
      toggleWish: (id) => set((s) => ({ wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id] })),
      wear: (item) => set((s) => {
        const slot = slotOf(item.spec.type);
        const keep = s.worn.filter((w) => {
          const other = slotOf(w.spec.type);
          if (w.productId === item.productId || other === slot) return false;
          if (item.spec.type === "dress" && other === "bottom") return false;
          if (slot === "bottom" && w.spec.type === "dress") return false;
          return true;
        });
        return { worn: [...keep, item] };
      }),
      takeOff: (id) => set((s) => ({ worn: s.worn.filter((w) => w.productId !== id) })),
      undress: () => set({ worn: [] }),
      setShape: (shape) => set({ shape, body: DEFAULT_BODY[shape] }),
      setBody: (body) => set({ body }),
    }),
    { name: "halvane-shop", version: 1 },
  ),
);

/** False during SSR and the first client render, so persisted state never causes a hydration mismatch. */
export const useHydrated = () => useSyncExternalStore(() => () => {}, () => true, () => false);
