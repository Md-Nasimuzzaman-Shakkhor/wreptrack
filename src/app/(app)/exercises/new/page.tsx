import { PageHeader } from "@/components/app-shell/page-header";
import { createCustomExercise } from "@/features/exercises/actions";
import { CustomExerciseForm } from "@/features/exercises/components/custom-exercise-form";
import { BackLink } from "@/features/workouts/components/shared";

export const metadata = { title: "Create an exercise" };

export default function Page() {
  return (
    <>
      <BackLink href="/exercises">Exercise library</BackLink>
      <PageHeader title="Create an exercise" eyebrow="Your own" page="exercise" />
      <div className="max-w-xl space-y-4">
        <p className="text-sm text-steel">
          Only you can see exercises you create. Pick the muscle and equipment carefully: they can&apos;t be
          changed later, because that would change what your saved weights mean.
        </p>
        <CustomExerciseForm action={createCustomExercise} mode="create" />
      </div>
    </>
  );
}
