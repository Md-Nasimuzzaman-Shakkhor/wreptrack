"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { FormError, SubmitButton, TextField, initialFormState } from "@/components/forms/fields";
import { resendOtp, resendResetCode, verifyOtp, verifyResetCode } from "../actions";

const COOLDOWN = 60;

export function VerifyForm({
  maskedEmail,
  mode = "signup",
}: {
  maskedEmail: string;
  mode?: "signup" | "reset";
}) {
  const reset = mode === "reset";
  const [state, action] = useActionState(reset ? verifyResetCode : verifyOtp, initialFormState);
  const [seconds, setSeconds] = useState(COOLDOWN);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-steel">
        {reset ? "If an account exists for " : "Enter the code we emailed to "}
        <span className="font-semibold text-titanium">{maskedEmail}</span>
        {reset ? ", we sent a code. Enter it below." : "."} It can take a minute; check spam or promotions
        too.
      </p>
      <form action={action} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <TextField
          label="Verification code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={8}
          placeholder="••••••"
          className="text-center font-numeric text-3xl tracking-[0.5em]"
          error={state.fieldErrors?.code}
          autoFocus
          required
        />
        <SubmitButton pendingLabel="Checking…">Verify</SubmitButton>
      </form>
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          disabled={seconds > 0 || pending}
          onClick={() =>
            startTransition(async () => {
              const res = await (reset ? resendResetCode() : resendOtp());
              setResendMsg(res.error ?? "New code sent.");
              if (!res.error) setSeconds(COOLDOWN);
            })
          }
          className="min-h-11 text-titanium underline underline-offset-4 hover:text-platinum disabled:text-steel disabled:no-underline"
        >
          {seconds > 0 ? `Resend code in ${seconds}s` : "Resend code"}
        </button>
        <a
          href={reset ? "/forgot-password" : "/register"}
          className="min-h-11 content-center text-steel underline underline-offset-4 hover:text-platinum"
        >
          Wrong email?
        </a>
      </div>
      {resendMsg && (
        <p role="status" className="text-xs text-steel">
          {resendMsg}
        </p>
      )}
    </div>
  );
}
