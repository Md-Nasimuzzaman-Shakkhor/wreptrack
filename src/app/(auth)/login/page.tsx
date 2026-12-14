import { Suspense } from "react";
import { MotivationLine } from "@/components/brand/motivation-line";
import { DevLoginPanel } from "@/features/dev-bypass/components/dev-login-panel"; // DEV-BYPASS
import { getDevBypassStatus } from "@/features/dev-bypass/guard"; // DEV-BYPASS
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata = { title: "Log in" };

async function UnavailableNotice({ searchParams }: { searchParams: Promise<{ unavailable?: string }> }) {
  const { unavailable } = await searchParams;
  if (!unavailable) return null;
  return (
    <p role="alert" className="border border-steel px-3 py-2 text-sm text-titanium">
      This account isn&apos;t available. If you think that is a mistake, contact Signature7 Tech support.
    </p>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ unavailable?: string }> }) {
  return (
    <div className="space-y-5">
      <h1 className="text-metal font-display text-4xl">Log in</h1>
      <MotivationLine page="login" />
      <Suspense fallback={null}>
        <UnavailableNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm />
      {getDevBypassStatus() !== "off" && (
        <DevLoginPanel needsKey={getDevBypassStatus() === "needs-key"} />
      )}{" "}
      {/* DEV-BYPASS */}
    </div>
  );
}
