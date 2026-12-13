"use client";

import { useActionState } from "react";
import {
  FormError,
  SubmitButton,
  TextField,
  initialFormState,
  type FormState,
} from "@/components/forms/fields";
import { requestGym } from "../actions";

export function RequestGymForm({
  action: submit = requestGym,
}: {
  action?: (prev: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [state, action] = useActionState(submit, initialFormState);
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <TextField
        label="Gym name"
        name="name"
        defaultValue={v.name}
        error={state.fieldErrors?.name}
        maxLength={80}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="City"
          name="city"
          defaultValue={v.city}
          error={state.fieldErrors?.city}
          maxLength={60}
          required
        />
        <TextField label="Area (optional)" name="area" defaultValue={v.area} maxLength={60} />
      </div>
      <TextField
        label="Address or landmark (optional)"
        name="location"
        defaultValue={v.location}
        maxLength={160}
      />
      <SubmitButton pendingLabel="Submitting…">Submit gym &amp; join it</SubmitButton>
    </form>
  );
}
