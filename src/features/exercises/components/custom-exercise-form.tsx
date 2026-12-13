"use client";

import { useActionState } from "react";
import {
  Field,
  FormError,
  SubmitButton,
  TextField,
  initialFormState,
  type FormState,
} from "@/components/forms/fields";
import { EQUIPMENT_LABEL, EQUIPMENT_LIST, MUSCLE_GROUPS, MUSCLE_LABEL } from "@/content/exercise-catalog";

const selectClass =
  "h-12 w-full rounded-sm border border-gunmetal bg-obsidian px-3 text-base text-platinum hover:border-steel focus-visible:border-titanium focus-visible:outline-none aria-[invalid=true]:border-platinum";
const areaClass =
  "min-h-24 w-full rounded-sm border border-gunmetal bg-obsidian px-3 py-2 text-base text-platinum placeholder:text-steel/70 hover:border-steel focus-visible:border-titanium focus-visible:outline-none aria-[invalid=true]:border-platinum";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

/** Create form (all fields) or edit form (name + description only; the rest is locked once created). */
export function CustomExerciseForm({
  action,
  mode,
  exerciseId,
  initial,
}: {
  action: Action;
  mode: "create" | "edit";
  exerciseId?: string;
  initial?: { name: string; description: string };
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const v = state.values ?? {};
  const name = v.name ?? initial?.name ?? "";
  const description = v.description ?? initial?.description ?? "";
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {exerciseId && <input type="hidden" name="exerciseId" value={exerciseId} />}
      <FormError message={state.error} />
      <TextField
        label="Exercise name"
        name="name"
        key={`n-${name}`}
        defaultValue={name}
        error={state.fieldErrors?.name}
        maxLength={60}
        required
        autoComplete="off"
        placeholder="e.g. Landmine Press"
      />
      {mode === "create" && (
        <>
          <Field label="Muscle group" error={state.fieldErrors?.muscle}>
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                name="muscle"
                key={`m-${v.muscle ?? ""}`}
                defaultValue={v.muscle ?? ""}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={selectClass}
                required
              >
                <option value="" disabled>
                  Choose…
                </option>
                {MUSCLE_GROUPS.map((m) => (
                  <option key={m} value={m}>
                    {MUSCLE_LABEL[m]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field
            label="Equipment"
            error={state.fieldErrors?.equipment}
            hint="Decides what weight you enter: total on the bar, one dumbbell, the machine stack, or added load."
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                name="equipment"
                key={`e-${v.equipment ?? ""}`}
                defaultValue={v.equipment ?? ""}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={selectClass}
                required
              >
                <option value="" disabled>
                  Choose…
                </option>
                {EQUIPMENT_LIST.map((e) => (
                  <option key={e} value={e}>
                    {EQUIPMENT_LABEL[e]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-platinum">
            <input
              type="checkbox"
              name="assisted"
              key={`a-${v.assisted ?? ""}`}
              defaultChecked={v.assisted === "on"}
              className="mt-1 size-5 accent-[#C8CDD3]"
            />
            <span>
              This is an <strong>assisted</strong> exercise (the machine helps you, so a lower number means
              stronger).
            </span>
          </label>
        </>
      )}
      <Field
        label="Note (optional)"
        error={state.fieldErrors?.description}
        hint="How you do it. Up to 300 characters."
      >
        {({ id, describedBy, invalid }) => (
          <textarea
            id={id}
            name="description"
            key={`d-${description}`}
            defaultValue={description}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            maxLength={300}
            className={areaClass}
          />
        )}
      </Field>
      <SubmitButton pendingLabel="Saving…">
        {mode === "create" ? "Save exercise" : "Save changes"}
      </SubmitButton>
      {mode === "edit" && state.ok && !state.error && (
        <p role="status" className="text-sm text-titanium">
          ✓ Saved
        </p>
      )}
    </form>
  );
}
