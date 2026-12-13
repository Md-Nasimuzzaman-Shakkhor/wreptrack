"use client";

import { useActionState } from "react";
import { FormError, SubmitButton, initialFormState } from "@/components/forms/fields";
import { finishOnboarding } from "../actions";

const selectClass =
  "h-12 w-full rounded-sm border border-gunmetal bg-obsidian px-3 text-base text-platinum hover:border-steel focus-visible:border-titanium focus-visible:outline-none";

function Level({
  name,
  label,
  help,
  defaultValue,
}: {
  name: string;
  label: string;
  help: string;
  defaultValue: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block label-caps">
        {label}
      </label>
      <select id={name} name={name} defaultValue={defaultValue} className={selectClass}>
        <option value="private">Only me</option>
        <option value="friends">My friends</option>
        <option value="public">Everyone on WRepTrack</option>
      </select>
      <p className="text-xs text-steel">{help}</p>
    </div>
  );
}

function Toggle({ name, label, help }: { name: string; label: string; help: string }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-sm border border-gunmetal bg-carbon p-3 hover:border-steel has-[:checked]:border-titanium">
      <input type="checkbox" name={name} className="mt-1 size-5 shrink-0 accent-[#c8cdd3]" />
      <span>
        <span className="block text-sm font-semibold text-platinum">{label}</span>
        <span className="block text-xs leading-relaxed text-steel">{help}</span>
      </span>
    </label>
  );
}

export function PrivacyForm() {
  const [state, action] = useActionState(finishOnboarding, initialFormState);
  return (
    <form action={action} className="space-y-6">
      <FormError message={state.error} />
      <Level
        name="activityVisibility"
        label="Who sees that I trained"
        help="Example: “Rahim — Back + Biceps — completed today.”"
        defaultValue="friends"
      />
      <Level
        name="weightsVisibility"
        label="Who sees my exercise weights"
        help="Friends never see your weights unless you choose to share them."
        defaultValue="private"
      />
      <Level
        name="chartsVisibility"
        label="Who sees my progress charts"
        help="You can change this any time in Profile."
        defaultValue="private"
      />
      <div className="space-y-3">
        <Toggle
          name="gymDiscoverable"
          label="Let members of my gym find me"
          help="Others at your gym can discover your username."
        />
        <Toggle
          name="phoneDiscoverable"
          label="Let people find me by my exact phone number"
          help="Your number is never shown, only matched. Off by default."
        />
      </div>
      <SubmitButton pendingLabel="Finishing…">Finish &amp; enter WRepTrack</SubmitButton>
    </form>
  );
}
