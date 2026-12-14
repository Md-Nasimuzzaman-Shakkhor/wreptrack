import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MotivationLine } from "@/components/brand/motivation-line";
import { getPendingReset } from "@/features/auth/pending-reset";
import { VerifyForm } from "@/features/auth/components/verify-form";
import { maskEmail } from "@/lib/email";

export const metadata = { title: "Enter your code" };

async function CodeStep() {
  const pending = await getPendingReset();
  if (!pending) redirect("/forgot-password");
  return <VerifyForm mode="reset" maskedEmail={maskEmail(pending.email)} />;
}

export default function ResetCodePage() {
  return (
    <div className="space-y-5">
      <p className="label-caps">Step 2 of 3 · Check your email</p>
      <h1 className="text-metal font-display text-4xl">Enter your code</h1>
      <MotivationLine page="login" />
      <Suspense fallback={<div className="h-48 animate-pulse rounded-sm bg-carbon-raised" />}>
        <CodeStep />
      </Suspense>
    </div>
  );
}
