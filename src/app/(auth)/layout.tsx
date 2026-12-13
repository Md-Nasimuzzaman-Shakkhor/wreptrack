import Link from "next/link";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { Wordmark } from "@/components/brand/wordmark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center px-4 sm:px-8">
        <Link href="/" aria-label="WRepTrack home">
          <Wordmark size="sm" />
        </Link>
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md steel-panel steel-brackets p-6 sm:p-8">{children}</div>
      </main>
      <footer className="flex flex-col items-center gap-2 px-4 py-6">
        <SignatureTechLockup />
        <p className="font-heading text-sm tracking-[0.18em] text-steel">Built under pressure.</p>
      </footer>
    </div>
  );
}
