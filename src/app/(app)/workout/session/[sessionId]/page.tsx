import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { BookOpen, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { SubmitButton } from "@/components/forms/fields";
import { buttonVariants } from "@/components/ui/button";
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from "@/content/exercise-catalog";
import { completeWorkout, discardWorkout } from "@/features/sessions/actions";
import { getSession } from "@/features/sessions/queries";
import { formatDay, formatWeight } from "@/features/sessions/weight";
import { ConfirmDelete } from "@/features/workouts/components/confirm-delete";
import { ExerciseThumb } from "@/features/workouts/components/exercise-thumb";
import { BackLink, ErrorBanner, Skeleton } from "@/features/workouts/components/shared";
import { uuidSchema } from "@/features/workouts/schemas";

export const metadata = { title: "Workout" };

type SP = { error?: string; completed?: string; removed?: string };

async function SessionView({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<SP>;
}) {
  const [{ sessionId }, sp] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(sessionId).success) notFound();
  const session = await getSession(sessionId);
  if (!session) notFound();
  if (session.status === "cancelled") redirect("/workout");

  const draft = session.status === "draft";
  const logged = session.exercises.filter((e) => e.record).length;
  const base = `/workout/session/${session.id}`;

  return (
    <div className="space-y-6">
      {sp.completed && session.status === "completed" && (
        <p
          role="status"
          className="rounded-sm border border-titanium bg-carbon-raised px-3 py-3 text-platinum"
        >
          <span className="font-heading text-2xl">WORKOUT COMPLETED.</span>
          <span className="mt-1 block text-sm text-steel">
            It now counts toward your calendar, progress and consistency.
          </span>
        </p>
      )}
      {sp.removed && (
        <p
          role="status"
          className="rounded-sm border border-gunmetal bg-carbon px-3 py-2.5 text-sm text-platinum"
        >
          ✓ Record removed.
        </p>
      )}
      <ErrorBanner code={sp.error} />

      <div className="space-y-2">
        <p className="label-caps">
          {draft ? "Workout in progress" : "Completed workout"} · {formatDay(session.sessionDate)}
        </p>
        <h2 className="font-heading text-4xl text-platinum">{session.title}</h2>
        <p className="font-numeric text-2xl text-titanium" aria-live="polite">
          {logged} of {session.exercises.length} logged
        </p>
      </div>

      {session.exercises.length === 0 ? (
        <p className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
          This day has no exercises. Open the library, pick one, and choose “Log in this workout”.
        </p>
      ) : (
        <ul className="space-y-2" aria-label="Exercises">
          {session.exercises.map((e) => (
            <li key={e.id}>
              <Link
                href={`${base}/${e.slug}`}
                className="flex items-center gap-3 steel-panel p-2 pr-3 transition-colors hover:border-titanium focus-visible:border-titanium focus-visible:outline-none"
              >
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
                {e.record ? (
                  <span className="text-right">
                    <span className="block font-numeric text-2xl leading-none text-platinum">
                      {formatWeight(e.record.weight, e.record.unit)}
                    </span>
                    <span className="label-caps text-[0.625rem]">Logged ✓</span>
                  </span>
                ) : (
                  <span className="label-caps text-[0.625rem] whitespace-nowrap">Not logged</span>
                )}
                <ChevronRight className="size-5 shrink-0 text-steel" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {draft ? (
        <div className="space-y-3">
          <Link
            href="/exercises"
            className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}
          >
            <BookOpen aria-hidden /> Add another exercise
          </Link>
          <form action={completeWorkout} className="space-y-2">
            <input type="hidden" name="sessionId" value={session.id} />
            <SubmitButton pendingLabel="Finishing…" className="h-14">
              Complete workout
            </SubmitButton>
            {logged === 0 && (
              <p className="text-sm text-steel">Log at least one exercise to complete the workout.</p>
            )}
          </form>
          <ConfirmDelete
            action={discardWorkout}
            hidden={{ sessionId: session.id }}
            label="Discard workout"
            confirmLabel="Yes, discard"
            warning="This discards the workout. Nothing in it will be counted."
          />
        </div>
      ) : (
        <Link
          href="/workout"
          className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}
        >
          Back to Workout
        </Link>
      )}
    </div>
  );
}

export default function Page({ params, searchParams }: PageProps<"/workout/session/[sessionId]">) {
  return (
    <>
      <BackLink href="/workout">Workout</BackLink>
      <PageHeader title="Workout" eyebrow="Session" page="workout" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <SessionView params={params} searchParams={searchParams as Promise<SP>} />
      </Suspense>
    </>
  );
}
