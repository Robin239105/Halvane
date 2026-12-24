"use client";
import { Button } from "@/components/ui";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-sm border border-line bg-white p-8">
      <h1 className="display text-2xl">This page did not load</h1>
      <p className="mt-3 mb-5 text-soft">Your data is safe. Try again, and check the server log if it keeps happening.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
