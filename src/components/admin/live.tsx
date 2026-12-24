"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Keeps an open screen current: new orders, bookings and messages appear on their own. Waits while someone is typing or in a dialog. */
export function Live({ every = 30 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const look = () => { if (document.visibilityState === "visible" && !document.querySelector("dialog[open]") && !document.activeElement?.closest("input, textarea, select")) router.refresh(); };
    const i = setInterval(look, every * 1000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(i); document.removeEventListener("visibilitychange", look); };
  }, [router, every]);
  return null;
}
