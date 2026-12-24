"use client";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cx } from "@/lib/format";
import { Film } from "./film";

const FILMS = [
  { film: "dusk", label: "Dresses", href: "/shop/dresses", focus: "14%" },
  { film: "denim", label: "Jackets", href: "/shop/outerwear", focus: "16%" },
  { film: "lacquer", label: "Women", href: "/shop?for=women", focus: "32%" },
  { film: "tailoring", label: "Men", href: "/shop?for=men", focus: "8%", light: true },
];

/** Four campaign films side by side. The wordmark that lies across their foot is the header logo, see .brand in globals.css. */
export function Hero() {
  const [playing, setPlaying] = useState(true);
  return (
    <section aria-label="Campaign" className="relative mb-[calc(var(--word-h)/2)]">
      <h1 className="sr-only">Halvane. Dresses, denim, tailoring and shoes for women and men</h1>
      <ul className="grid h-[var(--hero-h)] grid-cols-2 grid-rows-2 md:grid-cols-4 md:grid-rows-1">
        {FILMS.map((f) => (
          <li key={f.film} className="relative overflow-hidden bg-mist">
            <Link href={f.href} className={cx("group absolute inset-0 -outline-offset-4!", f.light ? "on-dark text-white" : "text-ink")}>
              <Film name={f.film} focus={f.focus} playing={playing} eager className="transition-transform duration-[1.2s] ease-brand group-hover:scale-104" />
              <span className="absolute top-4 left-4 text-lg font-medium underline-offset-8 group-hover:underline md:top-5 md:left-5 md:text-xl">{f.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause films" : "Play films"} className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-ink/55 text-white hover:bg-ink">{playing ? <Pause className="size-5" /> : <Play className="size-5" />}</button>
    </section>
  );
}
