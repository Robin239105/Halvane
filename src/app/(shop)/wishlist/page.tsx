import type { Metadata } from "next";
import { activeProducts, toCard } from "@/lib/catalog";
import { SavedView } from "./saved-view";
export const metadata: Metadata = { title: "Saved pieces", robots: { index: false } };
export default function WishlistPage() { return <SavedView products={activeProducts().map(toCard)} />; }
