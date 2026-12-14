import { MotivationLine } from "@/components/brand/motivation-line";
import { ForgotForm } from "@/features/auth/components/forgot-form";

export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-5">
      <p className="label-caps">Step 1 of 3 · Your email</p>
      <h1 className="text-metal font-display text-4xl">Forgot password</h1>
      <MotivationLine page="login" />
      <ForgotForm />
    </div>
  );
}
