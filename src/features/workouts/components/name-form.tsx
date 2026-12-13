"use client";

import { useActionState } from "react";
import {
  FormError,
  SubmitButton,
  TextField,
  initialFormState,
  type FormState,
} from "@/components/forms/fields";

/** One text field + save button wired to a server action. Used for creating and renaming routines and days. */
export function NameForm({
  action,
  hidden,
  defaultValue,
  label,
  submitLabel,
  pendingLabel = "Saving…",
  placeholder,
  children,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  hidden?: Record<string, string>;
  defaultValue?: string;
  label: string;
  submitLabel: string;
  pendingLabel?: string;
  placeholder?: string;
  children?: React.ReactNode;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const value = state.values?.name ?? defaultValue ?? "";
  return (
    <form action={formAction} className="space-y-3" noValidate>
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <FormError message={state.error} />
      <TextField
        label={label}
        name="name"
        key={value}
        defaultValue={value}
        placeholder={placeholder}
        error={state.fieldErrors?.name}
        maxLength={40}
        required
        autoComplete="off"
      />
      {children}
      <SubmitButton pendingLabel={pendingLabel}>{submitLabel}</SubmitButton>
      {state.ok && !state.error && (
        <p role="status" className="text-sm text-titanium">
          ✓ Saved
        </p>
      )}
    </form>
  );
}
