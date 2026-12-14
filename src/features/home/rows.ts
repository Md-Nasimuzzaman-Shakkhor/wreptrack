// Turns one row of recent_progress / records_between (they return the same columns) into a RecentRow.
import type { Convention, Unit } from "@/features/sessions/weight";
import type { Database } from "@/lib/supabase/database.types";
import type { RecentRow } from "./progress";

// both functions return the same columns; typing it as a union makes the compiler complain if they ever diverge
export type RawProgressRow =
  | Database["public"]["Functions"]["recent_progress"]["Returns"][number]
  | Database["public"]["Functions"]["records_between"]["Returns"][number];

export function toRecentRow(r: RawProgressRow): RecentRow {
  return {
    sessionId: r.out_session_id,
    sessionDate: r.out_session_date,
    exerciseId: r.out_exercise_id,
    slug: r.out_slug,
    name: r.out_name,
    muscle: r.out_muscle,
    art: r.out_art,
    convention: r.out_convention as Convention,
    weight: Number(r.out_weight),
    unit: r.out_unit as Unit,
    weightKg: Number(r.out_weight_kg),
    previousKg: r.out_previous_kg === null ? null : Number(r.out_previous_kg),
    priorBestKg: r.out_prior_best_kg === null ? null : Number(r.out_prior_best_kg),
  };
}
