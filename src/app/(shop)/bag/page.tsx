import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { BagView } from "./bag-view";
export const metadata: Metadata = { title: "Your bag", robots: { index: false } };
export default function BagPage() { return <BagView freeOver={getSettings().freeShippingOverCents} />; }
