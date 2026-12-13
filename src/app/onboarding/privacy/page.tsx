import { Suspense } from "react";
import { PrivacyForm } from "@/features/onboarding/components/privacy-form";
import { StepHeader } from "@/features/onboarding/components/step-header";
import { requireOnboardingProfile } from "@/lib/auth/session";

export const metadata = { title: "Your privacy" };

async function Guard() {
  await requireOnboardingProfile();
  return <PrivacyForm />;
}

export default function Page() {
  return (
    <>
      <StepHeader
        step={4}
        title="Your privacy"
        intro="You decide who sees what. You can change all of this later in Profile."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-sm bg-carbon-raised" />}>
        <Guard />
      </Suspense>
    </>
  );
}
