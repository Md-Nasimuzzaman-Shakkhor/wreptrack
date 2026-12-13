import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { buttonVariants } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-gunmetal/60 bg-obsidian/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link href="/" aria-label="WRepTrack home" className="shrink-0">
          <Wordmark size="sm" />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {[
            ["#how-it-works", "How it works"],
            ["#features", "Features"],
            ["#privacy", "Privacy"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="font-heading text-lg tracking-[0.08em] text-steel transition-colors hover:text-platinum"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link
            href="/login"
            className={buttonVariants({ variant: "ghost", size: "sm", className: "h-11 px-3" })}
          >
            Log in
          </Link>
          <Link
            href="/register"
            className={buttonVariants({ variant: "primary", size: "sm", className: "h-11 px-4" })}
          >
            Join
          </Link>
        </div>
      </div>
    </header>
  );
}
