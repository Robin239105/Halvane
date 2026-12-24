"use client";
import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CardProduct } from "@/lib/catalog";
import { isShownIn, photosIn } from "@/lib/colors";
import { cx } from "@/lib/format";
import { useColor } from "./color";

/** One layer per colour in every frame, so a new colour washes over the piece where it stands. */
export function Gallery({ p }: { p: CardProduct }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const [color] = useColor();
  // The other colours load once the page has settled.
  const [warm, setWarm] = useState(false);
  useEffect(() => { const t = setTimeout(() => setWarm(true), 1200); return () => clearTimeout(t); }, []);
  const images = photosIn(p.images, color);
  const sets = p.colors.map((c) => ({ name: c.name, images: photosIn(p.images, c.name) })).filter((s) => s.name === color || (warm && isShownIn(p.images, s.name)));
  return (
    <>
      <ul className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto max-md:-mx-4 max-md:px-4 md:grid md:grid-cols-2 md:gap-3">
        {images.map((im, i) => {
          const wide = images.length === 3 && i === 0;
          const layers = [...new Map(sets.flatMap((s) => (s.images[i] ? [[s.images[i].url, s.images[i]] as const] : []))).values()];
          return (
            <li key={i} className={cx("relative aspect-4/5 w-[84vw] shrink-0 snap-center overflow-hidden bg-mist md:w-auto", wide && "md:col-span-2")}>
              <button type="button" className="absolute inset-0 cursor-zoom-in!" aria-label={`Enlarge photo ${i + 1} of ${images.length}`} onClick={() => { setAt(i); ref.current?.showModal(); }}>
                {layers.map((l) => <Image key={l.url} src={l.url} alt={l.url === im.url ? l.alt : ""} fill preload={i === 0 && l.url === p.images[0]?.url} sizes={wide ? "(min-width: 768px) 58vw, 84vw" : "(min-width: 768px) 29vw, 84vw"} className={cx("object-cover transition-opacity", l.url === im.url ? "z-1 opacity-100 duration-700" : "opacity-0 delay-700 duration-0")} />)}
              </button>
            </li>
          );
        })}
      </ul>
      <dialog ref={ref} aria-label="Photos" className="sheet on-dark m-0 h-dvh max-h-none w-screen max-w-none bg-ink text-white"
        onKeyDown={(e) => { if (e.key === "ArrowRight") setAt((at + 1) % images.length); if (e.key === "ArrowLeft") setAt((at - 1 + images.length) % images.length); }}>
        <div className="relative h-[calc(100dvh-6rem)]">{images[at] && <Image src={images[at].url} alt={images[at].alt} fill sizes="100vw" className="object-contain" />}</div>
        <div className="flex h-24 items-center justify-center gap-2">
          {images.map((im, i) => <button key={im.url} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === at} onClick={() => setAt(i)} className="relative h-16 w-13 overflow-hidden opacity-60 aria-pressed:opacity-100 aria-pressed:outline-2 aria-pressed:outline-dusk"><Image src={im.url} alt="" fill sizes="52px" className="object-cover" /></button>)}
        </div>
        <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="absolute top-3 right-3 grid size-12 place-items-center rounded-full bg-ink/70 hover:bg-lacquer"><X /></button>
      </dialog>
    </>
  );
}
