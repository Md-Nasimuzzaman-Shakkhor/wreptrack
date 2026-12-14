"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormError, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
import { login } from "../actions";

export function LoginForm() {
  const [state, action] = useActionState(login, initialFormState);
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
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
        maxLength={254}
        required
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        required
      />
      <SubmitButton pendingLabel="Signing in…">Log in</SubmitButton>
      <p className="text-center text-sm">
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center text-titanium underline underline-offset-4 hover:text-platinum"
        >
          Forgot password?
        </Link>
      </p>
      <p className="text-center text-sm text-steel">
        New here?{" "}
        <Link href="/register" className="text-titanium underline underline-offset-4 hover:text-platinum">
          Create an account
        </Link>
      </p>
    </form>
  );
}
