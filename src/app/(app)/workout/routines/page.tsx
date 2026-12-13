import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { Button } from "@/components/ui/button";
import { ROUTINE_TEMPLATES } from "@/content/workout-templates";
import { createCustomRoutine, createRoutineFromTemplate } from "@/features/workouts/actions";
import { NameForm } from "@/features/workouts/components/name-form";
import { BackLink, ErrorBanner, Skeleton } from "@/features/workouts/components/shared";
import { getMyRoutines } from "@/features/workouts/queries";

export const metadata = { title: "Routines" };

async function Routines({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, routines] = await Promise.all([searchParams, getMyRoutines()]);
  return (
    <div className="space-y-10">
      <ErrorBanner code={error} />
      <section aria-labelledby="mine" className="space-y-3">
        <h2 id="mine" className="font-heading text-2xl text-platinum">
          Your routines
        </h2>
        {routines.length === 0 ? (
          <p className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
            You have no routine yet. Pick a ready-made one below or create your own.
          </p>
        ) : (
          <ul className="space-y-2">
            {routines.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/workout/routines/${r.id}`}
                  className="flex min-h-16 items-center gap-3 steel-panel p-4 hover:border-titanium focus-visible:border-titanium focus-visible:outline-none"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-xl text-platinum">{r.name}</p>
                    <p className="text-xs text-steel">
                      {r.dayCount} {r.dayCount === 1 ? "day" : "days"}
                    </p>
                  </div>
                  {r.isActive && (
                    <span className="inline-flex items-center gap-1 rounded-sm border border-titanium px-2 py-0.5 font-heading text-xs tracking-[0.1em] text-titanium uppercase">
                      <CheckCircle2 className="size-3.5" aria-hidden /> Active
                    </span>
                  )}
                  <ChevronRight className="size-5 shrink-0 text-steel" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="templates" className="space-y-3">
        <h2 id="templates" className="font-heading text-2xl text-platinum">
          Start from a ready-made split
        </h2>
        <p className="text-sm text-steel">
          Each comes with a sensible set of exercises. You can change everything afterwards.
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {ROUTINE_TEMPLATES.map((t) => (
            <li key={t.key}>
              <form action={createRoutineFromTemplate}>
                <input type="hidden" name="templateKey" value={t.key} />
                <Button
                  type="submit"
                  variant="outline"
                  size="lg"
                  className="h-16 w-full justify-between px-4"
                >
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 font-sans text-xs tracking-normal text-steel normal-case">
                    {t.blurb}
                  </span>
                </Button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="custom" className="space-y-3 border-t border-gunmetal pt-6">
        <h2 id="custom" className="font-heading text-2xl text-platinum">
          Or build your own
        </h2>
        <NameForm
          action={createCustomRoutine}
          label="Routine name"
          placeholder="e.g. My 4-day split"
          submitLabel="Create routine"
          pendingLabel="Creating…"
        />
      </section>
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/workout/routines">) {
  return (
    <>
      <BackLink href="/workout">Workout</BackLink>
      <PageHeader title="Routines" eyebrow="Your training plan" page="workout" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Routines searchParams={searchParams as Promise<{ error?: string }>} />
      </Suspense>
    </>
  );
}
