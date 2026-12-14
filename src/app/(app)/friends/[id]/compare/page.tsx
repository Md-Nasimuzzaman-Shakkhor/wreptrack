import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EyeOff } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { MUSCLE_LABEL, type MuscleGroup } from "@/content/exercise-catalog";
import { CompareChartLazy } from "@/features/friends/components/compare-chart";
import { LoadError } from "@/features/friends/components/notice";
import { compareBest, mergeSeries } from "@/features/friends/logic";
import {
  getCommonExercises,
  getComparison,
  getFriendHistory,
  getMemberProfile,
} from "@/features/friends/queries";
import { uuidSchema } from "@/features/friends/schemas";
import type { SideSummary } from "@/features/friends/rows";
import { getExerciseHistory } from "@/features/progress/queries";
import { formatDay, formatWeight } from "@/features/sessions/weight";
import { ExerciseThumb } from "@/features/workouts/components/exercise-thumb";
import { getExerciseBySlug } from "@/features/workouts/queries";
import { exerciseSlugSchema } from "@/features/workouts/schemas";
import { BackLink, Skeleton } from "@/features/workouts/components/shared";
import { requireOnboardedProfile } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Compare lifts" };

type Search = { exercise?: string };

function Side({ title, s }: { title: string; s: SideSummary | null }) {
  return (
    <div className="min-w-0 steel-panel p-4">
      <p className="truncate label-caps">{title}</p>
      {s ? (
        <>
          <p className="mt-1 font-numeric text-4xl leading-none text-platinum">
            {formatWeight(s.bestWeight, s.bestUnit)}
          </p>
          <p className="text-xs text-steel">best</p>
          <p className="mt-2 text-sm text-titanium">
            Latest {formatWeight(s.latestWeight, s.latestUnit)} · {formatDay(s.latestDate)}
          </p>
          <p className="text-xs text-steel">
            in {s.times} {s.times === 1 ? "workout" : "workouts"}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-steel">Nothing logged yet.</p>
      )}
    </div>
  );
}

async function Body({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const me = await requireOnboardedProfile();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(id).success) notFound();
  const res = await getMemberProfile(id);
  if (res.status === "error") return <LoadError what="this profile" />;
  if (res.status === "missing") notFound();
  const friend = res.profile;
  if (friend.relation === "self") redirect("/profile");
  const back = `/friends/${friend.id}`;

  if (!friend.weightsVisible)
    return (
      <div className="flex items-start gap-3 steel-panel p-4 text-sm text-steel">
        <EyeOff className="mt-0.5 size-5 shrink-0" aria-hidden />
        <p>
          {friend.displayName} hasn&apos;t shared their weights, so there is nothing to compare. WRepTrack
          never shows anyone&apos;s weights unless they choose to share them.
        </p>
      </div>
    );

  const common = await getCommonExercises(friend.id);
  if (common === null) return <LoadError what="your shared exercises" />;
  if (common.length === 0)
    return (
      <div className="steel-panel p-4 text-sm text-steel">
        You and {friend.displayName} haven&apos;t both logged the same exercise yet. Once you each save a
        weight for the same exercise, it shows up here.
      </div>
    );

  const slug =
    typeof sp.exercise === "string" && exerciseSlugSchema.safeParse(sp.exercise).success ? sp.exercise : null;
  const picked = slug ? common.find((c) => c.slug === slug) : undefined;

  const chips = (
    <ul className="flex flex-wrap gap-2" aria-label="Exercises you both have">
      {common.map((c) => (
        <li key={c.id}>
          <Link
            href={`${back}/compare?exercise=${c.slug}`}
            aria-current={picked?.id === c.id ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-sm border px-3 text-sm",
              picked?.id === c.id
                ? "border-titanium bg-carbon-raised text-platinum"
                : "border-gunmetal text-titanium hover:border-steel",
            )}
          >
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
  );
  if (!picked)
    return (
      <div className="space-y-4">
        <p className="text-sm text-steel">Pick an exercise you both have logged.</p>
        {chips}
      </div>
    );

  const ex = await getExerciseBySlug(picked.slug);
  if (!ex) notFound();
  const [cmp, theirs, mine] = await Promise.all([
    getComparison(friend.id, ex.id),
    friend.chartsVisible ? getFriendHistory(friend.id, ex.id) : Promise.resolve([]),
    getExerciseHistory(ex.id),
  ]);
  if (cmp === null || theirs === null) return <LoadError what="this comparison" />;

  const verdict =
    cmp.me && cmp.friend
      ? compareBest({
          mineKg: cmp.me.bestKg,
          theirKg: cmp.friend.bestKg,
          unit: me.weight_unit,
          convention: ex.tracking_convention,
        })
      : null;
  const data = mergeSeries(mine.points, theirs, me.weight_unit);
  const assisted = ex.tracking_convention === "assistance";

  return (
    <div className="space-y-6">
      {chips}
      <div className="flex items-center gap-4 steel-panel p-3">
        <ExerciseThumb
          src={ex.illustration_path}
          name={ex.name}
          className="size-16 shrink-0"
          muscle={ex.muscle_group as MuscleGroup}
        />
        <div className="min-w-0">
          <p className="font-heading text-2xl text-platinum">{ex.name}</p>
          <p className="text-xs text-steel">
            {MUSCLE_LABEL[ex.muscle_group as MuscleGroup] ?? ex.muscle_group}
            {assisted ? " · lower assistance is stronger" : ""}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Side title="You" s={cmp.me} />
        <Side title={friend.displayName} s={cmp.friend} />
      </div>

      {verdict && (
        <p className="flex items-center gap-3 steel-panel p-4" role="status">
          <span className="font-heading text-3xl text-platinum" aria-hidden>
            {verdict.symbol}
          </span>
          <span className="text-sm text-platinum">
            {verdict.ahead === null ? "Level — same best weight." : verdict.text + "."}
            <span className="block text-xs text-steel">Compares best weights, worked out in kilograms.</span>
          </span>
        </p>
      )}

      {friend.chartsVisible && data.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-heading text-2xl tracking-[0.06em] text-platinum uppercase">Over time</h2>
          <div className="steel-panel p-3">
            <CompareChartLazy
              data={data}
              unit={me.weight_unit}
              friendName={friend.displayName}
              summary={`Weights over time for ${ex.name}: you and ${friend.displayName}, in ${me.weight_unit}.`}
            />
            <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-steel">
              <span>● You (solid line)</span>
              <span>■ {friend.displayName} (dashed line)</span>
            </p>
          </div>
        </section>
      ) : (
        <p className="flex items-start gap-2 text-sm text-steel">
          <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
          {friend.displayName} doesn&apos;t share their progress charts, so only the best and latest weights
          are shown.
        </p>
      )}
    </div>
  );
}

export default function ComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <>
      <Suspense fallback={<div className="mb-4 h-11" />}>
        <BackToProfile params={params} />
      </Suspense>
      <PageHeader title="Compare lifts" eyebrow="You vs a friend" page="friends" />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Body params={params} searchParams={searchParams} />
      </Suspense>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}

async function BackToProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BackLink href={uuidSchema.safeParse(id).success ? `/friends/${id}` : "/friends"}>Profile</BackLink>;
}
