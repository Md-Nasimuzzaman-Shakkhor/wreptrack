import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LineChart, Scale } from "lucide-react";
import Link from "next/link";
import { getOpenDraft } from "@/features/sessions/queries";
import { getMyProfile } from "@/lib/auth/session";
import { ProgressPanel } from "@/features/progress/components/progress-panel";
import { getExerciseHistory } from "@/features/progress/queries";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/app-shell/page-header";
import { CONVENTION_HELP, CONVENTION_LABEL, EQUIPMENT_LABEL, MUSCLE_LABEL } from "@/content/exercise-catalog";
import { deleteCustomExercise, updateCustomExercise } from "@/features/exercises/actions";
import { CustomExerciseForm } from "@/features/exercises/components/custom-exercise-form";
import { ConfirmDelete } from "@/features/workouts/components/confirm-delete";
import { ExerciseThumb } from "@/features/workouts/components/exercise-thumb";
import { BackLink, Skeleton } from "@/features/workouts/components/shared";
import { getExerciseBySlug } from "@/features/workouts/queries";
import { exerciseSlugSchema } from "@/features/workouts/schemas";

export const metadata = { title: "Exercise" };

async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  if (!exerciseSlugSchema.safeParse(slug).success) notFound();
  const ex = await getExerciseBySlug(slug);
  if (!ex) notFound();
  const [draft, history, profile] = await Promise.all([
    getOpenDraft(),
    getExerciseHistory(ex.id),
    getMyProfile(),
  ]);
  const mine = ex.owner_id !== null;
  const assisted = ex.tracking_convention === "assistance";

  return (
    <div className="space-y-6">
      {sp.created && (
        <p
          role="status"
          className="rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
        >
          ✓ Exercise created. Add it to a workout day from the picker.
        </p>
      )}
      <div className="mx-auto w-full max-w-md">
        <ExerciseThumb
          muscle={ex.muscle_group}
          src={ex.illustration_path}
          name={ex.name}
          className="w-full"
          size={640}
          priority
        />
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-4xl text-platinum">{ex.name}</h2>
        <ul className="flex flex-wrap gap-2" aria-label="Details">
          {[
            MUSCLE_LABEL[ex.muscle_group],
            EQUIPMENT_LABEL[ex.equipment],
            ...(mine ? ["Your exercise"] : []),
          ].map((t) => (
            <li
              key={t}
              className="rounded-sm border border-gunmetal px-2.5 py-1 font-heading text-sm tracking-[0.1em] text-titanium uppercase"
            >
              {t}
            </li>
          ))}
        </ul>
        {ex.description && <p className="text-base leading-relaxed text-steel">{ex.description}</p>}
      </div>

      <section className="space-y-2 steel-panel p-4" aria-labelledby="weight-rule">
        <h3 id="weight-rule" className="flex items-center gap-2 label-caps">
          <Scale className="size-4" aria-hidden /> What weight to enter
        </h3>
        <p className="font-heading text-2xl text-platinum">{CONVENTION_LABEL[ex.tracking_convention]}</p>
        <p className="text-sm text-steel">{CONVENTION_HELP[ex.tracking_convention]}</p>
        {assisted && (
          <p className="text-sm text-titanium">
            ▼ A lower assistance weight means progress, so it is shown as an improvement.
          </p>
        )}
      </section>

      {draft && (
        <Link
          href={`/workout/session/${draft.id}/${ex.slug}`}
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          Log in this workout
        </Link>
      )}

      {history.points.length > 0 ? (
        <ProgressPanel
          points={history.points}
          unit={profile?.weight_unit ?? "kg"}
          convention={ex.tracking_convention}
          truncated={history.truncated}
        />
      ) : (
        <section className="space-y-2 steel-panel p-4" aria-labelledby="progress">
          <h3 id="progress" className="flex items-center gap-2 label-caps">
            <LineChart className="size-4" aria-hidden /> Your progress
          </h3>
          <p className="text-sm text-steel">
            Nothing saved yet. Finish a workout with this exercise and your chart, personal best and history
            appear here.
          </p>
        </section>
      )}

      {mine && (
        <section className="space-y-4 border-t border-gunmetal pt-6" aria-labelledby="manage">
          <h3 id="manage" className="font-heading text-2xl text-platinum">
            Edit your exercise
          </h3>
          <p className="text-sm text-steel">
            Muscle, equipment and weight rule are locked once an exercise exists.
          </p>
          <CustomExerciseForm
            action={updateCustomExercise}
            mode="edit"
            exerciseId={ex.id}
            initial={{ name: ex.name, description: ex.description ?? "" }}
          />
          <ConfirmDelete
            action={deleteCustomExercise}
            hidden={{ exerciseId: ex.id }}
            label="Delete this exercise"
            warning="This removes the exercise and takes it out of your routines."
          />
        </section>
      )}
    </div>
  );
}

export default function Page({ params, searchParams }: PageProps<"/exercises/[slug]">) {
  return (
    <>
      <BackLink href="/exercises">Exercise library</BackLink>
      <PageHeader title="Exercise" eyebrow="Details" page="exercise" />
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <Detail params={params} searchParams={searchParams as Promise<{ created?: string }>} />
      </Suspense>
    </>
  );
}
