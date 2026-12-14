"use client";

import { useEffect } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/** Shown when something unexpected breaks while a page is drawn. Never shows technical details to the person. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // The digest is the reference number to look up in the server logs (Vercel → Logs).
    console.error("page error", error.digest ?? "no-digest");
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5 py-10" role="alert">
      <p className="label-caps">Something went wrong</p>
      <h1 className="text-metal font-display text-5xl">Rep failed.</h1>
      <p className="text-sm leading-relaxed text-steel">
        That page did not load. Your saved workouts are safe. Try again, or go back Home.
      </p>
      {error.digest && <p className="text-xs text-steel">Reference: {error.digest}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}
        >
          Try again
        </button>
        <Link
          href="/home"
          className={buttonVariants({ variant: "outline", size: "lg", className: "w-full sm:w-auto" })}
        >
          Go Home
        </Link>
      </div>
    </main>
  );
}
