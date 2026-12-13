import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MotivationLine } from "@/components/brand/motivation-line";
import { getPendingSignup } from "@/features/auth/pending-signup";
import { VerifyForm } from "@/features/auth/components/verify-form";
import { maskPhone } from "@/lib/phone";

export const metadata = { title: "Verify your number" };

async function VerifyStep() {
  const pending = await getPendingSignup();
  if (!pending) redirect("/register");
  return <VerifyForm maskedPhone={maskPhone(pending.phone)} />;
}

export default function VerifyPage() {
  return (
    <div className="space-y-5">
      <p className="label-caps">Step 2 of 3 · Verify</p>
      <h1 className="text-metal font-display text-4xl">Check your phone</h1>
      <MotivationLine page="register" />
      <Suspense fallback={<div className="h-48 animate-pulse rounded-sm bg-carbon-raised" />}>
        <VerifyStep />
      </Suspense>
    </div>
  );
}
