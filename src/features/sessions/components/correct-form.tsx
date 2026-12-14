"use client";

import { useActionState, useState } from "react";
import { FormError, SubmitButton } from "@/components/forms/fields";
import { correctWeight, type CorrectState } from "../actions";
import type { Unit } from "../weight";
import { UnitPicker } from "./unit-picker";

/** Exact correction of a saved weight (may be lower). For typos only; normal saves keep the best weight. */
export function CorrectForm({ recordId, weight, unit }: { recordId: string; weight: number; unit: Unit }) {
  const [state, action] = useActionState(correctWeight, { ok: false } as CorrectState);
  const [value, setValue] = useState(String(weight));
  const [u, setU] = useState<Unit>(unit);
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="recordId" value={recordId} />
      <label htmlFor="correct-weight" className="label-caps">
        Correct weight
      </label>
      <input
        id="correct-weight"
        name="weight"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-14 w-full rounded-sm border border-gunmetal bg-obsidian px-4 text-center font-numeric text-4xl text-platinum hover:border-steel focus-visible:border-titanium focus-visible:outline-none"
      />
      <UnitPicker value={u} onChange={setU} />
      <FormError message={state.error} />
      {state.ok && state.message && (
        <p role="status" className="text-sm text-platinum">
          ✓ {state.message}
        </p>
      )}
      <SubmitButton pendingLabel="Saving…">Correct it</SubmitButton>
    </form>
  );
}
