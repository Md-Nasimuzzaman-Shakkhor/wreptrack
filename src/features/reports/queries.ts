import "server-only";
import { toRecentRow } from "@/features/home/rows";
import type { RecentRow } from "@/features/home/progress";
import { createClient } from "@/lib/supabase/server";
import { firstOfMonth, lastOfMonth, sessionRange, type ReportSession } from "./logic";

const MAX_SESSIONS = 1000;

/** My completed workouts in the whole Monday–Sunday weeks that touch the month, newest first. null = could not load. */
export async function getReportSessions(userId: string, month: string): Promise<ReportSession[] | null> {
  const { from, to } = sessionRange(month);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workout_sessions")
    .select("id, session_date, title, exercise_records(count)")
    .eq("user_id", userId) // explicit, so a future friends/feed policy can never leak other people into MY report
    .eq("status", "completed") // drafts and cancelled workouts never count
    .gte("session_date", from)
    .lte("session_date", to)
    .order("session_date", { ascending: false })
    .order("started_at", { ascending: false })
    .limit(MAX_SESSIONS);
  if (error || !data) return null;
  return data.map((s) => ({
    id: s.id,
    date: s.session_date,
    title: s.title,
    exercises: Number(s.exercise_records?.[0]?.count ?? 0),
  }));
}

/** My records dated inside the month, newest first, each with the previous weight and the best before it. */
export async function getReportRecords(month: string): Promise<RecentRow[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("records_between", {
    p_from: firstOfMonth(month),
    p_to: lastOfMonth(month),
  });
  if (error || !data) return null;
  return data.map(toRecentRow);
}

/** How many completed workouts I did in a month (drafts and cancelled never count). null = could not load. */
export async function getMonthWorkoutCount(userId: string, month: string): Promise<number | null> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("workout_sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "completed")
    .gte("session_date", firstOfMonth(month))
    .lte("session_date", lastOfMonth(month));
  if (error || count === null) return null;
  return count;
}
