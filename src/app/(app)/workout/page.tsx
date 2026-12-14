import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Dumbbell, Settings2, BookOpen, Play } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { buttonVariants } from "@/components/ui/button";
import { ErrorBanner, MuscleChips, Skeleton } from "@/features/workouts/components/shared";
import { getOpenDraft } from "@/features/sessions/queries";
import { getActiveRoutine } from "@/features/workouts/queries";

export const metadata = { title: "Workout" };

async function ResumeCard() {
  const draft = await getOpenDraft();
  if (!draft) return null;
  return (
    <Link
      href={`/workout/session/${draft.id}`}
      className="mb-6 flex min-h-20 items-center gap-3 rounded-sm border border-titanium bg-carbon-raised p-4 transition-colors hover:bg-carbon focus-visible:outline-none"
    >
      <Play className="size-6 shrink-0 text-platinum" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block label-caps">Unfinished workout</span>
        <span className="block truncate font-heading text-2xl text-platinum">Resume {draft.title}</span>
      </span>
      <ChevronRight className="size-6 shrink-0 text-steel" aria-hidden />
    </Link>
  );
}

async function TodaysWorkout() {
  const routine = await getActiveRoutine();
  if (!routine) {
    return (
      <EmptyState
        icon={<Dumbbell />}
        title="Choose your routine"
        body="Pick a ready-made split like Back + Biceps or Push / Pull / Legs, or build your own. It takes a few taps."
      >
        <Link href="/workout/routines" className={buttonVariants({ size: "lg" })}>
          Choose a routine
        </Link>
      </EmptyState>
    );
  }
  return (
    <section aria-labelledby="pick-day" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="label-caps">Today&apos;s workout · {routine.name}</p>
          <h2 id="pick-day" className="font-heading text-3xl text-platinum">
            What are you training?
          </h2>
        </div>
        <Link
          href="/workout/routines"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm text-titanium hover:text-platinum"
        >
          <Settings2 className="size-4" aria-hidden /> Routines
        </Link>
      </div>
      {routine.days.length === 0 ? (
        <EmptyState
          icon={<Dumbbell />}
          title="This routine has no days yet"
          body="Add a workout day such as Back + Biceps to start."
        >
          <Link href={`/workout/routines/${routine.id}`} className={buttonVariants({ size: "lg" })}>
            Add a day
          </Link>
        </EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {routine.days.map((d) => (
            <li key={d.id}>
              <Link
                href={`/workout/days/${d.id}`}
                className="flex min-h-24 items-center gap-3 steel-panel p-4 transition-colors hover:border-titanium focus-visible:border-titanium focus-visible:outline-none"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="truncate font-heading text-2xl text-platinum">{d.name}</p>
                  <MuscleChips muscles={d.muscles} />
                  <p className="text-xs text-steel">
                    {d.exerciseCount} {d.exerciseCount === 1 ? "exercise" : "exercises"}
                  </p>
                </div>
                <ChevronRight className="size-6 shrink-0 text-steel" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Banner({ searchParams }: { searchParams: Promise<{ error?: string; discarded?: string }> }) {
  const { error, discarded } = await searchParams;
  return (
    <>
      {discarded ? (
        <p
          role="status"
          className="mb-4 rounded-sm border border-gunmetal bg-carbon px-3 py-2.5 text-sm text-platinum"
        >
          ✓ Workout discarded. Nothing was counted.
        </p>
      ) : null}
      <ErrorBanner code={error} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/workout">) {
  return (
    <>
      <PageHeader title="Workout" eyebrow="Today's session" page="workout" />
      <Suspense fallback={null}>
        <Banner searchParams={searchParams as Promise<{ error?: string; discarded?: string }>} />
      </Suspense>
      <Suspense fallback={null}>
        <ResumeCard />
      </Suspense>
      <Suspense fallback={<Skeleton />}>
        <TodaysWorkout />
      </Suspense>
      <Link
        href="/exercises"
        className={buttonVariants({ variant: "outline", size: "lg", className: "mt-6 w-full" })}
      >
        <BookOpen aria-hidden /> Exercise library
      </Link>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
