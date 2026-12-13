"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormError, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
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
      <TextField
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={v.email}
        error={state.fieldErrors?.email}
        hint="We email you a code to confirm the address is yours. Your email is never shown to other members."
        maxLength={254}
        required
      />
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
