import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5 py-10">
      <p className="label-caps">Error 404</p>
      <h1 className="text-metal font-display text-5xl">Not on the rack.</h1>
      <p className="text-sm leading-relaxed text-steel">
        That page does not exist, or it is not yours to see. Head back and keep lifting.
      </p>
      <Link href="/home" className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>
        Go Home
      </Link>
    </main>
  );
}
