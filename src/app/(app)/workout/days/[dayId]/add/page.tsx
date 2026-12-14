import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Check, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { EQUIPMENT_LABEL, MUSCLE_GROUPS, MUSCLE_LABEL } from "@/content/exercise-catalog";
import { getRecentlyUsed } from "@/features/progress/queries";
import { addExerciseToDay } from "@/features/workouts/actions";
import { ExerciseThumb } from "@/features/workouts/components/exercise-thumb";
import { BackLink, ErrorBanner, Skeleton } from "@/features/workouts/components/shared";
import {
  getDay,
  getDayExerciseIds,
  searchExercises,
  type ExerciseRow,
  type MuscleGroupDb,
} from "@/features/workouts/queries";
import { sanitizeExerciseSearch, uuidSchema } from "@/features/workouts/schemas";

export const metadata = { title: "Add exercises" };

type Search = { muscle?: string; q?: string; error?: string };

async function Picker({
  params,
  searchParams,
}: {
  params: Promise<{ dayId: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ dayId }, sp] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(dayId).success) notFound();
  const day = await getDay(dayId);
  if (!day) notFound();

  const muscle = (MUSCLE_GROUPS as readonly string[]).includes(sp.muscle ?? "")
    ? (sp.muscle as MuscleGroupDb)
    : undefined;
  const q = sanitizeExerciseSearch(sp.q ?? "");
  const [results, inDay, recent] = await Promise.all([
    searchExercises({ muscle, q }),
    getDayExerciseIds(dayId),
    // only on the plain list: a search or filter means the person is looking for something specific
    muscle || q ? Promise.resolve([] as ExerciseRow[]) : getRecentlyUsed(6),
  ]);
  const base = `/workout/days/${dayId}/add`;
  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-sm border px-3 font-heading text-base tracking-[0.08em] uppercase ${
      active
        ? "border-titanium bg-carbon-raised text-platinum"
        : "border-gunmetal text-steel hover:border-steel hover:text-platinum"
    }`;
  const withQ = (m?: string) => {
    const p = new URLSearchParams();
    if (m) p.set("muscle", m);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };

  const row = (e: ExerciseRow) => {
    const added = inDay.has(e.id);
    return (
      <li key={e.id} className="flex items-center gap-3 steel-panel p-2">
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
              {e.owner_id ? " · yours" : ""}
            </span>
          </span>
        </Link>
        {added ? (
          <span className="inline-flex h-11 min-w-24 items-center justify-center gap-1 px-3 font-heading text-base text-titanium">
            <Check className="size-4" aria-hidden /> Added
          </span>
        ) : (
          <form action={addExerciseToDay}>
            <input type="hidden" name="dayId" value={dayId} />
            <input type="hidden" name="exerciseId" value={e.id} />
            <input type="hidden" name="muscle" value={muscle ?? ""} />
            <input type="hidden" name="q" value={q} />
            <Button type="submit" size="md" aria-label={`Add ${e.name}`} className="min-w-24">
              <Plus aria-hidden /> Add
            </Button>
          </form>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <ErrorBanner code={sp.error} />
      <p className="text-sm text-steel">
        Adding to <span className="text-platinum">{day.name}</span> · {inDay.size}{" "}
        {inDay.size === 1 ? "exercise" : "exercises"} so far
      </p>

      <form role="search" className="flex gap-2">
        {muscle && <input type="hidden" name="muscle" value={muscle} />}
        <label htmlFor="q" className="sr-only">
          Search exercises
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Search exercises"
          autoComplete="off"
          className="h-12 min-w-0 flex-1 rounded-sm border border-gunmetal bg-obsidian px-3 text-platinum placeholder:text-steel/70 hover:border-steel focus-visible:border-titanium focus-visible:outline-none"
        />
        <Button type="submit" variant="outline" size="lg" aria-label="Search">
          <Search aria-hidden />
        </Button>
      </form>

      <nav
        aria-label="Filter by muscle group"
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <Link href={withQ()} className={chip(!muscle)} aria-current={!muscle ? "true" : undefined}>
          All
        </Link>
        {MUSCLE_GROUPS.map((m) => (
          <Link
            key={m}
            href={withQ(m)}
            className={chip(muscle === m)}
            aria-current={muscle === m ? "true" : undefined}
          >
            {MUSCLE_LABEL[m]}
          </Link>
        ))}
      </nav>

      {recent.length > 0 && (
        <section className="space-y-2" aria-labelledby="recent">
          <h3 id="recent" className="label-caps">
            Recently used
          </h3>
          <ul className="space-y-2" aria-label="Recently used exercises">
            {recent.map(row)}
          </ul>
          <h3 className="pt-2 label-caps">All exercises</h3>
        </section>
      )}

      <ul className="space-y-2" aria-label="Exercises">
        {results.map(row)}
        {results.length === 0 && (
          <li className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
            No exercise matches{q ? ` “${q}”` : ""}. Try a shorter word or another muscle group.
          </li>
        )}
      </ul>

      <div className="space-y-2 rounded-sm border border-dashed border-gunmetal p-3">
        <p className="text-sm text-steel">Not in the list?</p>
        <Link
          href="/exercises/new"
          className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}
        >
          <Plus aria-hidden /> Create your own exercise
        </Link>
      </div>

      <div className="sticky bottom-20 pt-2 lg:bottom-4">
        <Link
          href={`/workout/days/${dayId}`}
          className="flex h-14 w-full items-center justify-center rounded-sm border border-titanium bg-obsidian font-heading text-xl tracking-[0.06em] text-platinum hover:bg-carbon-raised"
        >
          Done
        </Link>
      </div>
    </div>
  );
}

export default function Page({ params, searchParams }: PageProps<"/workout/days/[dayId]/add">) {
  return (
    <>
      <Suspense fallback={null}>
        <PickerBack params={params} />
      </Suspense>
      <PageHeader title="Add exercises" eyebrow="Exercise library" page="workout" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Picker params={params} searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </>
  );
}

async function PickerBack({ params }: { params: Promise<{ dayId: string }> }) {
  const { dayId } = await params;
  return (
    <BackLink href={uuidSchema.safeParse(dayId).success ? `/workout/days/${dayId}` : "/workout"}>
      Back to workout day
    </BackLink>
  );
}
