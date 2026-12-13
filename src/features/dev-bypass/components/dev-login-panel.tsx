"use client";
// DEV-BYPASS — temporary testing aid (see guard.ts for how to remove it).

import { useActionState } from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, initialFormState } from "@/components/forms/fields";
import { devLogin } from "../actions";

export function DevLoginPanel() {
  const [state, action, pending] = useActionState(devLogin, initialFormState);
  return (
    <form action={action} className="space-y-3 rounded-sm border border-dashed border-titanium p-4">
      <p className="flex items-center gap-2 label-caps text-titanium">
        <FlaskConical className="size-4" aria-hidden /> Test phase only · this computer only
      </p>
      <FormError message={state.error} />
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" name="who" value="1" variant="outline" size="md" disabled={pending}>
          Dev tester 1
        </Button>
        <Button type="submit" name="who" value="2" variant="outline" size="md" disabled={pending}>
          Dev tester 2
        </Button>
      </div>
      <p className="text-xs leading-relaxed text-steel">
        Skips the SMS code. Creates or reuses a flagged test account and signs you in.
      </p>
    </form>
  );
}
