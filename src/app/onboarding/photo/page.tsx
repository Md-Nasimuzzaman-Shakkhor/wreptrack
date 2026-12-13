import { Suspense } from "react";
import { AvatarForm } from "@/features/onboarding/components/avatar-form";
import { StepHeader } from "@/features/onboarding/components/step-header";
import { requireOnboardingProfile } from "@/lib/auth/session";

export const metadata = { title: "Your photo" };

async function Guard() {
  await requireOnboardingProfile();
  return <AvatarForm />;
}

export default function Page() {
  return (
    <>
      <StepHeader
        step={2}
        title="Your photo"
        intro="Optional. Help your gym friends recognise you. Faces are never required."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-sm bg-carbon-raised" />}>
        <Guard />
      </Suspense>
    </>
  );
}
