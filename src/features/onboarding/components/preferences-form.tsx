"use client";

import { useActionState } from "react";
import { FormError, SubmitButton, initialFormState } from "@/components/forms/fields";
import { savePreferences } from "../actions";

function Choice({
  name,
  value,
  label,
  defaultChecked,
  sub,
}: {
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
  sub?: string;
}) {
  return (
    <label className="relative block cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <span className="flex min-h-14 flex-col items-center justify-center rounded-sm border border-gunmetal bg-carbon px-3 py-2 text-center transition-colors peer-checked:border-platinum peer-checked:bg-carbon-raised peer-focus-visible:outline-2 peer-focus-visible:outline-titanium hover:border-steel">
        <span className="font-numeric text-3xl text-platinum">{label}</span>
        {sub && <span className="label-caps text-[0.6rem]">{sub}</span>}
      </span>
    </label>
  );
}

export function PreferencesForm() {
  const [state, action] = useActionState(savePreferences, initialFormState);
  return (
    <form action={action} className="space-y-7">
      <FormError message={state.error} />
      <fieldset className="space-y-3">
        <legend className="mb-3 label-caps">Workouts per week</legend>
        <div className="grid grid-cols-7 gap-2">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <Choice
              key={n}
              name="weeklyTarget"
              value={String(n)}
              label={String(n)}
              defaultChecked={n === 4}
            />
          ))}
        </div>
        <p className="text-xs text-steel">Your goal, your pace. Rest is part of training.</p>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-3 label-caps">Weight unit</legend>
        <div className="grid grid-cols-2 gap-3">
          <Choice name="weightUnit" value="kg" label="KG" sub="Kilograms" defaultChecked />
          <Choice name="weightUnit" value="lb" label="LB" sub="Pounds" />
        </div>
      </fieldset>
      <SubmitButton pendingLabel="Saving…">Continue</SubmitButton>
    </form>
  );
}
