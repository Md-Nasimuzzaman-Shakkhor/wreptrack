import { MotivationLine } from "@/components/brand/motivation-line";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata = { title: "Join WRepTrack" };

export default function RegisterPage() {
  return (
    <div className="space-y-5">
      <p className="label-caps">Step 1 of 3 · Your details</p>
      <h1 className="text-metal font-display text-4xl">Join WRepTrack</h1>
      <MotivationLine page="register" />
      <RegisterForm />
    </div>
  );
}
