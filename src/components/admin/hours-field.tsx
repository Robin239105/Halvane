"use client";
import { clock, cx } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import { useState } from "react";
import { compactField } from "./bits";
import { useFormStatusAdmin } from "./form";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function HoursField({ hours }: { hours: Settings["hours"] }) {
  const [closed, setClosed] = useState(hours.map((h) => h.closed));
  const { errors } = useFormStatusAdmin().state;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const error = errors?.[`hours${d}`];
        const time = (which: "open" | "close", label: string) => <input type="time" name={`${which}${d}`} aria-label={`${DAYS[d]} ${label}`} aria-invalid={!!error} defaultValue={clock(Math.min(hours[d][which], 1439))} className={cx(compactField, closed[d] && "opacity-40")} />;
        return (
          <li key={d} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <span className="w-24 font-medium">{DAYS[d]}</span>
            <span className="flex items-center gap-2">{time("open", "opens")}<span className="text-sm text-soft">to</span>{time("close", "closes")}</span>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`closed${d}`} checked={closed[d]} onChange={(e) => setClosed((c) => c.map((v, i) => (i === d ? e.target.checked : v)))} className="size-5 accent-lacquer" />Closed</label>
            {error && <p className="w-full text-sm font-medium text-bad">{error}</p>}
          </li>
        );
      })}
    </ul>
  );
}
