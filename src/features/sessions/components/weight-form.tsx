"use client";

import { useActionState, useState } from "react";
import { FormError, SubmitButton } from "@/components/forms/fields";
import { saveWeight, type SaveResult, type SaveState } from "../actions";
import { formatDay, formatWeight, type Unit } from "../weight";
import { UnitPicker } from "./unit-picker";

function Outcome({ r }: { r: SaveResult }) {
  const headline =
    r.kind === "kept"
      ? `KEPT YOUR BEST · ${formatWeight(r.weight, r.unit)}`
      : `SAVED · ${formatWeight(r.weight, r.unit)}`;
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-2 rounded-sm border border-titanium bg-carbon-raised p-4"
    >
      <p className="font-numeric text-3xl leading-none text-platinum">{headline}</p>
      {r.kind === "kept" && (
        <p className="text-sm text-steel">
          You entered {formatWeight(r.enteredWeight, r.enteredUnit)}, but a better weight is already saved for
          this workout. To lower it on purpose, use “Wrong number?” below.
        </p>
      )}
      {r.kind === "raised" && <p className="text-sm text-steel">New best for this workout.</p>}
      {r.change ? (
        <p className="text-base text-platinum">
          <span aria-hidden className="mr-1.5 font-heading text-xl">
            {r.change.symbol}
          </span>
          <span className="font-numeric text-2xl">{r.change.amount}</span>
          <span className="ml-2 text-sm text-steel">
            {r.change.text}
            {r.previous
              ? ` (last: ${formatWeight(r.previous.weight, r.previous.unit)} on ${formatDay(r.previous.sessionDate)})`
              : ""}
          </span>
        </p>
      ) : (
        <p className="text-sm text-steel">
          First time you log this exercise. Next time you will see the difference.
        </p>
      )}
    </div>
  );
}

export function WeightForm({
  sessionId,
  exerciseId,
  defaultUnit,
  saved,
}: {
  sessionId: string;
  exerciseId: string;
  defaultUnit: Unit;
  saved: { weight: number; unit: Unit } | null;
}) {
  const [weight, setWeight] = useState(saved ? String(saved.weight) : "");
  const [unit, setUnit] = useState<Unit>(saved?.unit ?? defaultUnit);
  const [state, action] = useActionState(
    async (prev: SaveState, formData: FormData) => {
      const next = await saveWeight(prev, formData);
      // after a save the box always shows what is actually stored (e.g. the kept, better weight)
      if (next.ok && next.result) {
        setWeight(String(next.result.weight));
        setUnit(next.result.unit);
      }
      return next;
    },
    { ok: false } as SaveState,
  );

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="exerciseId" value={exerciseId} />
      <div className="space-y-2">
        <label htmlFor="weight" className="label-caps">
          Today&apos;s highest weight
        </label>
        <input
          id="weight"
          name="weight"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="0"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          aria-invalid={state.error ? true : undefined}
          className="h-20 w-full rounded-sm border border-gunmetal bg-obsidian px-4 text-center font-numeric text-6xl text-platinum placeholder:text-gunmetal hover:border-steel focus-visible:border-titanium focus-visible:outline-none aria-[invalid=true]:border-platinum"
        />
      </div>
      <UnitPicker value={unit} onChange={setUnit} />
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Saving…" className="h-14">
        {saved || state.ok ? "Save again" : "Save weight"}
      </SubmitButton>
      {state.ok && state.result && <Outcome r={state.result} />}
    </form>
  );
}
