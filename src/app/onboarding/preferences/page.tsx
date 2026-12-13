import { Suspense } from "react";
import { PreferencesForm } from "@/features/onboarding/components/preferences-form";
import { StepHeader } from "@/features/onboarding/components/step-header";
import { requireOnboardingProfile } from "@/lib/auth/session";

export const metadata = { title: "Your goal" };

async function Guard() {
  await requireOnboardingProfile();
  return <PreferencesForm />;
}

export default function Page() {
  return (
    <>
      <StepHeader
        step={3}
        title="Your goal"
        intro="Choose a weekly target that fits your life. We measure consistency against your goal only."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-sm bg-carbon-raised" />}>
        <Guard />
      </Suspense>
    </>
  );
}
