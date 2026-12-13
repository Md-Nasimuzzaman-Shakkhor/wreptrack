"use client";

import { useActionState } from "react";
import { FormError, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
import { setPasswordAndIdentity } from "../actions";

export function PasswordForm({ needsUsername }: { needsUsername: boolean }) {
  const [state, action] = useActionState(setPasswordAndIdentity, initialFormState);
  const askUsername = needsUsername || state.values?.needsUsername === "1";
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      {askUsername && (
        <TextField
          label="Username"
          name="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          error={state.fieldErrors?.username}
          hint="Pick a username. Letters, numbers, underscore."
          required
        />
      )}
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="At least 8 characters, with a letter and a number."
        required
      />
      <TextField
        label="Confirm password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirm}
        required
      />
      <SubmitButton pendingLabel="Securing account…">Continue</SubmitButton>
    </form>
  );
}
