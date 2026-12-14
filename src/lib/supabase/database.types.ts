export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      exercise_records: {
        Row: {
          created_at: string;
          exercise_id: string;
          id: string;
          session_id: string;
          unit: Database["public"]["Enums"]["weight_unit"];
          updated_at: string;
          user_id: string;
          weight: number;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          exercise_id: string;
          id?: string;
          session_id: string;
          unit: Database["public"]["Enums"]["weight_unit"];
          updated_at?: string;
          user_id: string;
          weight: number;
          weight_kg?: never;
        };
        Update: {
          created_at?: string;
          exercise_id?: string;
          id?: string;
          session_id?: string;
          unit?: Database["public"]["Enums"]["weight_unit"];
          updated_at?: string;
          user_id?: string;
          weight?: number;
          weight_kg?: never;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_records_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exercise_records_session_id_user_id_fkey";
            columns: ["session_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "workout_sessions";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      exercises: {
        Row: {
          aliases: string[];
          created_at: string;
          description: string | null;
          equipment: Database["public"]["Enums"]["equipment_type"];
          id: string;
          illustration_path: string | null;
          is_active: boolean;
          muscle_group: Database["public"]["Enums"]["muscle_group"];
          name: string;
          owner_id: string | null;
          slug: string;
          tracking_convention: Database["public"]["Enums"]["tracking_convention"];
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          created_at?: string;
          description?: string | null;
          equipment: Database["public"]["Enums"]["equipment_type"];
          id?: string;
          illustration_path?: string | null;
          is_active?: boolean;
          muscle_group: Database["public"]["Enums"]["muscle_group"];
          name: string;
          owner_id?: string | null;
          slug?: string;
          tracking_convention: Database["public"]["Enums"]["tracking_convention"];
        };
        Update: {
          aliases?: string[];
          created_at?: string;
          description?: string | null;
          equipment?: Database["public"]["Enums"]["equipment_type"];
          id?: string;
          illustration_path?: string | null;
          is_active?: boolean;
          muscle_group?: Database["public"]["Enums"]["muscle_group"];
          name?: string;
          owner_id?: string | null;
          slug?: string;
          tracking_convention?: Database["public"]["Enums"]["tracking_convention"];
        };
        Relationships: [
          {
            foreignKeyName: "exercises_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      friendships: {
        Row: {
          addressee_id: string;
          created_at: string;
          id: string;
          requester_id: string;
          responded_at: string | null;
          status: Database["public"]["Enums"]["friendship_status"];
        };
        ComputedFields: never;
        Insert: {
          addressee_id: string;
          created_at?: string;
          id?: string;
          requester_id: string;
          responded_at?: string | null;
          status?: Database["public"]["Enums"]["friendship_status"];
        };
        Update: {
          addressee_id?: string;
          created_at?: string;
          id?: string;
          requester_id?: string;
          responded_at?: string | null;
          status?: Database["public"]["Enums"]["friendship_status"];
        };
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey";
            columns: ["addressee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "friendships_requester_id_fkey";
            columns: ["requester_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gym_memberships: {
        Row: {
          gym_id: string;
          joined_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          gym_id: string;
          joined_at?: string;
          user_id: string;
        };
        Update: {
          gym_id?: string;
          joined_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gym_memberships_gym_id_fkey";
            columns: ["gym_id"];
            isOneToOne: false;
            referencedRelation: "gyms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gym_memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gyms: {
        Row: {
          area: string | null;
          city: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          location_text: string | null;
          logo_path: string | null;
          name: string;
          status: Database["public"]["Enums"]["gym_status"];
        };
        ComputedFields: never;
        Insert: {
          area?: string | null;
          city: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          location_text?: string | null;
          logo_path?: string | null;
          name: string;
          status?: Database["public"]["Enums"]["gym_status"];
        };
        Update: {
          area?: string | null;
          city?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          location_text?: string | null;
          logo_path?: string | null;
          name?: string;
          status?: Database["public"]["Enums"]["gym_status"];
        };
        Relationships: [
          {
            foreignKeyName: "gyms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"];
          activity_visibility: Database["public"]["Enums"]["visibility_level"];
          avatar_path: string | null;
          charts_visibility: Database["public"]["Enums"]["visibility_level"];
          created_at: string;
          display_name: string | null;
          gym_discoverable: boolean;
          id: string;
          is_test_account: boolean;
          onboarding_completed_at: string | null;
          profile_visibility: Database["public"]["Enums"]["visibility_level"];
          updated_at: string;
          username: string | null;
          weekly_target: number;
          weight_unit: Database["public"]["Enums"]["weight_unit"];
          weights_visibility: Database["public"]["Enums"]["visibility_level"];
          wrepcheck_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"];
          activity_visibility?: Database["public"]["Enums"]["visibility_level"];
          avatar_path?: string | null;
          charts_visibility?: Database["public"]["Enums"]["visibility_level"];
          created_at?: string;
          display_name?: string | null;
          gym_discoverable?: boolean;
          id: string;
          is_test_account?: boolean;
          onboarding_completed_at?: string | null;
          profile_visibility?: Database["public"]["Enums"]["visibility_level"];
          updated_at?: string;
          username?: string | null;
          weekly_target?: number;
          weight_unit?: Database["public"]["Enums"]["weight_unit"];
          weights_visibility?: Database["public"]["Enums"]["visibility_level"];
          wrepcheck_id?: string;
        };
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"];
          activity_visibility?: Database["public"]["Enums"]["visibility_level"];
          avatar_path?: string | null;
          charts_visibility?: Database["public"]["Enums"]["visibility_level"];
          created_at?: string;
          display_name?: string | null;
          gym_discoverable?: boolean;
          id?: string;
          is_test_account?: boolean;
          onboarding_completed_at?: string | null;
          profile_visibility?: Database["public"]["Enums"]["visibility_level"];
          updated_at?: string;
          username?: string | null;
          weekly_target?: number;
          weight_unit?: Database["public"]["Enums"]["weight_unit"];
          weights_visibility?: Database["public"]["Enums"]["visibility_level"];
          wrepcheck_id?: string;
        };
        Relationships: [];
      };
      workout_day_exercises: {
        Row: {
          created_at: string;
          day_id: string;
          exercise_id: string;
          position: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day_id: string;
          exercise_id: string;
          position?: number;
          user_id: string;
        };
        Update: {
          created_at?: string;
          day_id?: string;
          exercise_id?: string;
          position?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_day_exercises_day_id_user_id_fkey";
            columns: ["day_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "workout_days";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "workout_day_exercises_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_days: {
        Row: {
          created_at: string;
          id: string;
          muscle_groups: Database["public"]["Enums"]["muscle_group"][];
          name: string;
          position: number;
          split_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          muscle_groups?: Database["public"]["Enums"]["muscle_group"][];
          name: string;
          position?: number;
          split_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          muscle_groups?: Database["public"]["Enums"]["muscle_group"][];
          name?: string;
          position?: number;
          split_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_days_split_id_user_id_fkey";
            columns: ["split_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "workout_splits";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      workout_sessions: {
        Row: {
          completed_at: string | null;
          created_at: string;
          id: string;
          session_date: string;
          started_at: string;
          status: Database["public"]["Enums"]["session_status"];
          title: string;
          user_id: string;
          workout_day_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          session_date: string;
          started_at?: string;
          status?: Database["public"]["Enums"]["session_status"];
          title: string;
          user_id: string;
          workout_day_id?: string | null;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          session_date?: string;
          started_at?: string;
          status?: Database["public"]["Enums"]["session_status"];
          title?: string;
          user_id?: string;
          workout_day_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_sessions_workout_day_id_user_id_fkey";
            columns: ["workout_day_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "workout_days";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      workout_splits: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          template_key: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          template_key?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          template_key?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_splits_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      are_friends: { Args: { p_a: string; p_b: string }; Returns: boolean };
      can_join_gym: { Args: { target: string }; Returns: boolean };
      can_view: {
        Args: {
          p_level: Database["public"]["Enums"]["visibility_level"];
          p_owner: string;
        };
        Returns: boolean;
      };
      common_exercises: {
        Args: { p_friend: string };
        Returns: {
          out_art: string;
          out_id: string;
          out_muscle: Database["public"]["Enums"]["muscle_group"];
          out_name: string;
          out_slug: string;
        }[];
      };
      compare_exercise: {
        Args: { p_exercise: string; p_friend: string };
        Returns: {
          out_best_kg: number;
          out_best_unit: Database["public"]["Enums"]["weight_unit"];
          out_best_weight: number;
          out_latest_date: string;
          out_latest_kg: number;
          out_latest_unit: Database["public"]["Enums"]["weight_unit"];
          out_latest_weight: number;
          out_times: number;
          out_who: string;
        }[];
      };
      complete_onboarding: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      create_split: {
        Args: { p_days: Json; p_name: string; p_template_key: string };
        Returns: string;
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      delete_split: { Args: { p_split: string }; Returns: undefined };
      friend_exercise_history: {
        Args: { p_exercise: string; p_friend: string };
        Returns: {
          out_date: string;
          out_unit: Database["public"]["Enums"]["weight_unit"];
          out_weight: number;
          out_weight_kg: number;
        }[];
      };
      friend_feed: {
        Args: { p_since: string };
        Returns: {
          out_avatar_path: string;
          out_completed_at: string;
          out_display_name: string;
          out_exercises: number;
          out_session_date: string;
          out_title: string;
          out_user_id: string;
          out_username: string;
        }[];
      };
      friends_overview: {
        Args: Record<PropertyKey, never>;
        Returns: {
          out_avatar_path: string;
          out_display_name: string;
          out_other_id: string;
          out_request_id: string;
          out_since: string;
          out_state: string;
          out_username: string;
          out_wrepcheck_id: string;
        }[];
      };
      gym_mates: {
        Args: Record<PropertyKey, never>;
        Returns: {
          out_avatar_path: string;
          out_display_name: string;
          out_id: string;
          out_relation: string;
          out_username: string;
          out_wrepcheck_id: string;
        }[];
      };
      gym_member_count: { Args: { target: string }; Returns: number };
      is_username_available: { Args: { candidate: string }; Returns: boolean };
      member_profile: {
        Args: { p_user: string };
        Returns: {
          out_activity_visible: boolean;
          out_avatar_path: string;
          out_charts_visible: boolean;
          out_display_name: string;
          out_gym_city: string;
          out_gym_name: string;
          out_id: string;
          out_joined: string;
          out_last_workout: string;
          out_profile_visible: boolean;
          out_relation: string;
          out_username: string;
          out_weekly_target: number;
          out_weights_visible: boolean;
          out_workouts_30d: number;
          out_wrepcheck_id: string;
        }[];
      };
      move_day_exercise: {
        Args: { p_day: string; p_dir: number; p_exercise: string };
        Returns: undefined;
      };
      move_workout_day: {
        Args: { p_day: string; p_dir: number };
        Returns: undefined;
      };
      previous_record: {
        Args: { p_exercise: string; p_session: string };
        Returns: {
          out_session_date: string;
          out_session_id: string;
          out_unit: Database["public"]["Enums"]["weight_unit"];
          out_weight: number;
          out_weight_kg: number;
        }[];
      };
      recent_progress: {
        Args: { p_days?: number };
        Returns: {
          out_art: string;
          out_convention: Database["public"]["Enums"]["tracking_convention"];
          out_exercise_id: string;
          out_muscle: Database["public"]["Enums"]["muscle_group"];
          out_name: string;
          out_previous_kg: number;
          out_prior_best_kg: number;
          out_session_date: string;
          out_session_id: string;
          out_slug: string;
          out_unit: Database["public"]["Enums"]["weight_unit"];
          out_weight: number;
          out_weight_kg: number;
        }[];
      };
      records_between: {
        Args: { p_from: string; p_to: string };
        Returns: {
          out_art: string;
          out_convention: Database["public"]["Enums"]["tracking_convention"];
          out_exercise_id: string;
          out_muscle: Database["public"]["Enums"]["muscle_group"];
          out_name: string;
          out_previous_kg: number;
          out_prior_best_kg: number;
          out_session_date: string;
          out_session_id: string;
          out_slug: string;
          out_unit: Database["public"]["Enums"]["weight_unit"];
          out_weight: number;
          out_weight_kg: number;
        }[];
      };
      relation_to: { Args: { p_other: string }; Returns: string };
      remove_friendship: { Args: { p_other: string }; Returns: boolean };
      respond_friend_request: {
        Args: { p_accept: boolean; p_request: string };
        Returns: string;
      };
      save_exercise_record: {
        Args: {
          p_exercise: string;
          p_session: string;
          p_unit: Database["public"]["Enums"]["weight_unit"];
          p_weight: number;
        };
        Returns: {
          out_result: string;
          out_unit: Database["public"]["Enums"]["weight_unit"];
          out_weight: number;
          out_weight_kg: number;
        }[];
      };
      search_members: {
        Args: { p_query: string };
        Returns: {
          out_avatar_path: string;
          out_display_name: string;
          out_id: string;
          out_relation: string;
          out_username: string;
          out_wrepcheck_id: string;
        }[];
      };
      send_friend_request: { Args: { p_user: string }; Returns: string };
      set_active_split: { Args: { p_split: string }; Returns: undefined };
      verified_member_count: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      weekly_leaderboard: {
        Args: { p_week_start: string };
        Returns: {
          out_avatar_path: string;
          out_completed: number;
          out_display_name: string;
          out_is_me: boolean;
          out_target: number;
          out_user_id: string;
          out_username: string;
        }[];
      };
    };
    Enums: {
      account_status: "active" | "suspended" | "deleted";
      equipment_type: "barbell" | "dumbbell" | "cable" | "machine" | "bodyweight" | "smith" | "ez_bar";
      friendship_status: "pending" | "accepted";
      gym_status: "pending" | "verified" | "rejected";
      muscle_group: "back" | "chest" | "shoulders" | "biceps" | "triceps" | "legs";
      session_status: "draft" | "completed" | "cancelled";
      tracking_convention: "total_with_bar" | "per_dumbbell" | "machine_stack" | "added_load" | "assistance";
      visibility_level: "private" | "friends" | "public";
      weight_unit: "kg" | "lb";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      account_status: ["active", "suspended", "deleted"],
      equipment_type: ["barbell", "dumbbell", "cable", "machine", "bodyweight", "smith", "ez_bar"],
      friendship_status: ["pending", "accepted"],
      gym_status: ["pending", "verified", "rejected"],
      muscle_group: ["back", "chest", "shoulders", "biceps", "triceps", "legs"],
      session_status: ["draft", "completed", "cancelled"],
      tracking_convention: ["total_with_bar", "per_dumbbell", "machine_stack", "added_load", "assistance"],
      visibility_level: ["private", "friends", "public"],
      weight_unit: ["kg", "lb"],
    },
  },
} as const;
