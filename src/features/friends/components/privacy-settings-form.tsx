"use client";

import { useActionState } from "react";
import { FormError, SubmitButton, initialFormState } from "@/components/forms/fields";
import { savePrivacy } from "../actions";
import { VISIBILITY_WORD, type Visibility } from "../logic";

const select =
  "h-12 w-full rounded-sm border border-gunmetal bg-obsidian px-3 text-base text-platinum hover:border-steel focus-visible:border-titanium focus-visible:outline-none";

export type PrivacyValues = {
  profile: Visibility;
  activity: Visibility;
  weights: Visibility;
  charts: Visibility;
  gymDiscoverable: boolean;
};

function Level({
  name,
  label,
  help,
  value,
}: {
  name: string;
  label: string;
  help: string;
  value: Visibility;
}) {
  const id = `p-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-platinum">
        {label}
      </label>
      <select id={id} name={name} defaultValue={value} className={select} aria-describedby={`${id}-help`}>
        {(Object.keys(VISIBILITY_WORD) as Visibility[]).map((k) => (
          <option key={k} value={k}>
            {VISIBILITY_WORD[k]}
          </option>
        ))}
      </select>
      <p id={`${id}-help`} className="text-xs leading-relaxed text-steel">
        {help}
      </p>
    </div>
  );
}

export function PrivacySettingsForm({ values }: { values: PrivacyValues }) {
  const [state, action] = useActionState(savePrivacy, initialFormState);
  return (
    <form action={action} className="space-y-6">
      <FormError message={state.error} />
      {state.ok && (
        <p
          role="status"
          className="rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
        >
          <span aria-hidden className="mr-2 font-heading">
            ✓
          </span>
          Saved. The change applies straight away.
        </p>
      )}
      <Level
        name="profileVisibility"
        label="Who sees my profile details"
        help="Your gym, weekly goal and join date. Your name and @username can always be found by search."
        value={values.profile}
      />
      <Level
        name="activityVisibility"
        label="Who sees that I trained"
        help="Appears as “Your name — Back + Biceps — completed today” and counts you in friends' weekly rankings (with your weekly goal, so the percentage makes sense). Never shows weights."
        value={values.activity}
      />
      <Level
        name="weightsVisibility"
        label="Who sees my weights"
        help="Needed for comparing lifts. Your custom exercises are never shared, whatever you choose."
        value={values.weights}
      />
      <Level
        name="chartsVisibility"
        label="Who sees my progress charts"
        help="Charts also need weight sharing to be on. A chart shows the dates you trained that exercise."
        value={values.charts}
      />
      <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-sm border border-gunmetal bg-carbon p-3 hover:border-steel has-[:checked]:border-titanium">
        <input
          type="checkbox"
          name="gymDiscoverable"
          defaultChecked={values.gymDiscoverable}
          className="mt-1 size-5 shrink-0 accent-[#c8cdd3]"
        />
        <span>
          <span className="block text-sm font-semibold text-platinum">Let members of my gym find me</span>
          <span className="block text-xs leading-relaxed text-steel">
            People at your gym see you under “People at your gym” on the Friends page.
          </span>
        </span>
      </label>
      <SubmitButton pendingLabel="Saving…">Save privacy settings</SubmitButton>
    </form>
  );
}
