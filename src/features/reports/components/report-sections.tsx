import Link from "next/link";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { addMonths, longDay, monthLabel } from "@/features/home/dates";
import { formatDay, formatWeight } from "@/features/sessions/weight";
import { cn } from "@/lib/utils";
import { FIRST_REPORT_MONTH, type CountComparison, type ExerciseSummary, type MonthReport } from "../logic";

const panel = "steel-panel p-4";
const heading = "font-heading text-2xl tracking-[0.06em] text-platinum uppercase";
const arrow =
  "inline-flex size-11 items-center justify-center rounded-sm border border-gunmetal text-titanium hover:border-steel hover:text-platinum focus-visible:border-titanium focus-visible:outline-none";
const arrowOff =
  "inline-flex size-11 items-center justify-center rounded-sm border border-gunmetal/40 text-gunmetal";

export function MonthNav({ month, currentMonth }: { month: string; currentMonth: string }) {
  const prev = addMonths(month, -1);
  const next = addMonths(month, 1);
  const canPrev = prev >= FIRST_REPORT_MONTH;
  const canNext = next <= currentMonth;
  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Report month">
      {canPrev ? (
        <Link
          href={`/progress?month=${prev}`}
          className={arrow}
          aria-label={`Previous month, ${monthLabel(prev)}`}
        >
          <ChevronLeft aria-hidden />
        </Link>
      ) : (
        <span className={arrowOff} aria-hidden>
          <ChevronLeft />
        </span>
      )}
      <div className="min-w-0 text-center">
        <p className="label-caps">Monthly report</p>
        <h2 className="truncate font-display text-3xl text-platinum">{monthLabel(month)}</h2>
      </div>
      {canNext ? (
        <Link
          href={`/progress?month=${next}`}
          className={arrow}
          aria-label={`Next month, ${monthLabel(next)}`}
        >
          <ChevronRight aria-hidden />
        </Link>
      ) : (
        <span className={arrowOff} aria-hidden>
          <ChevronRight />
        </span>
      )}
    </nav>
  );
}

function Stat({ label, value, note, text }: { label: string; value: string; note?: string; text?: boolean }) {
  return (
    <div className="steel-panel p-3">
      <p className="label-caps">{label}</p>
      {/* numbers are big; a workout NAME is shown smaller and may wrap to two lines instead of being cut off */}
      <p
        className={cn(
          "mt-1 text-platinum",
          text
            ? "line-clamp-2 font-heading text-2xl leading-tight break-words"
            : "truncate font-numeric text-4xl leading-none",
        )}
      >
        {value}
      </p>
      {note && <p className="mt-1 text-xs break-words text-steel">{note}</p>}
    </div>
  );
}

export function ReportSummary({
  report,
  target,
  comparison,
}: {
  report: MonthReport;
  target: number;
  comparison: CountComparison | null;
}) {
  const avg = report.averageConsistency;
  return (
    <section aria-label="Month summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat
        label="Workouts"
        value={String(report.workouts)}
        note={comparison ? `${comparison.symbol} ${comparison.text}` : "completed this month"}
      />
      <Stat label="Training days" value={String(report.trainingDays)} note="days with a workout" />
      <Stat
        label="Consistency"
        value={avg === null ? "—" : `${avg}%`}
        note={
          avg === null
            ? "after the first full week"
            : `${report.weeksOnTarget} of ${report.finishedWeeks} ${report.finishedWeeks === 1 ? "week" : "weeks"} on target (${target}/wk)`
        }
      />
      <Stat
        label="Most done"
        value={report.mostFrequent ? report.mostFrequent.title : "—"}
        text={report.mostFrequent !== null}
        note={report.mostFrequent ? `${report.mostFrequent.count}× this month` : "no workouts yet"}
      />
    </section>
  );
}

