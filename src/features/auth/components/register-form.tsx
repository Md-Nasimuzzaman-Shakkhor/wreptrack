"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormError, PhoneField, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
import { startRegistration } from "../actions";

export function RegisterForm() {
  const [state, action] = useActionState(startRegistration, initialFormState);
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <TextField
        label="Your name"
        name="displayName"
        autoComplete="name"
        defaultValue={v.displayName}
        error={state.fieldErrors?.displayName}
        maxLength={40}
        required
      />
      <TextField
        label="Username"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={v.username}
        error={state.fieldErrors?.username}
        hint="Friends find you by this. Letters, numbers, underscore."
        maxLength={20}
        required
      />
      <PhoneField error={state.fieldErrors?.phone} defaultCountry={v.country} defaultValue={v.phone} />
      <p className="text-xs leading-relaxed text-steel">
        We text you a 6-digit code to confirm the number is yours. Your number is never shown to other
        members.
      </p>
      <SubmitButton pendingLabel="Sending code…">Send code</SubmitButton>
      <p className="text-center text-sm text-steel">
        Already a member?{" "}
        <Link href="/login" className="text-titanium underline underline-offset-4 hover:text-platinum">
          Log in
        </Link>
      </p>
    </form>
  );
}
