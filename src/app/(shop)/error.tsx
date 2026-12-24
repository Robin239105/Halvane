"use client";
import { Button } from "@/components/ui";
export default function ShopError({ reset }: { error: Error; reset: () => void }) {
  return <div className="shell grid min-h-[60vh] content-center justify-items-start gap-5"><h1 className="display text-5xl">Something slipped</h1><p className="text-lg text-soft">This page did not load. Your bag is safe. Try again, and if it keeps happening tell us.</p><Button onClick={reset}>Try again</Button></div>;
}
