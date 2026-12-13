import { MotivationLine } from "@/components/brand/motivation-line";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-metal font-display text-4xl">Log in</h1>
      <MotivationLine page="login" />
      <LoginForm />
    </div>
  );
}
