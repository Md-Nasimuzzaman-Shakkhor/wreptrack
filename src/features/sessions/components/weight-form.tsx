"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { FormError, SubmitButton } from "@/components/forms/fields";
import {
  clearInputDraft,
  inputDraftKey,
  parseInputDraft,
  writeInputDraft,
} from "@/features/offline/input-draft";
import { isNetworkFailure } from "@/features/offline/queue";
import { browserStore, dropWaiting, queueSave, useOfflineQueue } from "@/features/offline/sync";
import { saveWeight, type SaveResult, type SaveState } from "../actions";
import { formatDay, formatWeight, parseWeight, type Unit } from "../weight";
import { UnitPicker } from "./unit-picker";

function Outcome({ r }: { r: SaveResult }) {
  const headline =
    r.kind === "kept"
      ? `KEPT YOUR BEST · ${formatWeight(r.weight, r.unit)}`
      : `SAVED · ${formatWeight(r.weight, r.unit)}`;
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-2 rounded-sm border border-titanium bg-carbon-raised p-4"
    >
      <p className="font-numeric text-3xl leading-none text-platinum">{headline}</p>
      {r.kind === "kept" && (
        <p className="text-sm text-steel">
          You entered {formatWeight(r.enteredWeight, r.enteredUnit)}, but a better weight is already saved for
          this workout. To lower it on purpose, use “Wrong number?” below.
        </p>
      )}
      {r.kind === "raised" && <p className="text-sm text-steel">New best for this workout.</p>}
      {r.change ? (
        <p className="text-base text-platinum">
          <span aria-hidden className="mr-1.5 font-heading text-xl">
            {r.change.symbol}
          </span>
          <span className="font-numeric text-2xl">{r.change.amount}</span>
          <span className="ml-2 text-sm text-steel">
            {r.change.text}
            {r.previous
              ? ` (last: ${formatWeight(r.previous.weight, r.previous.unit)} on ${formatDay(r.previous.sessionDate)})`
              : ""}
          </span>
        </p>
      ) : (
        <p className="text-sm text-steel">
          First time you log this exercise. Next time you will see the difference.
        </p>
      )}
    </div>
  );
}

const noSubscribe = () => () => {};
const NOT_A_WEIGHT = "Enter a weight like 55 or 47.5 (up to 2000, two decimals at most).";

/** Shown while a weight waits on this phone (OFFLINE DRAFT) or was refused by the server (SYNC FAILED). */
function QueueNotice({ pending, failed, error }: { pending: number; failed: number; error?: string }) {
  if (failed > 0)
    return (
      <div role="alert" className="space-y-1 rounded-sm border border-titanium bg-carbon-raised p-4">
        <p className="font-numeric text-3xl leading-none text-platinum">SYNC FAILED</p>
        <p className="text-sm text-steel">
          {error ?? "The server did not accept this weight."} Use Retry or Discard in the bar at the top.
        </p>
      </div>
    );
  if (pending > 0)
    return (
      <div
        role="status"
        aria-live="polite"
        className="space-y-1 rounded-sm border border-titanium bg-carbon-raised p-4"
      >
        <p className="font-numeric text-3xl leading-none text-platinum">OFFLINE DRAFT</p>
        <p className="text-sm text-steel">
          Your weight is kept safely on this phone. It is sent automatically when you are back online, and you
          can keep training.
        </p>
      </div>
    );
  return null;
}

