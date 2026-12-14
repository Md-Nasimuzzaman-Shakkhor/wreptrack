"use client";

import { useOfflineQueue } from "./sync";
import { Button } from "@/components/ui/button";

const box = "mb-4 rounded-sm border border-titanium bg-carbon-raised px-4 py-3 text-sm text-platinum";
const label = "font-heading text-lg tracking-[0.08em] uppercase";

/**
 * One bar at the top of every signed-in page. Shows only when something needs saying:
 *   SYNC FAILED   a waiting weight was refused by the server (Retry / Discard)
 *   SAVING        weights from the phone are being sent
 *   OFFLINE DRAFT weights are kept on the phone and will be sent
 *   OFFLINE       no signal, nothing waiting yet
 * It is the only place the queue is sent from besides the weight screen, so waiting weights go out as soon as
 * any page is open and a connection exists.
 */
export function SyncBanner({ userId }: { userId: string }) {
  const { pending, failed, syncing, online, sync, retry, discard } = useOfflineQueue(userId);

  if (failed.length > 0)
    return (
      <div role="alert" className={box}>
        <p className={label}>
          <span aria-hidden>▲ </span>Sync failed
        </p>
        <p className="mt-1 text-steel">
          {failed.length} {failed.length === 1 ? "weight was" : "weights were"} not accepted:{" "}
          {failed[0]?.error ?? "the server refused it."} It is still on this phone.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={retry}>
            Retry
          </Button>
          <Button type="button" variant="outline" onClick={discard}>
            Discard
          </Button>
        </div>
      </div>
    );

  if (syncing)
    return (
      <div role="status" aria-live="polite" className={box}>
        <p className={label}>Saving</p>
        <p className="mt-1 text-steel">Sending {pending.length || "your"} saved weights…</p>
      </div>
    );

  if (pending.length > 0)
    return (
      <div role="status" aria-live="polite" className={box}>
        <p className={label}>Offline draft</p>
        <p className="mt-1 text-steel">
          {pending.length} {pending.length === 1 ? "weight is" : "weights are"} kept on this phone.{" "}
          {online ? "Sending as soon as the connection allows." : "They are sent when you are back online."}
        </p>
        {online && (
          <Button
            type="button"
            variant="outline"
            size="md"
            className="mt-3 w-full"
            onClick={() => void sync()}
          >
            Send now
          </Button>
        )}
      </div>
    );

  if (!online)
    return (
      <div role="status" aria-live="polite" className={box}>
        <p className={label}>Offline</p>
        <p className="mt-1 text-steel">
          No connection. You can still save weights on the exercise screen. They stay on this phone and are
          sent when you are back online. Opening other pages needs a connection.
        </p>
      </div>
    );

  return null;
}
