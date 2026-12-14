"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addMonths,
  consistencyPercent,
  countInMonth,
  countInWeek,
  localIsoDate,
  longDay,
  monthGrid,
  monthKey,
  monthLabel,
} from "../dates";

type Session = { id: string; date: string; title: string; exercises: number };

const noopSubscribe = () => () => {};
const WEEKDAYS = [
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
  ["S", "Sunday"],
] as const;

/**
 * This week, this month and the month calendar. "Today" is the date on the phone, so the week never rolls over at the
 * wrong hour. The server's date (UTC) is only used for the very first paint, then the browser's own date takes over.
 */
export function HomeOverview({
  serverToday,
  target,
  monthsBack,
  sessions,
}: {
  serverToday: string;
  target: number;
  monthsBack: number;
  sessions: Session[];
}) {
  const today = useSyncExternalStore(
    noopSubscribe,
    () => localIsoDate(),
    () => serverToday,
  );
  const thisMonth = monthKey(today);
  const oldest = addMonths(thisMonth, -monthsBack);

  const [chosenMonth, setChosenMonth] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const view = chosenMonth ?? thisMonth;

  const dates = sessions.map((s) => s.date);
  const doneThisWeek = countInWeek(dates, today);
  const percent = consistencyPercent(doneThisWeek, target);
  const doneThisMonth = countInMonth(dates, thisMonth);

  const byDate = new Map<string, Session[]>();
  for (const s of sessions) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);

  const go = (n: number) => {
    const next = addMonths(view, n);
    if (next < oldest || next > thisMonth) return;
    setChosenMonth(next);
    setSelected(null);
  };

  const grid = monthGrid(view);
  const picked = selected ? (byDate.get(selected) ?? []) : [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <section className="steel-panel p-4" aria-label="This week">
          <p className="label-caps">This week</p>
          <p className="mt-1 font-numeric text-5xl leading-none text-platinum">
            {doneThisWeek}
            <span className="text-2xl text-steel"> / {target}</span>
          </p>
          <div
            className="mt-3 h-1.5 w-full bg-gunmetal"
            role="progressbar"
            aria-label="Weekly consistency"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className="h-full bg-titanium" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-xs text-steel">
            <span className="font-numeric text-base text-titanium">{percent}%</span> consistency
          </p>
        </section>
        <section className="steel-panel p-4" aria-label="This month">
          <p className="label-caps">This month</p>
          <p className="mt-1 font-numeric text-5xl leading-none text-platinum">{doneThisMonth}</p>
          <p className="mt-3 text-xs text-steel">{doneThisMonth === 1 ? "workout" : "workouts"} completed</p>
        </section>
      </div>

      <section className="steel-panel p-1.5 sm:p-3" aria-label="Workout calendar">
        <div className="flex items-center justify-between px-1 pb-2">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={view <= oldest}
            aria-label="Previous month"
            className="inline-flex size-11 items-center justify-center rounded-sm text-titanium hover:bg-carbon-raised focus-visible:ring-1 focus-visible:ring-titanium focus-visible:outline-none disabled:opacity-30"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <h3 className="font-heading text-2xl tracking-[0.06em] text-platinum uppercase" aria-live="polite">
            {monthLabel(view)}
          </h3>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={view >= thisMonth}
            aria-label="Next month"
            className="inline-flex size-11 items-center justify-center rounded-sm text-titanium hover:bg-carbon-raised focus-visible:ring-1 focus-visible:ring-titanium focus-visible:outline-none disabled:opacity-30"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-px text-center" role="group" aria-label={monthLabel(view)}>
          {WEEKDAYS.map(([short, full], i) => (
            <abbr
              key={i}
              title={full}
              aria-hidden
              className="py-1 font-heading text-sm tracking-[0.1em] text-steel no-underline"
            >
              {short}
            </abbr>
          ))}
          {grid.flat().map((c) => {
            if (!c.inMonth) return <div key={c.date} className="h-11" aria-hidden />;
            const n = byDate.get(c.date)?.length ?? 0;
            const isToday = c.date === today;
            const isSelected = c.date === selected;
            return (
              <button
                key={c.date}
                type="button"
                onClick={() => setSelected(isSelected ? null : c.date)}
                aria-pressed={isSelected}
                aria-label={`${longDay(c.date)}${n ? `, ${n} ${n === 1 ? "workout" : "workouts"}` : ""}${isToday ? ", today" : ""}`}
                className={cn(
                  "relative flex h-11 items-center justify-center rounded-[2px] font-numeric text-xl focus-visible:ring-1 focus-visible:ring-titanium focus-visible:outline-none",
                  n > 0
                    ? "bg-titanium text-obsidian"
                    : "text-steel hover:bg-carbon-raised hover:text-platinum",
                  isToday && "outline outline-2 -outline-offset-2 outline-platinum",
                  isSelected && "ring-2 ring-platinum ring-inset",
                )}
              >
                {c.day}
                {n > 1 && (
                  <span
                    className="absolute top-0.5 right-1 font-heading text-[0.6rem] leading-none"
                    aria-hidden
                  >
                    ×{n}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 pt-2 text-xs text-steel">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-3 bg-titanium" aria-hidden /> Workout completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-3 outline outline-2 -outline-offset-2 outline-platinum"
              aria-hidden
            />{" "}
            Today
          </span>
        </p>
      </section>

      {selected && (
        <section
          className="steel-panel p-4"
          aria-live="polite"
          aria-label={`Workouts on ${longDay(selected)}`}
        >
          <p className="label-caps">{longDay(selected)}</p>
          {picked.length === 0 ? (
            <p className="mt-2 text-sm text-steel">No completed workout was recorded on this day.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {picked.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/workout/session/${s.id}`}
                    className="flex min-h-11 items-center justify-between gap-3 hover:text-platinum focus-visible:text-platinum focus-visible:outline-none"
                  >
                    <span className="truncate font-heading text-xl text-platinum">{s.title}</span>
                    <span className="shrink-0 text-xs text-steel">
                      {s.exercises} {s.exercises === 1 ? "exercise" : "exercises"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
