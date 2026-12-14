import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MotivationLine } from "@/components/brand/motivation-line";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getUser } from "@/lib/auth/session";

export const metadata = { title: "Choose a new password" };

async function ResetStep() {
  const user = await getUser();
  if (!user) redirect("/forgot-password");
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <div className="space-y-5">
      <p className="label-caps">Step 3 of 3 · New password</p>
      <h1 className="text-metal font-display text-4xl">Choose a new password</h1>
      <MotivationLine page="login" />
      <Suspense fallback={<div className="h-56 animate-pulse rounded-sm bg-carbon-raised" />}>
        <ResetStep />
      </Suspense>
    </div>
  );
}
