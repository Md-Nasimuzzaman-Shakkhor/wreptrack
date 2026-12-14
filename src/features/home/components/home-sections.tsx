import Link from "next/link";
import { ArrowRight, Dumbbell, MapPin, Play } from "lucide-react";
import { UserAvatar } from "@/components/app-shell/user-avatar";
import { buttonVariants } from "@/components/ui/button";
import { formatDay, formatWeight } from "@/features/sessions/weight";
import { cn } from "@/lib/utils";
import type { HomeGym, HomeSession } from "../queries";
import { latestProgression, recentRecords, type RecentRow } from "../progress";

const panel = "steel-panel p-4";
const heading = "font-heading text-2xl tracking-[0.06em] text-platinum uppercase";

export function HomeHero({
  name,
  username,
  avatarPath,
  gym,
}: {
  name: string | null;
  username: string | null;
  avatarPath: string | null;
  gym: HomeGym;
}) {
  return (
    <div className="flex items-center gap-4 steel-panel steel-brackets p-4">
      <UserAvatar path={avatarPath} name={name} className="size-16 shrink-0 text-3xl" />
      <div className="min-w-0">
        <p className="truncate font-display text-3xl leading-none text-platinum">{name ?? "Athlete"}</p>
        {username && <p className="truncate text-sm text-steel">@{username}</p>}
        {gym && (
          <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-titanium">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {gym.name}
              {gym.city ? ` · ${gym.city}` : ""}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

/** One big button: resume the unfinished workout, or go pick today's. */
export function TodayShortcut({ draft }: { draft: { id: string; title: string } | null }) {
  return (
    <Link
      href={draft ? `/workout/session/${draft.id}` : "/workout"}
      className={buttonVariants({ size: "lg", className: "h-14 w-full justify-between px-5 text-xl" })}
    >
      <span className="flex min-w-0 items-center gap-3">
        {draft ? <Play aria-hidden /> : <Dumbbell aria-hidden />}
        <span className="min-w-0 text-left">
          <span className="block truncate">{draft ? "Resume workout" : "Start today's workout"}</span>
          {draft && <span className="block truncate text-xs font-normal opacity-70">{draft.title}</span>}
        </span>
      </span>
      <ArrowRight aria-hidden />
    </Link>
  );
}

export function RecentWorkouts({ sessions }: { sessions: HomeSession[] }) {
  return (
    <section className={panel} aria-labelledby="recent-workouts">
      <h2 id="recent-workouts" className={heading}>
        Recent workouts
      </h2>
      {sessions.length === 0 ? (
        <p className="mt-2 text-sm text-steel">
          Nothing completed yet. Finish your first workout and it shows up here.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-gunmetal/70">
          {sessions.slice(0, 5).map((s) => (
            <li key={s.id}>
              <Link
                href={`/workout/session/${s.id}`}
                className="flex min-h-14 items-center justify-between gap-3 py-2 hover:text-platinum focus-visible:text-platinum focus-visible:outline-none"
              >
                <span className="min-w-0">
                  <span className="block truncate font-heading text-xl text-platinum">{s.title}</span>
                  <span className="block text-xs text-steel">{formatDay(s.date)}</span>
                </span>
                <span className="shrink-0 text-xs text-steel">
                  {s.exercises} {s.exercises === 1 ? "exercise" : "exercises"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function LatestProgression({ rows }: { rows: RecentRow[] }) {
  const p = latestProgression(rows, 6);
  return (
    <section className={panel} aria-labelledby="latest-progress">
      <h2 id="latest-progress" className={heading}>
        Latest progression
      </h2>
      {!p ? (
        <p className="mt-2 text-sm text-steel">
          Your last workout&apos;s weights appear here, compared with the time before.
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs text-steel">From your workout on {formatDay(p.sessionDate)}</p>
          <ul className="mt-2 divide-y divide-gunmetal/70">
            {p.items.map(({ row, change }) => (
              <li key={row.exerciseId}>
                <Link
                  href={`/exercises/${row.slug}`}
                  className="flex min-h-14 items-center justify-between gap-3 py-2 focus-visible:text-platinum focus-visible:outline-none"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-heading text-xl text-platinum">{row.name}</span>
                    <span className="block text-xs text-steel">{formatWeight(row.weight, row.unit)}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    {change ? (
                      <>
                        <span className="block font-numeric text-xl text-platinum">
                          {change.symbol} {change.amount}
                        </span>
                        <span className="block text-xs text-steel">{change.text}</span>
                      </>
                    ) : (
                      <span className="text-xs text-steel">First time</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {p.hidden > 0 && <p className="pt-1 text-xs text-steel">+ {p.hidden} more in that workout</p>}
        </>
      )}
    </section>
  );
}

export function RecentRecords({ rows }: { rows: RecentRow[] }) {
  const records = recentRecords(rows, 5);
  return (
    <section className={panel} aria-labelledby="recent-records">
      <h2 id="recent-records" className={heading}>
        Recent personal records
      </h2>
      {records.length === 0 ? (
        <p className="mt-2 text-sm text-steel">
          Beat your best weight on any exercise in the last 30 days and the new record shows here.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-gunmetal/70">
          {records.map((r) => (
            <li key={`${r.sessionId}-${r.exerciseId}`}>
              <Link
                href={`/exercises/${r.slug}`}
                className={cn(
                  "flex min-h-14 items-center justify-between gap-3 py-2 focus-visible:text-platinum focus-visible:outline-none",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-heading text-xl text-platinum">{r.name}</span>
                  <span className="block text-xs text-steel">{formatDay(r.sessionDate)}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-numeric text-2xl text-platinum">
                    <span aria-hidden>◆ </span>
                    {formatWeight(r.weight, r.unit)}
                  </span>
                  <span className="block text-xs text-steel">New best</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function LoadError({ what }: { what: string }) {
  return (
    <section className={panel} role="status">
      <p className="text-sm text-steel">
        We couldn&apos;t load {what} right now. Refresh the page to try again.
      </p>
    </section>
  );
}
