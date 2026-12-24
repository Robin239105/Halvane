import { FittingRoom } from "@/components/fitting/fitting-room";
import { activeProducts, toCard } from "@/lib/catalog";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Fitting room: try clothes on before you buy",
  description: "Put real pieces on a 3D figure, set it to your height, chest, waist and hip, compare sizes, or see the outfit on your own photo. Free, and nothing is uploaded.",
  alternates: { canonical: "/fitting-room" },
  openGraph: { title: "The Halvane fitting room", description: "Set the figure to your measurements, choose your pieces and see how each size hangs.", url: "/fitting-room" },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, products = activeProducts().filter((p) => p.garment).map(toCard);
  return <FittingRoom products={products} add={one(q.add)} size={one(q.size)} color={one(q.color)} />;
}
