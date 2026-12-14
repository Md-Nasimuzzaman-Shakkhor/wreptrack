"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormError, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
import { requestPasswordReset } from "../actions";

export function ForgotForm() {
  const [state, action] = useActionState(requestPasswordReset, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <p className="text-sm leading-relaxed text-steel">
        Enter the email address you signed up with. We&apos;ll email you a code to choose a new password.
      </p>
      <FormError message={state.error} />
      <TextField
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        maxLength={254}
        autoFocus
        required
      />
      <SubmitButton pendingLabel="Sending…">Send code</SubmitButton>
      <p className="text-center text-sm">
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center text-steel underline underline-offset-4 hover:text-platinum"
        >
          Back to log in
        </Link>
      </p>
    </form>
  );
}
