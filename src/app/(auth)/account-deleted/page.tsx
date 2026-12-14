import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Account deleted" };

export default function AccountDeletedPage() {
  return (
    <div className="space-y-5">
      <p className="label-caps">All done</p>
      <h1 className="text-metal font-display text-4xl">Account deleted</h1>
      <p className="text-sm leading-relaxed text-steel">
        Your account and everything attached to it have been removed. Thank you for lifting with WRepTrack.
        You are always welcome back.
      </p>
      <Link href="/" className={buttonVariants({ size: "lg", className: "w-full" })}>
        Back to the start
      </Link>
    </div>
  );
}
