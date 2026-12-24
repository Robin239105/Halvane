"use client";
import { useShop } from "@/lib/store";
import { useEffect } from "react";
export function ClearBag() {
  useEffect(() => { useShop.getState().clearBag(); history.replaceState(null, "", location.pathname); }, []);
  return null;
}
