"use client";

import { useActionState } from "react";
import { FormError, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
import { resetPassword } from "../actions";

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPassword, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <TextField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="At least 8 characters, with a letter and a number."
        autoFocus
        required
      />
      <TextField
        label="Confirm new password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirm}
        required
      />
      <SubmitButton pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}
