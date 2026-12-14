"use client";

import { Play } from "lucide-react";
import { SubmitButton } from "@/components/forms/fields";
import { startWorkout } from "../actions";

function localISODate(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Starts (or resumes) a workout for a day. Sends the phone's own calendar date so late-night sessions land on the right day. */
export function StartWorkoutForm({ dayId, resume }: { dayId: string; resume: boolean }) {
  return (
    <form
      action={(fd) => {
        fd.set("localDate", localISODate());
        return startWorkout(fd);
      }}
    >
      <input type="hidden" name="dayId" value={dayId} />
      <SubmitButton pendingLabel="Starting…">
        <Play aria-hidden /> {resume ? "Resume workout" : "Start workout"}
      </SubmitButton>
    </form>
  );
}
