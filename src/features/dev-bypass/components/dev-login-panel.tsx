"use client";
// DEV-BYPASS — temporary testing aid (see guard.ts for how to remove it).

import { useActionState } from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, initialFormState } from "@/components/forms/fields";
import { devLogin } from "../actions";

export function DevLoginPanel({ needsKey = false }: { needsKey?: boolean }) {
  const [state, action, pending] = useActionState(devLogin, initialFormState);
  if (needsKey) {
    return (
      <div className="space-y-2 rounded-sm border border-dashed border-titanium p-4">
        <p className="flex items-center gap-2 label-caps text-titanium">
          <FlaskConical className="size-4" aria-hidden /> Dev login · setup needed
        </p>
        <p className="text-sm leading-relaxed text-steel">
          Add your Supabase <span className="text-platinum">secret key</span> to{" "}
          <code className="text-platinum">.env.local</code> as{" "}
          <code className="text-platinum">SUPABASE_SERVICE_ROLE_KEY=…</code>, then restart{" "}
          <code className="text-platinum">npm run dev</code>. The Dev tester buttons appear here.
        </p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3 rounded-sm border border-dashed border-titanium p-4">
      <p className="flex items-center gap-2 label-caps text-titanium">
        <FlaskConical className="size-4" aria-hidden /> Test phase only · this computer only
      </p>
      <FormError message={state.error} />
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
        <Button type="submit" name="who" value="1" variant="outline" size="md" disabled={pending}>
          Dev tester 1
        </Button>
        <Button type="submit" name="who" value="2" variant="outline" size="md" disabled={pending}>
          Dev tester 2
        </Button>
      </div>
      <p className="text-xs leading-relaxed text-steel">
        Skips the email code. Creates or reuses a flagged test account and signs you in.
      </p>
    </form>
  );
}
