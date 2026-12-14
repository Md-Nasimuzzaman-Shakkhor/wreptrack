"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { LineChart } from "lucide-react";
import {
  describeChange,
  formatNumber,
  formatWeight,
  fromKg,
  type Convention,
  type Unit,
} from "@/features/sessions/weight";
import {
  filterRange,
  formatFullDay,
  markRecords,
  RANGES,
  summarise,
  toChartData,
  type HistoryPoint,
  type RangeKey,
} from "../logic";
import { ProgressChartLazy } from "./progress-chart-lazy";

const PAGE = 10;

const noSubscribe = () => () => {};
/** The phone's own local date. The server snapshot is "", so the first paint matches the server exactly. */
function localToday(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function Stat({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <div className="min-w-0 steel-panel p-3">
      <p className="label-caps">{label}</p>
      <div className="mt-1 font-numeric text-3xl leading-none text-platinum">{children}</div>
      {note && <p className="mt-1 truncate text-xs text-steel">{note}</p>}
    </div>
  );
}

export function ProgressPanel({
  points,
  unit,
  convention,
  truncated,
}: {
  /** All completed workouts with this exercise, oldest first */
  points: HistoryPoint[];
  /** the user's preferred unit: chart axis and differences are shown in it */
  unit: Unit;
  convention: Convention;
  truncated: boolean;
}) {
  const [range, setRange] = useState<RangeKey>("all");
  const [shown, setShown] = useState(PAGE);
  const today = useSyncExternalStore(noSubscribe, localToday, () => "");

  // Latest, previous, best and records always look at the WHOLE history; the range only narrows the chart and list.
  const all = useMemo(() => summarise(points, convention, unit), [points, convention, unit]);
  const records = useMemo(() => markRecords(points, convention), [points, convention]);
  const recordIds = useMemo(
    () => new Set(points.filter((_, i) => records[i]).map((p) => p.sessionId)),
    [points, records],
  );
  const indexById = useMemo(() => new Map(points.map((p, i) => [p.sessionId, i])), [points]);
  const inRange = useMemo(() => filterRange(points, range, today), [points, range, today]);
  const chart = useMemo(
    () => toChartData(inRange, unit, all.best?.sessionId ?? null),
    [inRange, unit, all.best?.sessionId],
  );
  const newestFirst = useMemo(() => [...inRange].reverse(), [inRange]);

  const latest = all.latest;
  const best = all.best;
  const rangeName = RANGES.find((r) => r.key === range)?.name ?? "";
  const summaryText =
    inRange.length === 0
      ? "No workouts in this period."
      : `Line chart of ${inRange.length} ${inRange.length === 1 ? "workout" : "workouts"}, ` +
        `from ${formatFullDay(inRange[0].date)} to ${formatFullDay(inRange.at(-1)!.date)}. ` +
        `Latest ${formatWeight(latest!.weight, latest!.unit)}.`;

  return (
    <section className="space-y-4" aria-labelledby="progress">
      <h3 id="progress" className="flex items-center gap-2 label-caps">
        <LineChart className="size-4" aria-hidden /> Your progress
      </h3>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Latest" note={formatFullDay(latest!.date)}>
          {formatWeight(latest!.weight, latest!.unit)}
        </Stat>
        <Stat label="Personal best" note={formatFullDay(best!.date)}>
          <span aria-hidden>◆ </span>
          {formatWeight(best!.weight, best!.unit)}
        </Stat>
        <Stat label="Previous" note={all.previous ? formatFullDay(all.previous.date) : undefined}>
          {all.previous ? (
            formatWeight(all.previous.weight, all.previous.unit)
          ) : (
            <span className="text-steel">None yet</span>
          )}
        </Stat>
        <Stat label="Change">
          {all.change ? (
            <>
              <span aria-hidden>{all.change.symbol} </span>
              {all.change.amount}
            </>
          ) : (
            <span className="text-steel">First workout</span>
          )}
        </Stat>
      </div>
      {all.change && <p className="text-sm text-steel">{all.change.text}.</p>}

      <div role="group" aria-label="Time range" className="flex gap-2">
        {RANGES.map((r) => (
          <button
            key={r.key}
            type="button"
            aria-pressed={range === r.key}
            aria-label={r.name}
            onClick={() => {
              setRange(r.key);
              setShown(PAGE);
            }}
            className={`flex min-h-11 flex-1 items-center justify-center rounded-sm border font-heading text-base tracking-[0.08em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-titanium ${
              range === r.key
                ? "border-titanium bg-carbon-raised text-platinum"
                : "border-gunmetal text-steel hover:border-steel hover:text-platinum"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {inRange.length === 0 ? (
        <p className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
          No workouts with this exercise in the last {rangeName.toLowerCase()}. Pick a longer range to see
          your history.
        </p>
      ) : (
        <div className="steel-panel p-2 sm:p-3">
          <ProgressChartLazy data={chart} unit={unit} summary={summaryText} />
          <p className="px-1 pt-2 text-xs text-steel">
            {inRange.length} {inRange.length === 1 ? "workout" : "workouts"} · {rangeName}
            {inRange.length > 1 &&
              ` · ${formatNumber(fromKg(inRange[0].weightKg, unit))} → ${formatNumber(fromKg(inRange.at(-1)!.weightKg, unit))} ${unit}`}
            {" · ◆ best · ◯ latest"}
          </p>
        </div>
      )}

      {truncated && (
        <p className="text-xs text-steel">Showing your latest 1,000 workouts with this exercise.</p>
      )}

      {inRange.length > 0 && (
        <div className="space-y-2">
          <h4 className="label-caps">History</h4>
          <ul className="divide-y divide-gunmetal border border-gunmetal" aria-label="Workout history">
            {newestFirst.slice(0, shown).map((p) => {
              const i = indexById.get(p.sessionId) ?? 0;
              const prev = i > 0 ? points[i - 1] : null;
              const change = prev
                ? describeChange({ prevKg: prev.weightKg, curKg: p.weightKg, unit, convention })
                : null;
              return (
                <li key={p.sessionId}>
                  <Link
                    href={`/workout/session/${p.sessionId}`}
                    className="flex min-h-14 items-center justify-between gap-3 px-3 py-2 hover:bg-carbon focus-visible:bg-carbon focus-visible:outline-none"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm text-steel">{formatFullDay(p.date)}</span>
                      <span className="font-numeric text-2xl leading-none text-platinum">
                        {formatWeight(p.weight, p.unit)}
                      </span>
                      {p.unit !== unit && (
                        <span className="ml-2 text-xs text-steel">
                          ≈ {formatNumber(fromKg(p.weightKg, unit))} {unit}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-right text-sm text-titanium">
                      {recordIds.has(p.sessionId) && (
                        <span className="mb-0.5 block font-heading tracking-[0.1em] text-platinum uppercase">
                          ◆ Record
                        </span>
                      )}
                      {change ? (
                        <span>
                          <span aria-hidden>{change.symbol} </span>
                          {change.amount}
                          <span className="sr-only">. {change.text}</span>
                        </span>
                      ) : (
                        <span className="text-steel">First time</span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {newestFirst.length > shown && (
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="flex min-h-11 w-full items-center justify-center rounded-sm border border-gunmetal font-heading text-base tracking-[0.08em] text-titanium uppercase hover:border-steel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-titanium"
            >
              Show more ({newestFirst.length - shown} older)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
