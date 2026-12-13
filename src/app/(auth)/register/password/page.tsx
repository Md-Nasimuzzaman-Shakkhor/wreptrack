import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MotivationLine } from "@/components/brand/motivation-line";
import { PasswordForm } from "@/features/auth/components/password-form";
import { getPendingSignup } from "@/features/auth/pending-signup";
import { getMyProfile, getUser } from "@/lib/auth/session";

export const metadata = { title: "Create your password" };

async function PasswordStep() {
  const user = await getUser();
  if (!user) redirect("/register");
  const profile = await getMyProfile();
  if (profile?.onboarding_completed_at) redirect("/home");
  const pending = await getPendingSignup();
  const needsUsername = !profile?.username && !pending?.username;
  return <PasswordForm needsUsername={needsUsername} />;
}

export default function PasswordPage() {
  return (
    <div className="space-y-5">
      <p className="label-caps">Step 3 of 3 · Secure your account</p>
      <h1 className="text-metal font-display text-4xl">Create a password</h1>
      <MotivationLine page="register" />
      <Suspense fallback={<div className="h-56 animate-pulse rounded-sm bg-carbon-raised" />}>
        <PasswordStep />
      </Suspense>
    </div>
  );
}
