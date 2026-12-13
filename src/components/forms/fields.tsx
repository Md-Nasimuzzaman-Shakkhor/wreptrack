"use client";

import { useFormStatus } from "react-dom";
import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { COUNTRIES, DEFAULT_COUNTRY } from "@/lib/phone";
import { cn } from "@/lib/utils";

export type FormState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};
export const initialFormState: FormState = { ok: false };

const inputClass =
  "h-12 w-full rounded-sm border border-gunmetal bg-obsidian px-3 text-base text-platinum placeholder:text-steel/70 transition-colors hover:border-steel focus-visible:border-titanium focus-visible:outline-none aria-[invalid=true]:border-platinum";

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: (a: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block label-caps">
        {label}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error ? (
        <p id={`${id}-err`} role="alert" className="flex items-start gap-1.5 text-sm text-platinum">
          <span aria-hidden className="mt-0.5 font-heading text-base leading-none">
            ▲
          </span>
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-steel">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  name,
  error,
  hint,
  className,
  ...rest
}: { label: string; name: string; error?: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} error={error} hint={hint}>
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          name={name}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn(inputClass, className)}
          {...rest}
        />
      )}
    </Field>
  );
}

/** Country selector + national number. Defaults to Bangladesh (+880). */
export function PhoneField({
  error,
  defaultCountry = DEFAULT_COUNTRY,
  defaultValue,
}: {
  error?: string;
  defaultCountry?: string;
  defaultValue?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={`${id}-phone`} className="block label-caps">
        Phone number
      </label>
      <div className="flex gap-2">
        <select
          name="country"
          defaultValue={defaultCountry}
          aria-label="Country code"
          className={cn(inputClass, "w-[7.5rem] shrink-0 px-2")}
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} +{c.dial}
            </option>
          ))}
        </select>
        <input
          id={`${id}-phone`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="01712 345678"
          defaultValue={defaultValue}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
          className={inputClass}
        />
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="flex items-start gap-1.5 text-sm text-platinum">
          <span aria-hidden className="mt-0.5 font-heading text-base leading-none">
            ▲
          </span>
          {error}
        </p>
      )}
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
    >
      <span aria-hidden className="mr-2 font-heading">
        ▲
      </span>
      {message}
    </p>
  );
}

export function SubmitButton({
  children,
  pendingLabel = "Working…",
  className,
}: {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      aria-busy={pending}
      className={cn("w-full", className)}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}
