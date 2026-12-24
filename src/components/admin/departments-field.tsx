"use client";
import { DEPARTMENT, keysOf } from "@/app/admin/_lib/labels";
import type { Department } from "@/db/schema";
import { CheckField, useProblem } from "./form";

export function DepartmentsField({ value }: { value: Department[] }) {
  const error = useProblem("departments");
  return (
    <fieldset aria-describedby={error ? "departments-error" : undefined}>
      <legend className="mb-3 text-sm font-semibold">Departments</legend>
      <div className="flex flex-wrap gap-x-8 gap-y-3">{keysOf(DEPARTMENT).map((d) => <CheckField key={d} label={DEPARTMENT[d]} name="departments[]" value={d} defaultChecked={value.includes(d)} aria-invalid={!!error} />)}</div>
      {error && <p id="departments-error" className="mt-2 text-sm font-medium text-bad">{error}</p>}
    </fieldset>
  );
}
