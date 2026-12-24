"use client";
import { logout } from "@/app/admin/_actions/session";
import { clock, cx } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import { ExternalLink, KeyRound, Keyboard, LogOut, Moon, Plus, Search, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AREAS, areasFor, CREATE, isAt, type Counts } from "./areas";
import { Palette } from "./palette";
import { ToastProvider, useToast } from "./toast";

type Props = { children: ReactNode; counts: Counts; user: { name: string; admin: boolean }; dark: boolean; now: { date: string; min: number }; hours: Settings["hours"] };
const busyTyping = () => !!document.querySelector("dialog[open]") || !!(document.activeElement as HTMLElement | null)?.closest("input, textarea, select, [contenteditable]");

export function Shell(p: Props) { return <ToastProvider><Desk {...p} /></ToastProvider>; }

function Desk({ children, counts, user, dark: startDark, now, hours }: Props) {
  const path = usePathname(), router = useRouter(), toast = useToast();
  const [dark, setDark] = useState(startDark), [mod, setMod] = useState("⌘");
  useEffect(() => { if (!/Mac|iPhone|iPad/.test(navigator.userAgent)) setMod("Ctrl"); }, []);
  const palette = useRef<HTMLDialogElement>(null), help = useRef<HTMLDialogElement>(null);
  const areas = areasFor(user.admin);
  const area = areas.find((a) => a.pages.some((p) => isAt(path, p.href)));
  const waiting = (keys: (keyof Counts | undefined)[]) => keys.reduce((n, k) => n + (k && k !== "inventory" ? counts[k] : 0), 0);

  const flip = () => {
    setDark(!dark);
    document.cookie = `halvane_desk=${dark ? "light" : "dark"}; path=/admin; max-age=31536000; samesite=lax`;
  };

  // Cmd K anywhere. G then a letter jumps to an area, N starts a booking, ? lists the shortcuts.
  useEffect(() => {
    let g = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (palette.current?.open) palette.current.close(); else if (!document.querySelector("dialog[open]")) palette.current?.showModal(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || busyTyping()) return;
      const k = e.key.toLowerCase();
      if (Date.now() - g < 1200) { g = 0; const to = areas.find((a) => a.key === k); if (to) { e.preventDefault(); router.push(to.pages[0].href); } return; }
      if (k === "g") g = Date.now();
      else if (k === "n") { e.preventDefault(); router.push("/admin/bookings/new"); }
      else if (k === "/") { e.preventDefault(); palette.current?.showModal(); }
      else if (k === "?") help.current?.showModal();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  // Say so when something new arrives while the screen is open (see live.tsx).
  const last = useRef(counts);
  useEffect(() => {
    const was = last.current; last.current = counts;
    if (counts.orders > was.orders) toast("A new order just came in.");
    else if (counts.bookings > was.bookings) toast("A new booking is waiting to be confirmed.");
    else if (counts.messages > was.messages) toast("A new message just came in.");
  }, [counts, toast]);

  const bubble = "min-w-5 rounded-full bg-lacquer px-1.5 text-center text-xs leading-5 font-semibold text-white tabular-nums";
  const menuItem = "flex h-10 w-full items-center gap-3 px-4 text-left text-sm font-medium hover:bg-dusk";
  const popover = "fixed inset-auto top-[calc(var(--head)+0.25rem)] right-3 m-0 min-w-56 border border-line bg-white py-1.5 text-ink shadow-lift";
  const closeMenus = () => document.querySelectorAll<HTMLElement>("[popover]:popover-open").forEach((x) => x.hidePopover());
  useEffect(closeMenus, [path]);

  return (
    <div data-desk className={cx("min-h-dvh bg-desk text-ink lg:pl-20 print:bg-white print:pl-0", dark && "night")}>
      <a href="#main" className="sr-only z-50 bg-dusk px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>

      {/* Areas: a rail on a desk, a bar under the thumb on a phone. */}
      <nav aria-label="Admin" className="night fixed z-40 bg-paper max-lg:inset-x-0 max-lg:bottom-0 max-lg:h-(--foot) max-lg:border-t max-lg:border-line lg:inset-y-0 lg:left-0 lg:w-20 print:hidden">
        <Link href="/admin" aria-label="Halvane, today" className="display hidden h-(--head) place-items-center text-3xl text-lacquer lg:grid">H</Link>
        <ul className="flex max-lg:h-full lg:flex-col">
          {areas.map((a) => {
            const here = a === area, n = waiting(a.pages.map((p) => p.count));
            return (
              <li key={a.label} className="max-lg:flex-1">
                <Link href={a.pages[0].href} aria-current={here ? "true" : undefined} className={cx("relative grid h-full place-content-center justify-items-center gap-1 text-xs font-medium -outline-offset-4! lg:h-[4.4rem]", here ? "bg-white text-ink" : "text-soft hover:text-ink")}>
                  {here && <span aria-hidden className="absolute bg-lacquer max-lg:inset-x-0 max-lg:top-0 max-lg:h-0.5 lg:inset-y-0 lg:left-0 lg:w-0.5" />}
                  <a.icon size={20} strokeWidth={1.75} aria-hidden />{a.label}
                  {n > 0 && <span className={cx(bubble, "absolute top-1.5 left-1/2 ml-1.5")}>{n}<span className="sr-only"> waiting</span></span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <header className="night sticky top-0 z-30 flex h-(--head) items-stretch border-b border-line bg-white print:hidden">
        <nav aria-label={area?.label ?? "Pages"} className="no-scrollbar flex min-w-0 grow overflow-x-auto px-1 lg:px-3">
          {(area?.pages ?? AREAS[0].pages).map((p) => {
            const here = isAt(path, p.href), n = p.count ? counts[p.count] : 0;
            return <Link key={p.href} href={p.href} aria-current={here ? "page" : undefined} className={cx("flex items-center gap-2 border-y-2 border-t-transparent px-3 text-sm font-medium whitespace-nowrap -outline-offset-4!", here ? "border-b-lacquer text-ink" : "border-b-transparent text-soft hover:text-ink")}>{p.label}{n > 0 && <span className="text-xs text-warn tabular-nums">{n}<span className="sr-only"> {p.unit}</span></span>}</Link>;
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 pr-2 lg:pr-3">
          <button type="button" onClick={() => palette.current?.showModal()} aria-label="Search" className="flex h-9 items-center gap-2.5 text-sm text-soft hover:text-ink max-lg:w-9 max-lg:justify-center lg:w-64 lg:border lg:border-line lg:bg-paper lg:px-3">
            <Search size={17} aria-hidden /><span className="max-lg:hidden">Search or jump to</span><kbd className="ml-auto font-sans text-xs max-lg:hidden">{mod} K</kbd>
          </button>
          <button type="button" popoverTarget="desk-new" className="flex h-9 items-center gap-1.5 bg-ink px-2.5 text-sm font-medium text-white hover:bg-lacquer sm:pr-3.5"><Plus size={17} aria-hidden /><span className="max-sm:sr-only">New</span></button>
          <button type="button" popoverTarget="desk-me" aria-label={`${user.name}, your menu`} className="grid size-9 place-items-center rounded-full bg-dusk text-sm font-semibold">{user.name.slice(0, 1).toUpperCase()}</button>
        </div>
      </header>
      <div id="desk-new" popover="auto" className={popover}>{CREATE.filter((c) => user.admin || !c.admin).map((c) => <Link key={c.href} href={c.href} className={menuItem}>{c.label}</Link>)}</div>
      <div id="desk-me" popover="auto" className={popover}>
        <p className="border-b border-line px-4 pt-1.5 pb-2.5 text-sm"><span className="block font-semibold">{user.name}</span><span className="text-soft">{user.admin ? "Admin" : "Staff"}</span></p>
        <button type="button" className={menuItem} onClick={flip}>{dark ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}{dark ? "Light screen" : "Dark screen"}</button>
        <button type="button" className={cx(menuItem, "max-lg:hidden")} onClick={() => { closeMenus(); help.current?.showModal(); }}><Keyboard size={17} aria-hidden />Keyboard shortcuts</button>
        <Link href="/admin/password" className={menuItem}><KeyRound size={17} aria-hidden />Change password</Link>
        <a href="/" target="_blank" rel="noreferrer" className={menuItem}><ExternalLink size={17} aria-hidden />View shop</a>
        <form action={logout}><button className={menuItem}><LogOut size={17} aria-hidden />Log out</button></form>
      </div>

      <main id="main" tabIndex={-1} className="min-h-[calc(100dvh-var(--head)-var(--foot))] min-w-0 px-4 pt-5 pb-8 outline-none sm:px-6 has-[form_.sticky]:pb-0 has-[[data-inspector]]:xl:pr-[31.5rem] print:p-0">{children}</main>
      <div aria-hidden className="h-(--foot) print:hidden" />

      <StatusBar counts={counts} now={now} hours={hours} />
      <Palette dialog={palette} admin={user.admin} />
      <dialog ref={help} aria-labelledby="keys-h" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="m-auto w-[min(26rem,calc(100vw-2rem))] border border-line bg-white p-6 text-ink shadow-lift">
        <h2 id="keys-h" className="text-lg font-semibold">Keyboard shortcuts</h2>
        <dl className="mt-4 grid gap-2.5 text-sm">
          {[["Search or jump to", `${mod} K`], ["New booking", "N"], ...areas.map((a) => [a.label, `G then ${a.key.toUpperCase()}`]), ["Close a side panel", "Esc"], ["This list", "?"]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt>{k}</dt><dd><kbd className="bg-mist px-2 py-0.5 font-sans">{v}</kbd></dd></div>)}
        </dl>
        <button type="button" onClick={() => help.current?.close()} className="mt-6 h-10 w-full bg-ink text-sm font-medium text-white hover:bg-lacquer">Close</button>
      </dialog>
    </div>
  );
}

/** Shop clock, whether we are open, and what is waiting. Ticks from the server's time, so a wrong tablet clock does not matter. */
function StatusBar({ counts, now, hours }: Pick<Props, "counts" | "now" | "hours">) {
  const start = Date.parse(`${now.date}T00:00:00Z`) + now.min * 60_000;
  const [t, setT] = useState(start);
  useEffect(() => {
    const drift = start - Date.now();
    const i = setInterval(() => setT(Date.now() + drift), 10_000);
    return () => clearInterval(i);
  }, [start]);
  const d = new Date(t), min = d.getUTCHours() * 60 + d.getUTCMinutes(), h = hours[d.getUTCDay()];
  const open = !h.closed && min >= h.open && min < h.close;
  const state = open ? `Open until ${clock(h.close)}` : !h.closed && min < h.open ? `Opens at ${clock(h.open)}` : "Closed";
  const jobs = ([["orders", "to send", "/admin/orders"], ["bookings", "to confirm", "/admin/bookings?view=list&status=pending"], ["messages", "to answer", "/admin/messages"], ["reviews", "to check", "/admin/reviews"]] as const).filter(([k]) => counts[k] > 0);
  const one = { orders: "order", bookings: "booking", messages: "message", reviews: "review" };
  return (
    <footer className="night fixed right-0 bottom-0 left-20 z-30 flex h-(--foot) items-center gap-5 border-t border-line bg-paper px-4 text-xs text-soft max-lg:hidden print:hidden">
      <span className="flex items-center gap-2 text-ink"><i aria-hidden className={cx("size-2 rounded-full", open ? "bg-good" : "bg-soft")} />{state}</span>
      {jobs.map(([k, what, href]) => <Link key={k} href={href} className="tabular-nums hover:text-ink">{counts[k]} {counts[k] === 1 ? one[k] : `${one[k]}s`} {what}</Link>)}
      {!jobs.length && <span>Nothing is waiting</span>}
      <span className="ml-auto">Press ? for shortcuts</span>
      <time className="text-ink tabular-nums">{clock(min)}</time>
    </footer>
  );
}
