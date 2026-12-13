import { ChevronDown, ChevronUp } from "lucide-react";

/** Up / down buttons for reordering. Plain forms (no JavaScript needed), 44px touch targets. */
export function MoveButtons({
  action,
  hidden,
  isFirst,
  isLast,
  what,
}: {
  action: (fd: FormData) => Promise<void>;
  hidden: Record<string, string>;
  isFirst: boolean;
  isLast: boolean;
  what: string;
}) {
  const cls =
    "inline-flex size-11 items-center justify-center rounded-sm border border-gunmetal text-titanium transition-colors hover:border-titanium hover:text-platinum disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="flex shrink-0 gap-1">
      {([-1, 1] as const).map((dir) => (
        <form action={action} key={dir}>
          {Object.entries(hidden).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <input type="hidden" name="dir" value={dir} />
          <button
            type="submit"
            className={cls}
            disabled={dir === -1 ? isFirst : isLast}
            aria-label={`Move ${what} ${dir === -1 ? "up" : "down"}`}
          >
            {dir === -1 ? (
              <ChevronUp className="size-5" aria-hidden />
            ) : (
              <ChevronDown className="size-5" aria-hidden />
            )}
          </button>
        </form>
      ))}
    </div>
  );
}
