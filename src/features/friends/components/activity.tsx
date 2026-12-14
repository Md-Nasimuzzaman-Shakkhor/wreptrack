import Link from "next/link";
import { Trophy } from "lucide-react";
import { UserAvatar } from "@/components/app-shell/user-avatar";
import { formatDay } from "@/features/sessions/weight";
import type { RankedRow } from "../logic";
import { relativeDay } from "../logic";
import type { FeedItem } from "../rows";
import { sectionHeading } from "./people";

const panel = "steel-panel p-4";

/** "RAHIM — BACK + BICEPS — COMPLETED TODAY". Only finished workouts, never any weights. */
export function FeedSection({ items, today }: { items: FeedItem[]; today: string }) {
  return (
    <section className="space-y-3">
      <h2 className={sectionHeading}>Friends&apos; activity</h2>
      {items.length === 0 ? (
        <p className={`${panel} text-sm text-steel`}>
          Nothing in the last 7 days. When a friend finishes a workout, it appears here.
        </p>
      ) : (
        <ul className={`${panel} divide-y divide-gunmetal/60`}>
          {items.map((it, i) => (
            <li key={`${it.userId}-${it.date}-${i}`} className="py-3 first:pt-0 last:pb-0">
              <Link
                href={`/friends/${it.userId}`}
                className="flex min-h-11 items-center gap-3 rounded-sm hover:text-platinum"
              >
                <UserAvatar path={it.avatarPath} name={it.displayName} className="size-11 text-xl" />
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-lg leading-tight tracking-[0.04em] text-platinum uppercase">
                    <span className="break-words">{it.displayName}</span> —{" "}
                    <span className="break-words">{it.title}</span>
                  </span>
                  <span className="block text-sm text-steel">
                    Completed {relativeDay(it.date, today).toLowerCase()} · {it.exercises}{" "}
                    {it.exercises === 1 ? "exercise" : "exercises"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** This week's consistency (completed ÷ weekly target, max 100%). Never ranked by how heavy anyone lifts. */
export function LeaderboardSection({ week, rows }: { week: string; rows: RankedRow[] }) {
  const alone = rows.length <= 1;
  return (
    <section className="space-y-3">
      <h2 className={sectionHeading}>
        <Trophy className="mr-2 inline size-5 align-[-2px]" aria-hidden />
        This week&apos;s consistency
      </h2>
      <p className="-mt-1 text-sm text-steel">
        Week of {formatDay(week)} · workouts finished compared with each person&apos;s own weekly goal.
      </p>
      <ol className={`${panel} space-y-3`}>
        {rows.map((r) => (
          <li key={r.userId} className="flex items-center gap-3">
            <span className="w-7 shrink-0 text-center font-numeric text-3xl leading-none text-platinum">
              {r.rank}
            </span>
            <UserAvatar path={r.avatarPath} name={r.displayName} className="size-10 text-lg" />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-semibold text-platinum">
                  {r.isMe ? "You" : r.displayName}
                </span>
                <span className="shrink-0 font-numeric text-2xl leading-none text-platinum">
                  {r.percent}%
                </span>
              </p>
              <div
                className="mt-1 h-1.5 overflow-hidden rounded-sm bg-gunmetal"
                role="img"
                aria-label={`${r.percent} percent`}
              >
                <div className="h-full bg-titanium" style={{ width: `${r.percent}%` }} />
              </div>
              <p className="mt-0.5 text-xs text-steel">
                {r.completed} of {r.target} {r.target === 1 ? "workout" : "workouts"}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {alone && (
        <p className="text-sm text-steel">
          Only you so far. Friends who share their activity join this list automatically.
        </p>
      )}
    </section>
  );
}
