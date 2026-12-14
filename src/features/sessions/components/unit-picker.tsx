"use client";

import type { Unit } from "../weight";

/**
 * KG / LB switch: two large toggle buttons and a hidden field that carries the value.
 * (Radio buttons were avoided on purpose: a form reset after saving un-checks them while the screen still shows
 * the old choice, so the wrong unit could be submitted.)
 */
export function UnitPicker({
  name = "unit",
  value,
  onChange,
}: {
  name?: string;
  value: Unit;
  onChange: (u: Unit) => void;
}) {
  return (
    <div role="group" aria-label="Weight unit" className="flex gap-2">
      <input type="hidden" name={name} value={value} />
      {(["kg", "lb"] as const).map((u) => (
        <button
          key={u}
          type="button"
          aria-pressed={value === u}
          onClick={() => onChange(u)}
          className={`flex h-12 min-w-16 flex-1 items-center justify-center rounded-sm border font-heading text-xl tracking-[0.08em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-titanium ${
            value === u
              ? "border-titanium bg-carbon-raised text-platinum"
              : "border-gunmetal text-steel hover:border-steel"
          }`}
        >
          {u}
        </button>
      ))}
    </div>
  );
}
