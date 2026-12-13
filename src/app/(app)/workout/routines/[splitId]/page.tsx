import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { Button } from "@/components/ui/button";
import { MUSCLE_GROUPS, MUSCLE_LABEL } from "@/content/exercise-catalog";
import { DAY_PRESETS } from "@/content/workout-templates";
import {
  addCustomDay,
  addDayFromPreset,
  deleteRoutine,
  moveDay,
  renameRoutine,
  setActiveRoutine,
} from "@/features/workouts/actions";
import { ConfirmDelete } from "@/features/workouts/components/confirm-delete";
import { MoveButtons } from "@/features/workouts/components/move-buttons";
import { NameForm } from "@/features/workouts/components/name-form";
import { BackLink, ErrorBanner, MuscleChips, Skeleton } from "@/features/workouts/components/shared";
import { uuidSchema } from "@/features/workouts/schemas";
import { getRoutine } from "@/features/workouts/queries";

export const metadata = { title: "Edit routine" };

async function Editor({
  params,
  searchParams,
}: {
  params: Promise<{ splitId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ splitId }, { error }] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(splitId).success) notFound();
  const routine = await getRoutine(splitId);
  if (!routine) notFound();

  return (
    <div className="space-y-10">
      <ErrorBanner code={error} />
      <section aria-labelledby="routine-name" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="routine-name" className="font-heading text-3xl text-platinum">
            {routine.name}
          </h2>
          {routine.isActive ? (
            <span className="inline-flex items-center gap-1 rounded-sm border border-titanium px-2 py-0.5 font-heading text-xs tracking-[0.1em] text-titanium uppercase">
              <CheckCircle2 className="size-3.5" aria-hidden /> Active routine
            </span>
          ) : (
            <form action={setActiveRoutine}>
              <input type="hidden" name="splitId" value={routine.id} />
              <Button type="submit" variant="outline" size="md">
                Make this my active routine
              </Button>
            </form>
          )}
        </div>
        <NameForm
          action={renameRoutine}
          hidden={{ splitId: routine.id }}
          defaultValue={routine.name}
          label="Routine name"
          submitLabel="Rename"
        />
      </section>

      <section aria-labelledby="days" className="space-y-3">
        <h2 id="days" className="font-heading text-2xl text-platinum">
          Workout days
        </h2>
        {routine.days.length === 0 ? (
          <p className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
            No days yet. Add one below, such as Back + Biceps.
          </p>
        ) : (
          <ul className="space-y-2">
            {routine.days.map((d, i) => (
              <li key={d.id} className="flex items-center gap-2 steel-panel p-2 pl-4">
                <Link
                  href={`/workout/days/${d.id}`}
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-2 focus-visible:outline-none"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate font-heading text-xl text-platinum">{d.name}</p>
                    <MuscleChips muscles={d.muscles} />
                    <p className="text-xs text-steel">
                      {d.exerciseCount} {d.exerciseCount === 1 ? "exercise" : "exercises"}
                    </p>
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-steel" aria-hidden />
                </Link>
                <MoveButtons
                  action={moveDay}
                  hidden={{ dayId: d.id, splitId: routine.id }}
                  isFirst={i === 0}
                  isLast={i === routine.days.length - 1}
                  what={d.name}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="add-day" className="space-y-3">
        <h2 id="add-day" className="font-heading text-2xl text-platinum">
          Add a day
        </h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Object.values(DAY_PRESETS).map((p) => (
            <li key={p.key}>
              <form action={addDayFromPreset}>
                <input type="hidden" name="splitId" value={routine.id} />
                <input type="hidden" name="presetKey" value={p.key} />
                <Button type="submit" variant="outline" className="h-12 w-full">
                  + {p.name}
                </Button>
              </form>
            </li>
          ))}
        </ul>
        <details className="steel-panel p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-heading text-lg text-platinum">
            Create a custom day
          </summary>
          <div className="mt-3">
            <NameForm
              action={addCustomDay}
              hidden={{ splitId: routine.id }}
              label="Day name"
              placeholder="e.g. Arms + Abs"
              submitLabel="Add day"
              pendingLabel="Adding…"
            >
              <fieldset className="space-y-2">
                <legend className="label-caps">Muscle groups (optional)</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {MUSCLE_GROUPS.map((m) => (
                    <label
                      key={m}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border border-gunmetal px-3 text-sm text-platinum has-[:checked]:border-titanium has-[:checked]:bg-carbon-raised"
                    >
                      <input type="checkbox" name="muscles" value={m} className="size-4 accent-[#C8CDD3]" />
                      {MUSCLE_LABEL[m]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </NameForm>
          </div>
        </details>
      </section>

      <section aria-labelledby="danger" className="space-y-3 border-t border-gunmetal pt-6">
        <h2 id="danger" className="label-caps">
          Delete this routine
        </h2>
        <ConfirmDelete
          action={deleteRoutine}
          hidden={{ splitId: routine.id }}
          label="Delete routine"
          warning="This deletes the routine, its days and their exercise lists. Workouts you already saved are not affected."
        />
      </section>
    </div>
  );
}

export default function Page({ params, searchParams }: PageProps<"/workout/routines/[splitId]">) {
  return (
    <>
      <BackLink href="/workout/routines">Routines</BackLink>
      <PageHeader title="Edit routine" eyebrow="Your training plan" page="workout" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Editor params={params} searchParams={searchParams as Promise<{ error?: string }>} />
      </Suspense>
    </>
  );
}
