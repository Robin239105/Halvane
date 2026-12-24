"use client";
import { Button } from "@/components/ui";
import Link from "next/link";
import { useEffect, useState } from "react";

/** Consent is stored as `halvane_consent=analytics:0|1,marketing:0|1`. Any script added later must read it first. */
const NAME = "halvane_consent";
const OPEN = "halvane:cookie-settings";
type Consent = { analytics: boolean; marketing: boolean };

export function readConsent(): Consent | null {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${NAME}=`))?.split("=")[1];
  return raw ? { analytics: raw.includes("analytics:1"), marketing: raw.includes("marketing:1") } : null;
}
export function CookieSettingsButton() {
  return <button type="button" className="py-1.5 underline-offset-4 hover:underline" onClick={() => dispatchEvent(new Event(OPEN))}>Cookie settings</button>;
}

const OPTIONS = [
  { key: "analytics", label: "Analytics", text: "Counts visits so we know which pieces people look for." },
  { key: "marketing", label: "Marketing", text: "Lets us show you our pieces on other sites." },
] as const;

export function CookieBanner() {
  const [view, setView] = useState<"hidden" | "ask" | "choose">("hidden");
  const [choice, setChoice] = useState<Consent>({ analytics: false, marketing: false });
  useEffect(() => {
    if (!readConsent()) setView("ask");
    const show = () => { setChoice(readConsent() ?? { analytics: false, marketing: false }); setView("choose"); };
    addEventListener(OPEN, show);
    return () => removeEventListener(OPEN, show);
  }, []);
  const save = (c: Consent) => {
    document.cookie = `${NAME}=analytics:${+c.analytics},marketing:${+c.marketing}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    setView("hidden");
  };
  if (view === "hidden") return null;
  return (
    <section aria-label="Cookie choices" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white shadow-lift"><div className="shell grid items-center gap-x-8 gap-y-3 py-4 md:grid-cols-[1fr_auto]">
      <p className="text-[0.95rem]"><b className="font-medium">Cookies, your call.</b> <span className="text-soft">A few keep you signed in. The rest stay off unless you say so.</span> <Link href="/legal/cookies" className="underline underline-offset-4">Details</Link></p>
      {view === "choose" && (
        <ul className="grid gap-3 border-y border-line py-4 md:order-last md:col-span-2 md:grid-cols-3">
          <li className="text-[0.95rem]"><b>Essential</b> is always on. It runs sign-in, orders and this choice.</li>
          {OPTIONS.map((o) => (
            <li key={o.key}><label className="flex items-start gap-3 text-[0.95rem]"><input type="checkbox" className="mt-1 size-5 accent-lacquer" checked={choice[o.key]} onChange={(e) => setChoice({ ...choice, [o.key]: e.target.checked })} /><span><b>{o.label}.</b> {o.text}</span></label></li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2 max-md:[&>button]:flex-1">
        {view === "ask" && <Button variant="outline" onClick={() => setView("choose")}>Choose</Button>}
        <Button variant="outline" onClick={() => save({ analytics: false, marketing: false })}>Essential only</Button>
        {view === "ask" ? <Button variant="outline" onClick={() => save({ analytics: true, marketing: true })}>Accept all</Button> : <Button onClick={() => save(choice)}>Save choice</Button>}
      </div>
    </div></section>
  );
}