export function WeeklyConsistency({ report, target }: { report: MonthReport; target: number }) {
  return (
    <section className={panel} aria-labelledby="weekly">
      <h2 id="weekly" className={heading}>
        Week by week
      </h2>
      <p className="mt-1 text-xs text-steel">
        Monday to Sunday, against your target of {target} {target === 1 ? "workout" : "workouts"} a week. A
        week still in progress is shown but not averaged.
      </p>
      {report.weeks.length === 0 ? (
        <p className="mt-3 text-sm text-steel">No week of this month has started yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {report.weeks.map((w) => (
            <li key={w.start}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-titanium">
                  {formatDay(w.start)} – {formatDay(w.end)}
                  {w.state === "current" && <span className="ml-2 text-xs text-steel">in progress</span>}
                </span>
                <span className="flex items-center gap-1.5 font-numeric text-xl text-platinum">
                  {w.metTarget && <Check className="size-4" aria-label="Target met" />}
                  {w.count} / {target}
                </span>
              </div>
              <div
                className="mt-1 h-2 rounded-sm bg-gunmetal/60"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={w.percent}
                aria-label={`Week of ${longDay(w.start)}: ${w.count} of ${target} workouts, ${w.percent} percent`}
              >
                <div className="h-full rounded-sm bg-titanium" style={{ width: `${w.percent}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const STATUS_WORD: Record<ExerciseSummary["status"], string> = {
  improved: "Improved",
  unchanged: "Unchanged",
  reduced: "Reduced",
  new: "First time",
};

export function ExerciseProgress({ report }: { report: MonthReport }) {
  const c = report.counts;
  return (
    <section className={panel} aria-labelledby="exercise-progress">
      <h2 id="exercise-progress" className={heading}>
        Exercise progress
      </h2>
      {report.exercises.length === 0 ? (
        <p className="mt-2 text-sm text-steel">No exercise was recorded in a completed workout this month.</p>
      ) : (
        <>
          <p className="mt-1 text-xs text-steel">
            Each exercise&apos;s last weight this month against its last weight before the month.
          </p>
          <ul className="mt-3 grid grid-cols-4 gap-2 text-center" aria-label="Totals">
            {(
              [
                ["▲", "Improved", c.improved],
                ["=", "Unchanged", c.unchanged],
                ["▼", "Reduced", c.reduced],
                ["◇", "First time", c.new],
              ] as const
            ).map(([sym, label, n]) => (
              <li key={label} className="rounded-sm border border-gunmetal py-2">
                <p className="font-numeric text-3xl leading-none text-platinum">{n}</p>
                <p className="mt-1 text-[11px] text-steel">
                  <span aria-hidden>{sym} </span>
                  {label}
                </p>
              </li>
            ))}
          </ul>
          <ul className="mt-2 divide-y divide-gunmetal/70">
            {report.exercises.map((e) => (
              <li key={e.exerciseId}>
                <Link
                  href={`/exercises/${e.slug}`}
                  className="flex min-h-14 items-center justify-between gap-3 py-2 focus-visible:text-platinum focus-visible:outline-none"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-heading text-xl text-platinum">{e.name}</span>
                    <span className="block text-xs text-steel">
                      {e.count}× · last {formatWeight(e.last.weight, e.last.unit)}
                      {e.best.sessionId !== e.last.sessionId &&
                        ` · best ${formatWeight(e.best.weight, e.best.unit)}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    {e.change ? (
                      <>
                        <span className="block font-numeric text-xl text-platinum">
                          {e.change.symbol} {e.change.amount}
                        </span>
                        <span className="block text-xs text-steel">{STATUS_WORD[e.status]}</span>
                      </>
                    ) : (
                      <span className="text-xs text-steel">{STATUS_WORD.new}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function MonthRecords({ report }: { report: MonthReport }) {
  return (
    <section className={panel} aria-labelledby="month-records">
      <h2 id="month-records" className={heading}>
        Personal records
      </h2>
      {report.records.length === 0 ? (
        <p className="mt-2 text-sm text-steel">
          No new personal best this month. A record needs to beat every earlier workout of that exercise.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-gunmetal/70">
          {report.records.map((r) => (
            <li key={`${r.sessionId}-${r.exerciseId}`}>
              <Link
                href={`/exercises/${r.slug}`}
                className="flex min-h-14 items-center justify-between gap-3 py-2 focus-visible:text-platinum focus-visible:outline-none"
              >
                <span className="min-w-0">
                  <span className="block truncate font-heading text-xl text-platinum">{r.name}</span>
                  <span className="block text-xs text-steel">{formatDay(r.sessionDate)}</span>
                </span>
                <span className="shrink-0 text-right font-numeric text-2xl text-platinum">
                  <span aria-hidden>◆ </span>
                  {formatWeight(r.weight, r.unit)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function MonthSessions({ report }: { report: MonthReport }) {
  return (
    <section className={panel} aria-labelledby="month-sessions">
      <h2 id="month-sessions" className={heading}>
        Session history
      </h2>
      {report.sessions.length === 0 ? (
        <p className="mt-2 text-sm text-steel">No completed workout in this month.</p>
      ) : (
        <ul className="mt-2 divide-y divide-gunmetal/70">
          {report.sessions.map((s) => (
            <li key={s.id}>
              <Link
                href={`/workout/session/${s.id}`}
                className={cn(
                  "flex min-h-14 items-center justify-between gap-3 py-2 focus-visible:text-platinum focus-visible:outline-none",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-heading text-xl text-platinum">{s.title}</span>
                  <span className="block text-xs text-steel">{longDay(s.date)}</span>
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
