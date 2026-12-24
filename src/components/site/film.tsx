"use client";
import { cx } from "@/lib/format";
import { useEffect, useRef } from "react";

/** A silent looping film. Plays only while on screen, and stays on its first frame when reduced motion is asked for. */
export function Film({ name, playing = true, eager, focus, className }: { name: string; playing?: boolean; eager?: boolean; /** Vertical crop position, so faces survive wide tiles. */ focus?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current!;
    if (!playing || matchMedia("(prefers-reduced-motion: reduce)").matches) { v.pause(); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); });
    io.observe(v);
    return () => io.disconnect();
  }, [playing]);
  return <video ref={ref} aria-hidden tabIndex={-1} muted loop playsInline preload={eager ? "auto" : "none"} poster={`/film/${name}.webp`} src={`/film/${name}.mp4`} style={focus ? { objectPosition: `50% ${focus}` } : undefined} className={cx("absolute inset-0 size-full object-cover", className)} />;
}
