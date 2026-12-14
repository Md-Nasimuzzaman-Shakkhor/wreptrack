import Link from "next/link";
import { Suspense } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { buttonVariants, Button } from "@/components/ui/button";
import { EQUIPMENT_LABEL, EQUIPMENT_LIST, MUSCLE_GROUPS, MUSCLE_LABEL } from "@/content/exercise-catalog";
import { getRecentlyUsed } from "@/features/progress/queries";
import { ExerciseThumb } from "@/features/workouts/components/exercise-thumb";
import { BackLink, ErrorBanner, Skeleton } from "@/features/workouts/components/shared";
import { searchExercises, type EquipmentDb, type MuscleGroupDb } from "@/features/workouts/queries";
import { sanitizeExerciseSearch } from "@/features/workouts/schemas";

export const metadata = { title: "Exercise library" };

type Search = { muscle?: string; equipment?: string; q?: string; deleted?: string; error?: string };

const chip = (active: boolean) =>
  `inline-flex min-h-11 shrink-0 items-center rounded-sm border px-3 font-heading text-base tracking-[0.08em] uppercase ${
    active
      ? "border-titanium bg-carbon-raised text-platinum"
      : "border-gunmetal text-steel hover:border-steel hover:text-platinum"
  }`;

async function Library({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const muscle = (MUSCLE_GROUPS as readonly string[]).includes(sp.muscle ?? "")
    ? (sp.muscle as MuscleGroupDb)
    : undefined;
  const equipment = (EQUIPMENT_LIST as readonly string[]).includes(sp.equipment ?? "")
    ? (sp.equipment as EquipmentDb)
    : undefined;
  const q = sanitizeExerciseSearch(sp.q ?? "");
  const [results, recent] = await Promise.all([
    searchExercises({ muscle, equipment, q }),
    // only on the plain list: a search or filter means the person is looking for something specific
    muscle || equipment || q ? Promise.resolve([]) : getRecentlyUsed(8),
  ]);

  const href = (next: { muscle?: string | null; equipment?: string | null }) => {
    const p = new URLSearchParams();
    const m = next.muscle === undefined ? muscle : next.muscle;
    const e = next.equipment === undefined ? equipment : next.equipment;
    if (m) p.set("muscle", m);
    if (e) p.set("equipment", e);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/exercises?${s}` : "/exercises";
  };

  return (
    <div className="space-y-5">
      {sp.deleted && (
        <p
          role="status"
          className="rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
        >
          ✓ Exercise deleted.
        </p>
      )}
      <ErrorBanner code={sp.error} />

      <form role="search" className="flex gap-2">
        {muscle && <input type="hidden" name="muscle" value={muscle} />}
        {equipment && <input type="hidden" name="equipment" value={equipment} />}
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
        <Link
          href={href({ muscle: null })}
          className={chip(!muscle)}
          aria-current={!muscle ? "true" : undefined}
        >
          All muscles
        </Link>
        {MUSCLE_GROUPS.map((m) => (
          <Link
            key={m}
            href={href({ muscle: m })}
            className={chip(muscle === m)}
            aria-current={muscle === m ? "true" : undefined}
          >
            {MUSCLE_LABEL[m]}
          </Link>
        ))}
      </nav>
      <nav
        aria-label="Filter by equipment"
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <Link
          href={href({ equipment: null })}
          className={chip(!equipment)}
          aria-current={!equipment ? "true" : undefined}
        >
          Any equipment
        </Link>
        {EQUIPMENT_LIST.map((e) => (
          <Link
            key={e}
            href={href({ equipment: e })}
            className={chip(equipment === e)}
            aria-current={equipment === e ? "true" : undefined}
          >
            {EQUIPMENT_LABEL[e]}
          </Link>
        ))}
      </nav>

      {recent.length > 0 && (
        <section className="space-y-2" aria-labelledby="recent">
          <h3 id="recent" className="label-caps">
            Recently used
          </h3>
          <ul
            className="-mx-4 flex [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
            aria-label="Recently used exercises"
          >
            {recent.map((e) => (
              <li key={e.id} className="w-28 shrink-0">
                <Link
                  href={`/exercises/${e.slug}`}
                  className="block steel-panel p-1.5 hover:border-titanium focus-visible:border-titanium focus-visible:outline-none"
                >
                  <ExerciseThumb
                    muscle={e.muscle_group}
                    src={e.illustration_path}
                    name={e.name}
                    className="w-full"
                    size={160}
                  />
                  <p className="mt-1 line-clamp-2 min-h-[2.2rem] font-heading text-base leading-tight text-platinum">
                    {e.name}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-sm text-steel" aria-live="polite">
        {results.length} {results.length === 1 ? "exercise" : "exercises"}
      </p>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Exercises">
        {results.map((e, i) => (
          <li key={e.id}>
            <Link
              href={`/exercises/${e.slug}`}
              className="block steel-panel p-2 hover:border-titanium focus-visible:border-titanium focus-visible:outline-none"
            >
              <ExerciseThumb
                muscle={e.muscle_group}
                src={e.illustration_path}
                name={e.name}
                className="w-full"
                size={320}
                priority={i < 4}
              />
              <p className="mt-2 line-clamp-2 min-h-[2.6rem] font-heading text-xl leading-tight text-platinum">
                {e.name}
              </p>
              <p className="truncate text-xs text-steel">
                {MUSCLE_LABEL[e.muscle_group]} · {EQUIPMENT_LABEL[e.equipment]}
                {e.owner_id ? " · yours" : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <div className="space-y-3 rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
          <p>No exercise matches{q ? ` “${q}”` : ""}. Try a shorter word or clear a filter.</p>
          <Link href="/exercises/new" className={buttonVariants({ variant: "outline", size: "md" })}>
            Create your own
          </Link>
        </div>
      )}
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/exercises">) {
  return (
    <>
      <BackLink href="/workout">Workout</BackLink>
      <PageHeader title="Exercise library" eyebrow="Illustrated library" page="workout">
        <Link href="/exercises/new" className={buttonVariants({ variant: "outline", size: "md" })}>
          <Plus aria-hidden /> Create your own
        </Link>
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Library searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </>
  );
}
