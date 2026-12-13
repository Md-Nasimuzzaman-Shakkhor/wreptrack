import Link from "next/link";
import { MotivationLine } from "@/components/brand/motivation-line";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Join WRepTrack" };

export default function Page() {
  return (
    <div className="space-y-5">
      <h1 className="text-metal font-display text-4xl">Join WRepTrack</h1>
      <MotivationLine page="register" />
      <p className="rounded-sm border border-dashed border-gunmetal p-4 text-sm leading-relaxed text-steel">
        Registration with phone OTP verification is built in Phase 2. No account data is collected yet.
      </p>
      <Link href="/login" className={buttonVariants({ variant: "outline", className: "w-full" })}>
        I already have an account
      </Link>
    </div>
  );
}