export function WeightForm({
  sessionId,
  exerciseId,
  defaultUnit,
  saved,
  userId,
}: {
  sessionId: string;
  exerciseId: string;
  defaultUnit: Unit;
  saved: { weight: number; unit: Unit } | null;
  /** who is signed in; lets a weight be kept on this phone when there is no signal */
  userId: string | null;
}) {
  // what the person changed on this screen; null until they touch it
  const [edited, setEdited] = useState<{ weight: string; unit: Unit } | null>(null);
  const queue = useOfflineQueue(userId);
  const mine = (list: typeof queue.items) =>
    list.filter((i) => i.sessionId === sessionId && i.exerciseId === exerciseId);
  const myPending = mine(queue.pending);
  const myFailed = mine(queue.failed);

  // a weight typed but not saved before the page was closed or killed comes back (only when nothing is saved yet).
  // Read once from the phone's storage; the server render always sees "nothing", so the first paint matches it.
  const draftRaw = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return userId && !saved
          ? window.localStorage.getItem(inputDraftKey(userId, sessionId, exerciseId))
          : null;
      } catch {
        return null;
      }
    },
    () => null,
  );
  const restored = parseInputDraft(draftRaw);
  const weight = edited?.weight ?? restored?.weight ?? (saved ? String(saved.weight) : "");
  const unit: Unit = edited?.unit ?? restored?.unit ?? saved?.unit ?? defaultUnit;
  const setWeight = (w: string) => setEdited({ weight: w, unit });
  const setUnit = (u: Unit) => setEdited({ weight, unit: u });

  function remember(nextWeight: string, nextUnit: Unit) {
    const store = browserStore();
    if (userId && store)
      writeInputDraft(store, userId, sessionId, exerciseId, { weight: nextWeight, unit: nextUnit });
  }
  function forget() {
    const store = browserStore();
    if (userId && store) clearInputDraft(store, userId, sessionId, exerciseId);
  }

  const [state, action] = useActionState(
    async (prev: SaveState, formData: FormData): Promise<SaveState> => {
      const typed = String(formData.get("weight") ?? "");
      const chosen: Unit = formData.get("unit") === "lb" ? "lb" : "kg";
      const values = { weight: typed, unit: chosen };

      // no signal: keep the weight on this phone and send it later
      const keepOnPhone = (): SaveState => {
        if (!userId)
          return { ok: false, error: "You appear to be offline. Try again when you have a signal.", values };
        const w = parseWeight(typed);
        if (w === null) return { ok: false, error: NOT_A_WEIGHT, values };
        const r = queueSave(userId, { sessionId, exerciseId, weight: String(w), unit: chosen });
        if (!r.ok)
          return {
            ok: false,
            error:
              r.reason === "full"
                ? "Too many weights are waiting on this phone. Connect to the internet so they can be sent."
                : "This phone could not keep the weight (storage is full or blocked). Connect to the internet and try again.",
            values,
          };
        forget();
        return { ok: false, values };
      };

      if (typeof navigator !== "undefined" && !navigator.onLine) return keepOnPhone();
      try {
        const next = await saveWeight(prev, formData);
        // after a save the box always shows what is actually stored (e.g. the kept, better weight)
        if (next.ok && next.result) {
          setEdited({ weight: String(next.result.weight), unit: next.result.unit });
          forget();
          dropWaiting(userId, sessionId, exerciseId); // older weights still waiting must not be replayed over this one
        }
        return next;
      } catch (e) {
        if (isNetworkFailure(e)) return keepOnPhone();
        throw e;
      }
    },
    { ok: false } as SaveState,
  );

  const waiting = myPending.length > 0 || myFailed.length > 0;

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="exerciseId" value={exerciseId} />
      <div className="space-y-2">
        <label htmlFor="weight" className="label-caps">
          Today&apos;s highest weight
        </label>
        <input
          id="weight"
          name="weight"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="0"
          value={weight}
          onChange={(e) => {
            setWeight(e.target.value);
            remember(e.target.value, unit);
          }}
          aria-invalid={state.error ? true : undefined}
          className="h-20 w-full rounded-sm border border-gunmetal bg-obsidian px-4 text-center font-numeric text-6xl text-platinum placeholder:text-gunmetal hover:border-steel focus-visible:border-titanium focus-visible:outline-none aria-[invalid=true]:border-platinum"
        />
      </div>
      <UnitPicker
        value={unit}
        onChange={(u) => {
          setUnit(u);
          remember(weight, u);
        }}
      />
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Saving…" className="h-14">
        {saved || state.ok || waiting ? "Save again" : "Save weight"}
      </SubmitButton>
      <QueueNotice pending={myPending.length} failed={myFailed.length} error={myFailed[0]?.error} />
      {!waiting && state.ok && state.result && <Outcome r={state.result} />}
    </form>
  );
}
