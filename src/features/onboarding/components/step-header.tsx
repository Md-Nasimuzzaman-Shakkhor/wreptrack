import { MotivationLine } from "@/components/brand/motivation-line";

const STEPS = ["Gym", "Photo", "Goal", "Privacy"] as const;

export function StepHeader({ step, title, intro }: { step: 1 | 2 | 3 | 4; title: string; intro: string }) {
  return (
    <div className="mb-6 space-y-4">
      <ol className="grid grid-cols-4 gap-1.5" aria-label="Setup progress">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i + 1 === step ? "step" : undefined} className="space-y-1.5">
            <span className={`block h-1 ${i + 1 <= step ? "bg-platinum" : "bg-gunmetal"}`} />
            <span className={`block label-caps text-[0.6rem] ${i + 1 === step ? "text-platinum" : ""}`}>
              {label}
            </span>
          </li>
        ))}
      </ol>
      <h1 className="text-metal font-display text-4xl">{title}</h1>
      <MotivationLine page="onboarding" />
      <p className="text-sm leading-relaxed text-steel">{intro}</p>
    </div>
  );
}
