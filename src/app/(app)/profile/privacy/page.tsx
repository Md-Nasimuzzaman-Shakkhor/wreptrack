import { Suspense } from "react";
import { PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { PrivacySettingsForm, type PrivacyValues } from "@/features/friends/components/privacy-settings-form";
import { visibilitySchema } from "@/features/friends/schemas";
import { BackLink, Skeleton } from "@/features/workouts/components/shared";
import { requireOnboardedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Privacy" };

const level = (v: unknown) => {
  const r = visibilitySchema.safeParse(v);
  return r.success ? r.data : "private";
};

async function Form() {
  const profile = await requireOnboardedProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "profile_visibility, activity_visibility, weights_visibility, charts_visibility, gym_discoverable",
    )
    .eq("id", profile.id)
    .maybeSingle();
  if (error || !data)
    return (
      <p role="alert" className="steel-panel p-4 text-sm text-steel">
        We couldn&apos;t load your privacy settings right now. Refresh to try again.
      </p>
    );
  // an unknown value shows as the safest choice, never as a more open one
  const values: PrivacyValues = {
    profile: level(data.profile_visibility),
    activity: level(data.activity_visibility),
    weights: level(data.weights_visibility),
    charts: level(data.charts_visibility),
    gymDiscoverable: data.gym_discoverable === true,
  };
  return <PrivacySettingsForm values={values} />;
}

export default function PrivacyPage() {
  return (
    <>
      <BackLink href="/profile">Profile</BackLink>
      <PageHeader title="Privacy" eyebrow="You decide who sees what" page="profile" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Form />
      </Suspense>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
