import "server-only";
import { addDays, utcIsoDate, weekStart } from "@/features/home/dates";
import { createClient } from "@/lib/supabase/server";
import { rankLeaderboard, type RankedRow } from "./logic";
import {
  toCommonExercise,
  toComparison,
  toFeedItem,
  toFriendPoint,
  toLeaderboardRow,
  toMemberProfile,
  toOverview,
  toPerson,
  type CommonExercise,
  type Comparison,
  type FeedItem,
  type FriendPoint,
  type MemberProfile,
  type OverviewEntry,
  type Person,
} from "./rows";

// Every function returns null when the call FAILED, so pages can say so out loud instead of showing a made-up empty list.
// Other people's data only ever comes from the database functions in migration 16, which check their privacy settings.

export async function searchMembers(q: string): Promise<Person[] | null> {
  if (q.length < 3) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_members", { p_query: q });
  return error || !data ? null : data.map(toPerson);
}

export async function getGymMates(): Promise<Person[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gym_mates");
  return error || !data ? null : data.map(toPerson);
}

export async function getOverview(): Promise<OverviewEntry[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("friends_overview");
  return error || !data ? null : data.map(toOverview);
}

/** Friends' completed workouts from the last 7 days (today and the 6 days before), newest first. */
export async function getFriendFeed(): Promise<FeedItem[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("friend_feed", { p_since: addDays(utcIsoDate(), -6) });
  return error || !data ? null : data.map(toFeedItem);
}

/** This Monday–Sunday week (server date), me and the friends who share their activity, ranked by consistency. */
export async function getLeaderboard(): Promise<{ weekStart: string; rows: RankedRow[] } | null> {
  const week = weekStart(utcIsoDate());
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("weekly_leaderboard", { p_week_start: week });
  return error || !data ? null : { weekStart: week, rows: rankLeaderboard(data.map(toLeaderboardRow)) };
}

export type ProfileResult =
  { status: "ok"; profile: MemberProfile } | { status: "missing" } | { status: "error" };

export async function getMemberProfile(userId: string): Promise<ProfileResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("member_profile", { p_user: userId });
  if (error || !data) return { status: "error" };
  const row = data[0];
  return row ? { status: "ok", profile: toMemberProfile(row) } : { status: "missing" };
}

export async function getCommonExercises(friendId: string): Promise<CommonExercise[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("common_exercises", { p_friend: friendId });
  return error || !data ? null : data.map(toCommonExercise);
}

export async function getComparison(friendId: string, exerciseId: string): Promise<Comparison | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("compare_exercise", {
    p_friend: friendId,
    p_exercise: exerciseId,
  });
  return error || !data ? null : toComparison(data);
}

export async function getFriendHistory(friendId: string, exerciseId: string): Promise<FriendPoint[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("friend_exercise_history", {
    p_friend: friendId,
    p_exercise: exerciseId,
  });
  return error || !data ? null : data.map(toFriendPoint);
}
