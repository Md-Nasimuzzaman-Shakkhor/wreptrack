import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, LineChart, Scale } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { buttonVariants } from "@/components/ui/button";
import { CONVENTION_HELP, CONVENTION_LABEL, EQUIPMENT_LABEL, MUSCLE_LABEL } from "@/content/exercise-catalog";
import { deleteRecord } from "@/features/sessions/actions";
import { CorrectForm } from "@/features/sessions/components/correct-form";
import { WeightForm } from "@/features/sessions/components/weight-form";
import { getPreviousRecord, getSession, type SessionExercise } from "@/features/sessions/queries";
import { slugParamSchema, uuidSchema } from "@/features/sessions/schemas";
import { formatDay, formatWeight, lowerIsBetter } from "@/features/sessions/weight";
import { getMyProfile } from "@/lib/auth/session";
import { ConfirmDelete } from "@/features/workouts/components/confirm-delete";
import { ExerciseThumb } from "@/features/workouts/components/exercise-thumb";
import { BackLink, ErrorBanner, Skeleton } from "@/features/workouts/components/shared";
import { getExerciseBySlug } from "@/features/workouts/queries";

export const metadata = { title: "Log weight" };

async function LogView({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string; slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ sessionId, slug }, { error }] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(sessionId).success || !slugParamSchema.safeParse(slug).success) notFound();
  const [session, profile] = await Promise.all([getSession(sessionId), getMyProfile()]);
  if (!session) notFound();
  if (session.status === "cancelled") redirect("/workout");
  const draft = session.status === "draft";

  // an exercise from the library that is not (yet) on this day's list can still be logged in an open workout
  const index = session.exercises.findIndex((e) => e.slug === slug);
  let ex: SessionExercise | null = index >= 0 ? session.exercises[index] : null;
  if (!ex && draft) {
    const extra = await getExerciseBySlug(slug);
    if (extra) ex = { ...extra, record: null };
  }
  if (!ex) notFound();

  const previous = await getPreviousRecord(session.id, ex.id);
  const next = index >= 0 ? session.exercises[index + 1] : undefined;
  const assisted = lowerIsBetter(ex.tracking_convention);
  const base = `/workout/session/${session.id}`;

  return (
    <div className="space-y-6">
      <ErrorBanner code={error} />
      <div className="mx-auto w-full max-w-sm">
        <ExerciseThumb
          muscle={ex.muscle_group}
          src={ex.illustration_path}
          name={ex.name}
          className="w-full"
          size={640}
          priority
        />
      </div>

      <div className="space-y-2">
        <p className="label-caps">{session.title}</p>
        <h2 className="font-heading text-4xl text-platinum">{ex.name}</h2>
        <p className="text-sm text-steel">
          {MUSCLE_LABEL[ex.muscle_group]} · {EQUIPMENT_LABEL[ex.equipment]}
        </p>
      </div>

      <section className="space-y-1 steel-panel p-4" aria-labelledby="rule">
        <h3 id="rule" className="flex items-center gap-2 label-caps">
          <Scale className="size-4" aria-hidden /> Enter · {CONVENTION_LABEL[ex.tracking_convention]}
        </h3>
        <p className="text-sm text-steel">{CONVENTION_HELP[ex.tracking_convention]}</p>
        {assisted && <p className="text-sm text-titanium">▼ A lower assistance weight means progress.</p>}
      </section>

      <section className="steel-panel p-4" aria-labelledby="previous">
        <h3 id="previous" className="label-caps">
          Previous {assisted ? "assistance" : "highest"}
        </h3>
        {previous ? (
          <p className="mt-1">
            <span className="font-numeric text-5xl leading-none text-platinum">
              {formatWeight(previous.weight, previous.unit)}
            </span>
            <span className="ml-3 text-sm text-steel">on {formatDay(previous.sessionDate)}</span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-steel">No earlier record. This will be your first.</p>
        )}
      </section>

      {draft ? (
        <WeightForm
          sessionId={session.id}
          exerciseId={ex.id}
          defaultUnit={profile?.weight_unit ?? "kg"}
          saved={ex.record ? { weight: ex.record.weight, unit: ex.record.unit } : null}
          userId={profile?.id ?? null}
        />
      ) : (
        <p className="steel-panel p-4 text-sm text-steel">
          This workout is finished. You can still correct or remove a record below.
        </p>
      )}

      {ex.record && (
        <details className="steel-panel p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-heading text-lg text-platinum">
            Wrong number? Correct or remove it
          </summary>
          <div className="mt-3 space-y-4">
            <CorrectForm
              recordId={ex.record.id}
              weight={ex.record.weight}
              unit={ex.record.unit}
              userId={profile?.id ?? null}
              sessionId={session.id}
              exerciseId={ex.id}
            />
            <ConfirmDelete
              action={deleteRecord}
              hidden={{ recordId: ex.record.id, sessionId: session.id, slug: ex.slug }}
              label="Remove this record"
              confirmLabel="Yes, remove"
              warning="This removes the weight you saved for this exercise in this workout."
            />
          </div>
        </details>
      )}

      <div className="grid gap-3">
        {next && (
          <Link href={`${base}/${next.slug}`} className={buttonVariants({ size: "lg", className: "w-full" })}>
            Next: {next.name} <ArrowRight aria-hidden />
          </Link>
        )}
        <Link
          href={base}
          className={buttonVariants({
            variant: next ? "outline" : "primary",
            size: "lg",
            className: "w-full",
          })}
        >
          {draft ? "Back to workout" : "Back to summary"}
        </Link>
        <Link
          href={`/exercises/${ex.slug}`}
          className="flex min-h-11 items-center justify-center gap-2 text-sm text-titanium hover:text-platinum focus-visible:text-platinum focus-visible:outline-none"
        >
          <LineChart className="size-4" aria-hidden /> See your progress chart
        </Link>
      </div>
    </div>
  );
}

export default function Page({ params, searchParams }: PageProps<"/workout/session/[sessionId]/[slug]">) {
  return (
    <>
      <BackLink href="/workout">Workout</BackLink>
      <PageHeader title="Log weight" eyebrow="Highest weight today" page="exercise" />
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <LogView params={params} searchParams={searchParams as Promise<{ error?: string }>} />
      </Suspense>
    </>
  );
}
