"use client";

import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDay } from "@/features/sessions/weight";
import { pickTicks, yDomain } from "@/features/progress/logic";
import { formatFullDay } from "@/features/progress/logic";

// Monochrome palette (docs/DESIGN_SYSTEM.md). Me = solid light line with round points; friend = dashed grey line with square points.
const C = {
  obsidian: "#08090B",
  gunmetal: "#343A40",
  steel: "#929BA5",
  titanium: "#C8CDD3",
  platinum: "#F4F4F4",
};
const DAY = 86_400_000;
const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);

import type { CompareDatum } from "../logic";

type DotProps = { cx?: number; cy?: number; value?: number | null };
const MeDot = ({ cx, cy, value }: DotProps) =>
  cx === undefined || cy === undefined || value == null ? (
    <g />
  ) : (
    <circle cx={cx} cy={cy} r={4.5} fill={C.platinum} stroke={C.obsidian} strokeWidth={1.5} />
  );
const FriendDot = ({ cx, cy, value }: DotProps) =>
  cx === undefined || cy === undefined || value == null ? (
    <g />
  ) : (
    <rect x={cx - 4} y={cy - 4} width={8} height={8} fill={C.obsidian} stroke={C.steel} strokeWidth={2} />
  );

function TooltipBox({
  active,
  payload,
  unit,
  friendName,
}: {
  active?: boolean;
  payload?: { payload: CompareDatum }[];
  unit: string;
  friendName: string;
}) {
  const d = payload?.[0]?.payload;
  if (!active || !d) return null;
  return (
    <div className="rounded-sm border border-steel bg-carbon px-3 py-2 text-sm shadow-lg">
      <p className="font-heading text-base tracking-[0.08em] text-steel uppercase">{formatFullDay(d.date)}</p>
      {d.me !== undefined && (
        <p className="text-platinum">
          ● You: <span className="font-numeric text-2xl">{d.me}</span> {unit}
        </p>
      )}
      {d.friend !== undefined && (
        <p className="text-titanium">
          ■ {friendName}: <span className="font-numeric text-2xl">{d.friend}</span> {unit}
        </p>
      )}
    </div>
  );
}

export default function CompareChartInner({
  data,
  unit,
  friendName,
  summary,
}: {
  data: CompareDatum[];
  unit: string;
  friendName: string;
  summary: string;
}) {
  const times = data.map((d) => d.t);
  const min = Math.min(...times);
  const max = Math.max(...times);
  const pad = max > min ? Math.max(DAY, (max - min) * 0.04) : 3 * DAY;
  const values = data.flatMap((d) => [d.me, d.friend]).filter((v): v is number => typeof v === "number");
  const [lo, hi] = yDomain(values);

  return (
    <div role="img" aria-label={summary} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 16, right: 18, bottom: 4, left: 0 }}>
          <CartesianGrid stroke={C.gunmetal} strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[min - pad, max + pad]}
            ticks={pickTicks(times, 4)}
            tickFormatter={(t: number) => formatDay(isoOf(t))}
            stroke={C.gunmetal}
            tick={{ fill: C.steel, fontSize: 12 }}
            tickMargin={8}
            interval={0}
          />
          <YAxis
            domain={[lo, hi]}
            width={44}
            stroke={C.gunmetal}
            tick={{ fill: C.steel, fontSize: 12 }}
            allowDecimals={false}
          />
          <Tooltip
            content={<TooltipBox unit={unit} friendName={friendName} />}
            cursor={{ stroke: C.steel, strokeDasharray: "3 3" }}
          />
          <Line
            type="linear"
            dataKey="me"
            stroke={C.platinum}
            strokeWidth={2}
            dot={<MeDot />}
            connectNulls
            isAnimationActive={false}
          />
          <Line
            type="linear"
            dataKey="friend"
            stroke={C.steel}
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={<FriendDot />}
            connectNulls
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
