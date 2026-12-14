import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Plus, X } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { buttonVariants } from "@/components/ui/button";
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from "@/content/exercise-catalog";
import { deleteDay, moveExercise, removeExerciseFromDay, renameDay } from "@/features/workouts/actions";
import { StartWorkoutForm } from "@/features/sessions/components/start-workout-form";
import { getOpenDraft } from "@/features/sessions/queries";
import { ConfirmDelete } from "@/features/workouts/components/confirm-delete";
import { ExerciseThumb } from "@/features/workouts/components/exercise-thumb";
import { MoveButtons } from "@/features/workouts/components/move-buttons";
import { NameForm } from "@/features/workouts/components/name-form";
import { BackLink, ErrorBanner, MuscleChips, Skeleton } from "@/features/workouts/components/shared";
import { getDay } from "@/features/workouts/queries";
import { uuidSchema } from "@/features/workouts/schemas";

export const metadata = { title: "Workout day" };

async function DayView({
  params,
  searchParams,
}: {
  params: Promise<{ dayId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ dayId }, { error }] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(dayId).success) notFound();
  const [day, draft] = await Promise.all([getDay(dayId), getOpenDraft()]);
  if (!day) notFound();
  const otherDraft = draft && draft.dayId !== day.id ? draft : null;

  return (
    <div className="space-y-8">
      <ErrorBanner code={error} />
      <div className="space-y-3">
        <p className="label-caps">{day.splitName}</p>
        <h2 className="font-heading text-4xl text-platinum">{day.name}</h2>
        <MuscleChips muscles={day.muscles} />
      </div>

      {day.exercises.length > 0 &&
        (otherDraft ? (
          <p className="steel-panel p-4 text-sm text-platinum">
            You have an unfinished workout: <strong>{otherDraft.title}</strong>.{" "}
            <Link href={`/workout/session/${otherDraft.id}`} className="underline underline-offset-4">
              Resume or discard it
            </Link>{" "}
            before starting this one.
          </p>
        ) : (
          <StartWorkoutForm dayId={day.id} resume={draft?.dayId === day.id} />
        ))}

      <section aria-labelledby="exercises" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="exercises" className="font-heading text-2xl text-platinum">
            Exercises ({day.exercises.length})
          </h2>
          <Link href={`/workout/days/${day.id}/add`} className={buttonVariants({ size: "md" })}>
            <Plus aria-hidden /> Add
          </Link>
        </div>
        {day.exercises.length === 0 ? (
          <p className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
            No exercises yet. Tap Add to pick from the library.
          </p>
        ) : (
          <ul className="space-y-2">
            {day.exercises.map((e, i) => (
              <li key={e.id} className="flex items-center gap-3 steel-panel p-2 pr-2">
                <Link href={`/exercises/${e.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <ExerciseThumb
                    muscle={e.muscle_group}
                    src={e.illustration_path}
                    name={e.name}
                    className="size-16"
                    size={128}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-heading text-xl text-platinum">{e.name}</span>
                    <span className="block truncate text-xs text-steel">
                      {MUSCLE_LABEL[e.muscle_group]} · {EQUIPMENT_LABEL[e.equipment]}
                    </span>
                  </span>
                </Link>
                <MoveButtons
                  action={moveExercise}
                  hidden={{ dayId: day.id, exerciseId: e.id }}
                  isFirst={i === 0}
                  isLast={i === day.exercises.length - 1}
                  what={e.name}
                />
                <form action={removeExerciseFromDay}>
                  <input type="hidden" name="dayId" value={day.id} />
                  <input type="hidden" name="exerciseId" value={e.id} />
                  <button
                    type="submit"
                    aria-label={`Remove ${e.name}`}
                    className="inline-flex size-11 items-center justify-center rounded-sm border border-gunmetal text-steel transition-colors hover:border-titanium hover:text-platinum"
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="steel-panel p-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-heading text-lg text-platinum">
          Rename or delete this day
        </summary>
        <div className="mt-3 space-y-4">
          <NameForm
            action={renameDay}
            hidden={{ dayId: day.id }}
            defaultValue={day.name}
            label="Day name"
            submitLabel="Rename"
          />
          <ConfirmDelete
            action={deleteDay}
            hidden={{ dayId: day.id, splitId: day.splitId }}
            label="Delete this day"
            warning="This removes the day and its exercise list from the routine. Workouts you already saved are not affected."
          />
        </div>
      </details>
    </div>
  );
}

export default function Page({ params, searchParams }: PageProps<"/workout/days/[dayId]">) {
  return (
    <>
      <BackLink href="/workout">Workout</BackLink>
      <PageHeader title="Workout day" eyebrow="Exercises" page="workout" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <DayView params={params} searchParams={searchParams as Promise<{ error?: string }>} />
      </Suspense>
    </>
  );
}
