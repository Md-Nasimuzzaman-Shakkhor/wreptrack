"use client";

import { useActionState } from "react";
import { FormError, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
import { deleteAccount } from "../actions";

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccount, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <TextField
        label="Your password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        required
      />
      <TextField
        label="Type DELETE to confirm"
        name="confirm"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        error={state.fieldErrors?.confirm}
        required
      />
      <SubmitButton pendingLabel="Deleting…" className="h-14">
        Delete my account forever
      </SubmitButton>
    </form>
  );
}
