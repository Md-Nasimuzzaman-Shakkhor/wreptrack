import Link from "next/link";
import { MotivationLine } from "@/components/brand/motivation-line";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Log in" };

export default function Page() {
  return (
    <div className="space-y-5">
      <h1 className="text-metal font-display text-4xl">Log in</h1>
      <MotivationLine page="login" />
      <p className="rounded-sm border border-dashed border-gunmetal p-4 text-sm leading-relaxed text-steel">
        Secure sign-in with phone verification is built in Phase 2. Nothing can be entered here yet.
      </p>
      <Link href="/register" className={buttonVariants({ variant: "outline", className: "w-full" })}>
        Create account instead
      </Link>
    </div>
  );
}
