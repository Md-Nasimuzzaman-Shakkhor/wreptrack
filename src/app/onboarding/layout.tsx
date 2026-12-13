import Link from "next/link";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { Wordmark } from "@/components/brand/wordmark";

export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center px-4 sm:px-8">
        <Link href="/" aria-label="WRepTrack home">
          <Wordmark size="sm" />
        </Link>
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
