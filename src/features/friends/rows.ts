// Turns the rows the database functions return into plain objects the pages use.
import type { Convention, Unit } from "@/features/sessions/weight";
import type { Database } from "@/lib/supabase/database.types";
import type { LeaderboardRow, Relation } from "./logic";

type Fn<K extends keyof Database["public"]["Functions"]> =
  Database["public"]["Functions"][K]["Returns"] extends readonly (infer R)[] ? R : never;

export type Person = {
  id: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  wrepcheckId: string;
  relation: Relation;
};

const rel = (v: string): Relation =>
  v === "friends" || v === "sent" || v === "received" || v === "self" ? v : "none";

export function toPerson(r: Fn<"search_members"> | Fn<"gym_mates">): Person {
  return {
    id: r.out_id,
    username: r.out_username,
    displayName: r.out_display_name,
    avatarPath: r.out_avatar_path,
    wrepcheckId: r.out_wrepcheck_id,
    relation: rel(r.out_relation),
  };
}

export type OverviewEntry = {
  person: Omit<Person, "relation">;
  state: "friend" | "incoming" | "outgoing";
  requestId: string;
  since: string;
};

export function toOverview(r: Fn<"friends_overview">): OverviewEntry {
  return {
    person: {
      id: r.out_other_id,
      username: r.out_username,
      displayName: r.out_display_name,
      avatarPath: r.out_avatar_path,
      wrepcheckId: r.out_wrepcheck_id,
    },
    state: r.out_state === "incoming" ? "incoming" : r.out_state === "outgoing" ? "outgoing" : "friend",
    requestId: r.out_request_id,
    since: r.out_since,
  };
}

export type FeedItem = {
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  date: string;
  title: string;
  exercises: number;
};

export const toFeedItem = (r: Fn<"friend_feed">): FeedItem => ({
  userId: r.out_user_id,
  username: r.out_username,
  displayName: r.out_display_name,
  avatarPath: r.out_avatar_path,
  date: r.out_session_date,
  title: r.out_title,
  exercises: r.out_exercises,
});

export const toLeaderboardRow = (r: Fn<"weekly_leaderboard">): LeaderboardRow => ({
  userId: r.out_user_id,
  username: r.out_username,
  displayName: r.out_display_name,
  avatarPath: r.out_avatar_path,
  isMe: r.out_is_me,
  completed: r.out_completed,
  target: r.out_target,
});

export type MemberProfile = {
  id: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  wrepcheckId: string;
  relation: Relation;
  profileVisible: boolean;
  gymName: string | null;
  gymCity: string | null;
  joined: string | null;
  weeklyTarget: number | null;
  activityVisible: boolean;
  workouts30d: number | null;
  lastWorkout: string | null;
  weightsVisible: boolean;
  chartsVisible: boolean;
};

export const toMemberProfile = (r: Fn<"member_profile">): MemberProfile => ({
  id: r.out_id,
  username: r.out_username,
  displayName: r.out_display_name,
  avatarPath: r.out_avatar_path,
  wrepcheckId: r.out_wrepcheck_id,
  relation: rel(r.out_relation),
  profileVisible: r.out_profile_visible,
  gymName: r.out_gym_name,
  gymCity: r.out_gym_city,
  joined: r.out_joined,
  weeklyTarget: r.out_weekly_target,
  activityVisible: r.out_activity_visible,
  workouts30d: r.out_workouts_30d,
  lastWorkout: r.out_last_workout,
  weightsVisible: r.out_weights_visible,
  chartsVisible: r.out_charts_visible,
});

export type CommonExercise = { id: string; slug: string; name: string; muscle: string; art: string | null };
export const toCommonExercise = (r: Fn<"common_exercises">): CommonExercise => ({
  id: r.out_id,
  slug: r.out_slug,
  name: r.out_name,
  muscle: r.out_muscle,
  art: r.out_art,
});

export type SideSummary = {
  times: number;
  bestWeight: number;
  bestUnit: Unit;
  bestKg: number;
  latestWeight: number;
  latestUnit: Unit;
  latestKg: number;
  latestDate: string;
};
export type Comparison = { me: SideSummary | null; friend: SideSummary | null };

export function toComparison(rows: Fn<"compare_exercise">[]): Comparison {
  const side = (who: string): SideSummary | null => {
    const r = rows.find((x) => x.out_who === who);
    return r
      ? {
          times: r.out_times,
          bestWeight: Number(r.out_best_weight),
          bestUnit: r.out_best_unit as Unit,
          bestKg: Number(r.out_best_kg),
          latestWeight: Number(r.out_latest_weight),
          latestUnit: r.out_latest_unit as Unit,
          latestKg: Number(r.out_latest_kg),
          latestDate: r.out_latest_date,
        }
      : null;
  };
  return { me: side("me"), friend: side("friend") };
}

export type FriendPoint = { date: string; weight: number; unit: Unit; weightKg: number };
export const toFriendPoint = (r: Fn<"friend_exercise_history">): FriendPoint => ({
  date: r.out_date,
  weight: Number(r.out_weight),
  unit: r.out_unit as Unit,
  weightKg: Number(r.out_weight_kg),
});

export type { Convention };
