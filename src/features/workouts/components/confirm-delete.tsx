"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Two-step delete: the first tap asks, the second tap does it. Nothing is deleted by a stray tap. */
export function ConfirmDelete({
  action,
  hidden,
  label,
  warning,
  compact = false,
  confirmLabel = "Yes, delete",
  keepLabel = "Keep it",
}: {
  action: (fd: FormData) => Promise<void>;
  hidden: Record<string, string>;
  label: string;
  warning: string;
  compact?: boolean;
  confirmLabel?: string;
  keepLabel?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button
        type="button"
        variant="outline"
        size={compact ? "icon" : "md"}
        onClick={() => setAsking(true)}
        aria-label={compact ? label : undefined}
        className={compact ? undefined : "w-full"}
      >
        <Trash2 aria-hidden /> {compact ? null : label}
      </Button>
    );
  }
  return (
    <form
      action={action}
      className="space-y-2 rounded-sm border border-titanium bg-carbon-raised p-3"
      role="alertdialog"
      aria-label={label}
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <p className="text-sm text-platinum">{warning}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" onClick={() => setAsking(false)}>
          {keepLabel}
        </Button>
        <Button type="submit">{confirmLabel}</Button>
      </div>
    </form>
  );
}
