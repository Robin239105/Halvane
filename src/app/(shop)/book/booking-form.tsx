"use client";
import { bind, FormNote, Submit } from "@/components/site/forms";
import { Field, Input, Textarea } from "@/components/ui";
import { DEPT } from "@/content/departments";
import { DEPARTMENTS, type Service, type Staff } from "@/db/schema";
import { clock, cx, day, duration, money } from "@/lib/format";
import { useActionState, useEffect, useState } from "react";
import { book, getSlots } from "../actions";

const pick = (on: boolean) => cx("rounded-sm border text-left transition-colors", on ? "border-ink bg-ink text-white" : "border-ink/35 bg-white hover:border-ink");

export function BookingForm({ services, staff, days, initial, dept: startDept, user }: { services: Service[]; staff: Staff[]; days: { date: string; closed: boolean }[]; initial?: number; dept?: string; user: { name: string; email: string } | null }) {
  const [state, action] = useActionState(book, user ? { values: user } : {});
  const [serviceId, setService] = useState(initial);
  const service = services.find((s) => s.id === serviceId);
  const [dept, setDept] = useState(service?.department ?? DEPARTMENTS.find((d) => d === startDept) ?? "tailoring");
  const [staffId, setStaff] = useState(0);
  const [date, setDate] = useState(days.find((d) => !d.closed)?.date ?? "");
  const [slots, setSlots] = useState<number[] | null>(null);
  const [time, setTime] = useState<number | null>(null);
  useEffect(() => {
    if (!serviceId || !date) return;
    let live = true;
    setSlots(null); setTime(null);
    getSlots(serviceId, date, staffId || undefined).then((s) => live && setSlots(s), () => live && setSlots([]));
    return () => { live = false; };
  }, [serviceId, date, staffId, state]); // state: refresh after a slot was lost
  const team = staff.filter((s) => s.departments.includes(dept));
  return (
    <form action={action} className="shell grid grid-cols-[minmax(0,1fr)] gap-12 pb-24 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-12">
        <section aria-labelledby="b1"><h2 id="b1" className="display mb-5 text-3xl">What are we doing?</h2>
          <div className="mb-4 flex flex-wrap gap-x-5 border-b border-line">{DEPARTMENTS.map((d) => <button key={d} type="button" aria-pressed={d === dept} onClick={() => { setDept(d); setService(undefined); setStaff(0); setTime(null); }} className="-mb-px min-h-11 border-b-3 border-transparent font-semibold text-soft aria-pressed:border-lacquer aria-pressed:text-ink">{DEPT[d].name}</button>)}</div>
          <ul className="grid gap-2 sm:grid-cols-2">{services.filter((s) => s.department === dept).map((s) => <li key={s.id}><button type="button" aria-pressed={s.id === serviceId} onClick={() => setService(s.id)} className={cx(pick(s.id === serviceId), "flex h-full w-full justify-between gap-3 p-4")}><span><b>{s.name}</b><span className="block text-sm opacity-80">{duration(s.durationMin)}</span></span><span className="font-semibold">{money(s.priceCents)}</span></button></li>)}</ul>
        </section>
        {service && <>
          <section aria-labelledby="b2"><h2 id="b2" className="display mb-5 text-3xl">Who with?</h2>
            <div className="flex flex-wrap gap-2">{[{ id: 0, name: "Anyone free", title: "Most times to choose from" }, ...team].map((p) => <button key={p.id} type="button" aria-pressed={p.id === staffId} onClick={() => setStaff(p.id)} className={cx(pick(p.id === staffId), "px-4 py-2.5")}><b>{p.name}</b><span className="block text-sm opacity-80">{p.title}</span></button>)}</div>
          </section>
          <section aria-labelledby="b3"><h2 id="b3" className="display mb-5 text-3xl">When?</h2>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">{days.map((d) => { const [w, md] = [day(d.date, { weekday: "short" }), day(d.date, { month: "short", day: "numeric" })]; return <button key={d.date} type="button" disabled={d.closed} aria-pressed={d.date === date} aria-label={`${day(d.date, { weekday: "long", month: "long", day: "numeric" })}${d.closed ? ", closed" : ""}`} onClick={() => setDate(d.date)} className={cx(pick(d.date === date), "w-19 shrink-0 py-2.5 text-center! disabled:border-line disabled:bg-transparent disabled:text-soft")}><b className="block">{w}</b><span className="text-sm">{d.closed ? "Closed" : md}</span></button>; })}</div>
            <div className="mt-5 min-h-28" aria-live="polite">
              {!slots ? <p className="text-soft">Checking the diary</p> : slots.length === 0 ? <p className="text-soft">{day(date)} is full. Try the day after{staffId ? ", or choose anyone free" : ""}.</p> :
                <div className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">{slots.map((t) => <button key={t} type="button" aria-pressed={t === time} onClick={() => setTime(t)} className={cx(pick(t === time), "h-11 text-center! font-semibold tabular-nums")}>{clock(t)}</button>)}</div>}
            </div>
          </section>
          <section aria-labelledby="b4"><h2 id="b4" className="display mb-5 text-3xl">Your details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" id="name" error={state.errors?.name}><Input required autoComplete="name" {...bind(state, "name")} /></Field>
              <Field label="Phone" id="phone" error={state.errors?.phone}><Input required type="tel" autoComplete="tel" {...bind(state, "phone")} /></Field>
              <Field label="Email" id="email" error={state.errors?.email} className="sm:col-span-2"><Input required type="email" autoComplete="email" {...bind(state, "email")} /></Field>
              <Field label="Anything we should know? (optional)" id="note" className="sm:col-span-2"><Textarea maxLength={500} placeholder="The piece you want altered, or what you need clothes for" {...bind(state, "note")} /></Field>
            </div>
          </section></>}
      </div>
      <aside className="on-dark self-start rounded-sm bg-ink p-6 text-white lg:sticky lg:top-24" aria-label="Your visit">
        <h2 className="display text-2xl">Your visit</h2>
        {service ? <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 [&>dd]:text-right [&>dd]:font-semibold [&>dt]:text-white/75"><dt>Service</dt><dd>{service.name}</dd><dt>With</dt><dd>{team.find((t) => t.id === staffId)?.name ?? "Anyone free"}</dd><dt>Day</dt><dd>{date ? day(date) : "Pick a day"}</dd><dt>Time</dt><dd>{time === null ? "Pick a time" : `${clock(time)} to ${clock(time + service.durationMin)}`}</dd><dt>Pay in shop</dt><dd>{money(service.priceCents)}</dd></dl> : <p className="mt-3 text-white/80">Choose a service to see free times.</p>}
        <input type="hidden" name="serviceId" value={serviceId ?? ""} /><input type="hidden" name="staffId" value={staffId} /><input type="hidden" name="date" value={date} /><input type="hidden" name="startMin" value={time ?? ""} />
        {state.message && <p role="alert" className="mt-5 font-semibold text-dusk">{state.message}</p>}
        <Submit variant="white" size="lg" className="mt-6 w-full" disabled={!service || time === null} pending="Booking">Book it</Submit>
        <FormNote state={{}} />
      </aside>
    </form>
  );
}
