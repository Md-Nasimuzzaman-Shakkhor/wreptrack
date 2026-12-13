import Link from "next/link";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { Wordmark } from "@/components/brand/wordmark";
import { BRAND } from "@/content/motivation";

export function SiteFooter() {
  return (
    <footer className="border-t border-gunmetal/70 bg-carbon/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Wordmark size="md" />
          <p className="max-w-sm text-sm leading-relaxed text-steel">
            The strength journal that remembers your heaviest lift on every exercise, so every session starts
            with a number to beat.
          </p>
          <SignatureTechLockup variant="stacked" />
        </div>
        <nav aria-label="Account" className="space-y-3">
          <p className="label-caps">Account</p>
          <ul className="space-y-2 text-sm text-titanium">
            <li>
              <Link className="hover:text-platinum" href="/register">
                Create account
              </Link>
            </li>
            <li>
              <Link className="hover:text-platinum" href="/login">
                Log in
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Product" className="space-y-3">
          <p className="label-caps">Product</p>
          <ul className="space-y-2 text-sm text-titanium">
            <li>
              <a className="hover:text-platinum" href="#how-it-works">
                How it works
              </a>
            </li>
            <li>
              <a className="hover:text-platinum" href="#features">
                Features
              </a>
            </li>
            <li>
              <a className="hover:text-platinum" href="#privacy">
                Privacy
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-gunmetal/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-steel sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>© Signature7 Tech. {BRAND.attributionLong}</span>
          <span className="font-heading text-sm tracking-[0.18em] text-titanium">{BRAND.slogan}</span>
        </div>
      </div>
    </footer>
  );
}
