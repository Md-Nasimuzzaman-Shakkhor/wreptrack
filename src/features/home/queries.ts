import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addMonths, monthKey, utcIsoDate } from "./dates";
import type { RecentRow } from "./progress";
import { toRecentRow } from "./rows";

export type HomeSession = { id: string; date: string; title: string; exercises: number };
export type HomeGym = { name: string; city: string } | null;

/** How far back the calendar can go. Older history arrives with the monthly reports. */
export const CALENDAR_MONTHS_BACK = 12;
const MAX_SESSIONS = 1000;

/** My completed workouts, newest first, from the start of the oldest calendar month. null = could not load. */
export async function getHomeSessions(): Promise<HomeSession[] | null> {
  const supabase = await createClient();
  const since = `${addMonths(monthKey(utcIsoDate()), -CALENDAR_MONTHS_BACK)}-01`;
  const { data, error } = await supabase
    .from("workout_sessions")
    .select("id, session_date, title, exercise_records(count)")
    .eq("status", "completed") // drafts and cancelled workouts never count
    .gte("session_date", since)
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

/** Records from my last 30 days of completed workouts, each with the previous weight and the best before it. */
export async function getRecentProgress(): Promise<RecentRow[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("recent_progress", { p_days: 30 });
  if (error || !data) return null;
  return data.map(toRecentRow);
}

export async function getMyGym(userId: string): Promise<HomeGym> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("gym_memberships")
    .select("gyms(name, city)")
    .eq("user_id", userId)
    .maybeSingle();
  const g = data?.gyms as
    { name: string; city: string } | { name: string; city: string }[] | null | undefined;
  const one = Array.isArray(g) ? g[0] : g;
  return one ? { name: one.name, city: one.city } : null;
}
