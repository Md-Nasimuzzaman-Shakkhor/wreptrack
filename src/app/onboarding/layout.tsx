import Link from "next/link";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { Wordmark } from "@/components/brand/wordmark";
import { logout } from "@/features/auth/actions";

export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Link href="/" aria-label="WRepTrack home">
          <Wordmark size="sm" />
        </Link>
        {/* Lets someone on the wrong account leave mid-setup (the Profile page is not reachable yet). */}
        <form action={logout}>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center px-2 text-sm text-steel underline-offset-4 hover:text-platinum hover:underline"
          >
            Log out
          </button>
        </form>
      </header>
      <main id="main" className="mx-auto w-full max-w-xl flex-1 px-4 pb-10">
        {children}
      </main>
      <footer className="flex justify-center px-4 py-6">
        <SignatureTechLockup />
      </footer>
    </div>
  );
}
