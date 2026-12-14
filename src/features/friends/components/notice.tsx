const NOTICE: Record<string, string> = {
  sent: "Friend request sent.",
  accepted: "You're now friends.",
  already_sent: "You've already asked them. Waiting for their answer.",
  already_friends: "You're already friends.",
  declined: "Request removed.",
  removed: "Done. They're no longer connected to you.",
};
const ERROR: Record<string, string> = {
  limit: "You've reached a limit: 200 friends, or 30 requests still waiting for an answer.",
  notfound: "We couldn't find that member.",
  gone: "That request no longer exists. It may have been cancelled.",
  failed: "Something went wrong and nothing was changed. Please try again.",
};

/** The result of the last button press (the actions send people back with ?notice=… or ?error=…). */
export function ResultBanner({ notice, error }: { notice?: string; error?: string }) {
  if (error)
    return (
      <p
        role="alert"
        className="mb-4 rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
      >
        <span aria-hidden className="mr-2 font-heading">
          ▲
        </span>
        {Object.hasOwn(ERROR, error) ? ERROR[error] : ERROR.failed}
      </p>
    );
  if (notice && Object.hasOwn(NOTICE, notice))
    return (
      <p
        role="status"
        className="mb-4 rounded-sm border border-gunmetal bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
      >
        <span aria-hidden className="mr-2 font-heading">
          ✓
        </span>
        {NOTICE[notice]}
      </p>
    );
  return null;
}

export function LoadError({ what }: { what: string }) {
  return (
    <p role="alert" className="steel-panel p-4 text-sm text-steel">
      We couldn&apos;t load {what} right now. Refresh to try again.
    </p>
  );
}
