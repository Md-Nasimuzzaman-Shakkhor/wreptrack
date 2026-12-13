import { MotivationLine } from "@/components/brand/motivation-line";
import { DevLoginPanel } from "@/features/dev-bypass/components/dev-login-panel"; // DEV-BYPASS
import { isDevBypassEnabled } from "@/features/dev-bypass/guard"; // DEV-BYPASS
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-metal font-display text-4xl">Log in</h1>
      <MotivationLine page="login" />
      <LoginForm />
      {isDevBypassEnabled() && <DevLoginPanel />} {/* DEV-BYPASS */}
    </div>
  );
}
