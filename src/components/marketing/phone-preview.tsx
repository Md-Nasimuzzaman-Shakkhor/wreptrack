import { ArrowUp, Check } from "lucide-react";
import { Monogram } from "@/components/brand/monogram";
import { LatPulldownArt } from "./lat-pulldown-art";

// Illustrative product screen for the landing page. Values are an example session, labelled "APP PREVIEW".
const history = [45, 47.5, 47.5, 50, 55];

function MiniChart() {
  const w = 220;
  const h = 64;
  const min = 42;
  const max = 57;
  const pts = history.map((v, i) => [
    10 + (i * (w - 20)) / (history.length - 1),
    h - 8 - ((v - min) / (max - min)) * (h - 16),
  ]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full" aria-hidden>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} stroke="#343A40" strokeDasharray="3 4" />
      ))}
      <path d={d} fill="none" stroke="#C8CDD3" strokeWidth="2" />
      {pts.map(([x, y], i) => (
        <rect
          key={i}
          x={x - 2.5}
          y={y - 2.5}
          width="5"
          height="5"
          fill={i === pts.length - 1 ? "#F4F4F4" : "#929BA5"}
          transform={`rotate(45 ${x} ${y})`}
        />
      ))}
      <circle cx={last[0]} cy={last[1]} r="7" fill="none" stroke="#F4F4F4" strokeWidth="1" />
    </svg>
  );
}

export function PhonePreview() {
  return (
    <div className="relative mx-auto w-[280px] sm:w-[300px]">
      <div
        className="absolute -inset-6 -z-10 bg-[radial-gradient(closest-side,rgb(200_205_211/0.12),transparent)]"
        aria-hidden
      />
      <div className="rounded-[2.2rem] border border-gunmetal bg-gradient-to-b from-[#2a2e33] to-[#121416] p-2 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)]">
        <div className="overflow-hidden rounded-[1.75rem] border border-black bg-obsidian">
          {/* status / app header */}
          <div className="flex items-center justify-between border-b border-gunmetal/70 px-4 pt-3 pb-2.5">
            <Monogram title={null} className="size-6" />
            <span className="label-caps text-[0.55rem]">App preview</span>
          </div>
          <div className="space-y-3 p-4">
            <div>
              <p className="label-caps text-[0.55rem]">Back · Cable</p>
              <p className="font-heading text-[1.6rem] text-platinum">Lat Pulldown</p>
            </div>
            <div className="rounded-sm border border-gunmetal bg-carbon steel-grid">
              <LatPulldownArt className="mx-auto h-32 w-32" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-sm border border-gunmetal bg-carbon p-2.5">
                <p className="label-caps text-[0.55rem]">Last · Dec 10</p>
                <p className="font-numeric text-3xl text-titanium">
                  50<span className="ml-1 font-heading text-sm text-steel">KG</span>
                </p>
              </div>
              <div className="rounded-sm border border-titanium bg-carbon-raised p-2.5">
                <p className="label-caps text-[0.55rem] text-titanium">Today</p>
                <p className="font-numeric text-3xl text-platinum">
                  55<span className="ml-1 font-heading text-sm text-steel">KG</span>
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-sm border border-titanium px-2 py-1 font-heading text-sm text-platinum">
                <ArrowUp className="size-3.5" aria-hidden /> +5 KG
              </span>
              <span className="label-caps text-[0.55rem]">New personal best</span>
            </div>
            <MiniChart />
            <div className="flex h-11 items-center justify-center gap-2 bg-platinum font-heading text-lg tracking-[0.08em] text-obsidian cut-corner">
              <Check className="size-4" aria-hidden /> Save lift
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
