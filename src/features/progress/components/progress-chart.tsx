"use client";

import {
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDay } from "@/features/sessions/weight";
import { formatFullDay, pickTicks, yDomain, type ChartPoint } from "../logic";

// Recharts needs literal colours. These are the WRepTrack palette (docs/DESIGN_SYSTEM.md): monochrome only.
const C = {
  obsidian: "#08090B",
  carbon: "#151719",
  gunmetal: "#343A40",
  steel: "#929BA5",
  titanium: "#C8CDD3",
  platinum: "#F4F4F4",
};

const DAY = 86_400_000;
const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);

type DotProps = { cx?: number; cy?: number; payload?: ChartPoint };

/** Personal best = platinum diamond · latest = ringed point · everything else = small hollow point. */
function Dot({ cx, cy, payload }: DotProps) {
  if (cx === undefined || cy === undefined || !payload) return <g />;
  if (payload.isBest)
    return (
      <g>
        <rect
          x={cx - 6}
          y={cy - 6}
          width={12}
          height={12}
          fill={C.platinum}
          stroke={C.obsidian}
          strokeWidth={1.5}
          transform={`rotate(45 ${cx} ${cy})`}
        />
        {payload.isLatest && (
          <circle cx={cx} cy={cy} r={11} fill="none" stroke={C.titanium} strokeWidth={1.5} />
        )}
      </g>
    );
  if (payload.isLatest)
    return (
      <g>
        <circle cx={cx} cy={cy} r={11} fill="none" stroke={C.titanium} strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={5} fill={C.platinum} />
      </g>
    );
  return <circle cx={cx} cy={cy} r={4} fill={C.obsidian} stroke={C.titanium} strokeWidth={2} />;
}

function TooltipBox({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: { payload: ChartPoint }[];
  unit: string;
}) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-sm border border-steel bg-carbon px-3 py-2 text-sm shadow-lg">
      <p className="font-heading text-base tracking-[0.08em] text-steel uppercase">{formatFullDay(p.date)}</p>
      <p className="font-numeric text-3xl leading-none text-platinum">{p.entered}</p>
      {p.entered !== `${p.value} ${unit}` && (
        <p className="text-steel">
          = {p.value} {unit}
        </p>
      )}
      {p.isBest && <p className="text-titanium">◆ Personal best</p>}
    </div>
  );
}

export default function ProgressChart({
  data,
  unit,
  summary,
}: {
  data: ChartPoint[];
  unit: string;
  summary: string;
}) {
  const times = data.map((d) => d.t);
  const min = Math.min(...times);
  const max = Math.max(...times);
  // one workout (or one day) still needs a visible width, so pad the time axis by a few days
  const pad = max > min ? Math.max(DAY, (max - min) * 0.04) : 3 * DAY;
  const [lo, hi] = yDomain(data.map((d) => d.value));
  const showAllLabels = data.length <= 10;

  return (
    <div role="img" aria-label={summary} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 22, right: 18, bottom: 4, left: 0 }}>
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
            tickFormatter={(v: number) => String(v)}
            allowDecimals={false}
          />
          <Tooltip
            content={<TooltipBox unit={unit} />}
            cursor={{ stroke: C.steel, strokeDasharray: "3 3" }}
          />
          <Line
            type="linear"
            dataKey="value"
            stroke={C.titanium}
            strokeWidth={2}
            dot={<Dot />}
            activeDot={{ r: 6, fill: C.platinum, stroke: C.obsidian }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="value"
              position="top"
              offset={12}
              content={(props) => {
                const { x, y, index, value } = props as {
                  x?: number;
                  y?: number;
                  index?: number;
                  value?: number;
                };
                if (x === undefined || y === undefined || index === undefined) return null;
                const d = data[index];
                if (!d) return null;
                // labels would sit on top of each other when two workouts share a date: keep only the special ones
                const sharesDate = data.some((o, j) => j !== index && o.t === d.t);
                if (!(d.isBest || d.isLatest || (showAllLabels && !sharesDate))) return null;
                return (
                  <text x={x} y={y - 14} textAnchor="middle" fill={C.platinum} fontSize={12} fontWeight={600}>
                    {value}
                  </text>
                );
              }}
            />
          </Line>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
