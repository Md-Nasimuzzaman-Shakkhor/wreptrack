import type { ReactNode } from "react";
import { MotivationLine } from "@/components/brand/motivation-line";
import type { MotivationPage } from "@/content/motivation";

export function PageHeader({
  title,
  eyebrow,
  page,
  children,
}: {
  title: string;
  eyebrow?: string;
  page: MotivationPage;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 space-y-3 border-b border-gunmetal/70 pb-5">
      {eyebrow && <p className="label-caps">{eyebrow}</p>}
      <h1 className="text-metal font-display text-4xl sm:text-5xl">{title}</h1>
      <MotivationLine page={page} />
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 steel-panel steel-brackets px-6 py-10 text-center">
      <span className="text-steel [&>svg]:size-9" aria-hidden>
        {icon}
      </span>
      <h2 className="font-heading text-2xl text-platinum">{title}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-steel">{body}</p>
      {children}
    </div>
  );
}
