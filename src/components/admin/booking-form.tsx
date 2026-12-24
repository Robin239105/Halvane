"use client";
import { createBooking, findSlots, moveBooking } from "@/app/admin/_actions/bookings";
import { clock, cx, duration } from "@/lib/format";
import { useEffect, useState, type ReactNode } from "react";
import { formSurface, FormSection } from "./bits";
import { ActionForm, SaveBar, SelectField, SubmitButton, TextArea, TextField } from "./form";

type Service = { id: number; name: string; department: string; durationMin: number };
type Person = { id: number; name: string; departments: string[] };
type Start = { serviceId?: number; staffId?: number; date: string; startMin?: number };

/** Service, person, day and time, with the free times for that mix as shortcuts. */
function When({ services, staff, start, today, ignore, fixedService }: { services: Service[]; staff: Person[]; start: Start; today: string; ignore?: number; fixedService?: boolean }) {
  const [serviceId, setService] = useState(start.serviceId ? String(start.serviceId) : "");
  const [staffId, setStaff] = useState(start.staffId ? String(start.staffId) : "");
  const [date, setDate] = useState(start.date);
  const [time, setTime] = useState(start.startMin === undefined ? "" : clock(start.startMin));
  const [slots, setSlots] = useState<number[] | null>(null);
  const service = services.find((s) => String(s.id) === serviceId);
  const team = staff.filter((p) => !service || p.departments.includes(service.department));

  useEffect(() => {
    if (!serviceId || !date) return;
    let live = true;
    setSlots(null);
    findSlots({ serviceId: Number(serviceId), staffId: staffId ? Number(staffId) : undefined, date, ignore }).then((s) => { if (live) setSlots(s); }, () => { if (live) setSlots([]); });
    return () => { live = false; };
  }, [serviceId, staffId, date, ignore]);

  return (
    <>
      {fixedService ? <input type="hidden" name="serviceId" value={serviceId} /> : (
        <SelectField label="Service" name="serviceId" value={serviceId} options={[["", "Pick a service"], ...services.map((s) => [s.id, `${s.name}, ${duration(s.durationMin)}`] as const)]}
          onChange={(e) => { setService(e.target.value); const next = services.find((s) => String(s.id) === e.target.value); if (next && !staff.find((p) => String(p.id) === staffId)?.departments.includes(next.department)) setStaff(""); }} />
      )}
      <div className="@container"><div className="grid grid-cols-2 gap-5 *:first:col-span-2 @lg:grid-cols-3 @lg:*:first:col-span-1">
        <SelectField label="With" name="staffId" value={staffId} onChange={(e) => setStaff(e.target.value)} options={[["", "Anyone free"], ...team.map((p) => [p.id, p.name] as const)]} />
        <TextField label="Day" name="date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
        <TextField label="Start time" name="startMin" type="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} />
      </div></div>
      {serviceId && date && (
        <div aria-live="polite">
          <p className="mb-2 text-sm font-semibold">Free times</p>
          {slots === null ? <p className="text-sm text-soft">Checking the calendar</p> : slots.length === 0 ? <p className="text-sm text-soft">Nothing free on this day. Try another day or person.</p> : (
            <div className="flex flex-wrap gap-1.5">
              {slots.map((s) => <button key={s} type="button" aria-pressed={time === clock(s)} onClick={() => setTime(clock(s))} className={cx("h-9 rounded-sm border px-3 text-sm font-medium tabular-nums", time === clock(s) ? "border-lacquer bg-lacquer text-white" : "border-line hover:border-ink")}>{clock(s)}</button>)}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export function NewBookingForm(p: { services: Service[]; staff: Person[]; start: Start; today: string }) {
  return (
    <ActionForm action={createBooking}>
      <div className={formSurface}>
        <FormSection title="When" note="For walk-ins, type the start time yourself. It only has to fit opening hours and someone free."><When {...p} /></FormSection>
        <FormSection title="Customer" note="Booked by staff, so it is confirmed straight away.">
          <TextField label="Name" name="name" maxLength={120} autoComplete="off" required />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Phone" name="phone" type="tel" maxLength={40} autoComplete="off" />
            <TextField label="Email" name="email" type="email" maxLength={200} autoComplete="off" hint="Optional for walk-ins." />
          </div>
          <TextArea label="Note" name="note" maxLength={1000} />
        </FormSection>
      </div>
      <SaveBar label="Save booking" cancelHref="/admin/bookings" />
    </ActionForm>
  );
}

export function MoveBookingForm({ id, ...p }: { id: number; services: Service[]; staff: Person[]; start: Start; today: string; children?: ReactNode }) {
  return (
    <ActionForm action={moveBooking} className="grid gap-5">
      <input type="hidden" name="id" value={id} />
      <When {...p} ignore={id} fixedService />
      <div><SubmitButton pendingLabel="Moving">Move booking</SubmitButton></div>
    </ActionForm>
  );
}
