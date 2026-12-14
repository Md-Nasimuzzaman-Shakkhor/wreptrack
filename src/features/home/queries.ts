import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addMonths, monthKey, utcIsoDate } from "./dates";
import type { RecentRow } from "./progress";
import type { Convention, Unit } from "@/features/sessions/weight";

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
  return data.map((r) => ({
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
  }));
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
