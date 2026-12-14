export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      exercise_records: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          session_id: string
          unit: Database["public"]["Enums"]["weight_unit"]
          updated_at: string
          user_id: string
          weight: number
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          session_id: string
          unit: Database["public"]["Enums"]["weight_unit"]
          updated_at?: string
          user_id: string
          weight: number
          weight_kg?: never
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          session_id?: string
          unit?: Database["public"]["Enums"]["weight_unit"]
          updated_at?: string
          user_id?: string
          weight?: number
          weight_kg?: never
        }
        Relationships: [
          {
            foreignKeyName: "exercise_records_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_records_session_id_user_id_fkey"
            columns: ["session_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      exercises: {
        Row: {
          aliases: string[]
          created_at: string
          description: string | null
          equipment: Database["public"]["Enums"]["equipment_type"]
          id: string
          illustration_path: string | null
          is_active: boolean
          muscle_group: Database["public"]["Enums"]["muscle_group"]
          name: string
          owner_id: string | null
          slug: string
          tracking_convention: Database["public"]["Enums"]["tracking_convention"]
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          created_at?: string
          description?: string | null
          equipment: Database["public"]["Enums"]["equipment_type"]
          id?: string
          illustration_path?: string | null
          is_active?: boolean
          muscle_group: Database["public"]["Enums"]["muscle_group"]
          name: string
          owner_id?: string | null
          slug?: string
          tracking_convention: Database["public"]["Enums"]["tracking_convention"]
        }
        Update: {
          aliases?: string[]
          created_at?: string
          description?: string | null
          equipment?: Database["public"]["Enums"]["equipment_type"]
          id?: string
          illustration_path?: string | null
          is_active?: boolean
          muscle_group?: Database["public"]["Enums"]["muscle_group"]
          name?: string
          owner_id?: string | null
          slug?: string
          tracking_convention?: Database["public"]["Enums"]["tracking_convention"]
        }
        Relationships: [
          {
            foreignKeyName: "exercises_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_memberships: {
        Row: {
          gym_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          gym_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          gym_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_memberships_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gyms: {
        Row: {
          area: string | null
          city: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          location_text: string | null
          logo_path: string | null
          name: string
          status: Database["public"]["Enums"]["gym_status"]
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          city: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          location_text?: string | null
          logo_path?: string | null
          name: string
          status?: Database["public"]["Enums"]["gym_status"]
        }
        Update: {
          area?: string | null
          city?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          location_text?: string | null
          logo_path?: string | null
          name?: string
          status?: Database["public"]["Enums"]["gym_status"]
        }
        Relationships: [
          {
            foreignKeyName: "gyms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          activity_visibility: Database["public"]["Enums"]["visibility_level"]
          avatar_path: string | null
          charts_visibility: Database["public"]["Enums"]["visibility_level"]
          created_at: string
          display_name: string | null
          gym_discoverable: boolean
          id: string
          is_test_account: boolean
          onboarding_completed_at: string | null
          profile_visibility: Database["public"]["Enums"]["visibility_level"]
          updated_at: string
          username: string | null
          weekly_target: number
          weight_unit: Database["public"]["Enums"]["weight_unit"]
          weights_visibility: Database["public"]["Enums"]["visibility_level"]
          wrepcheck_id: string
        }
        ComputedFields: never
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          activity_visibility?: Database["public"]["Enums"]["visibility_level"]
          avatar_path?: string | null
          charts_visibility?: Database["public"]["Enums"]["visibility_level"]
          created_at?: string
          display_name?: string | null
          gym_discoverable?: boolean
          id: string
          is_test_account?: boolean
          onboarding_completed_at?: string | null
          profile_visibility?: Database["public"]["Enums"]["visibility_level"]
          updated_at?: string
          username?: string | null
          weekly_target?: number
          weight_unit?: Database["public"]["Enums"]["weight_unit"]
          weights_visibility?: Database["public"]["Enums"]["visibility_level"]
          wrepcheck_id?: string
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          activity_visibility?: Database["public"]["Enums"]["visibility_level"]
          avatar_path?: string | null
          charts_visibility?: Database["public"]["Enums"]["visibility_level"]
          created_at?: string
          display_name?: string | null
          gym_discoverable?: boolean
          id?: string
          is_test_account?: boolean
          onboarding_completed_at?: string | null
          profile_visibility?: Database["public"]["Enums"]["visibility_level"]
          updated_at?: string
          username?: string | null
          weekly_target?: number
          weight_unit?: Database["public"]["Enums"]["weight_unit"]
          weights_visibility?: Database["public"]["Enums"]["visibility_level"]
          wrepcheck_id?: string
        }
        Relationships: []
      }
      workout_day_exercises: {
        Row: {
          created_at: string
          day_id: string
          exercise_id: string
          position: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_id: string
          exercise_id: string
          position?: number
          user_id: string
        }
        Update: {
          created_at?: string
          day_id?: string
          exercise_id?: string
          position?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_day_exercises_day_id_user_id_fkey"
            columns: ["day_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workout_days"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "workout_day_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_days: {
        Row: {
          created_at: string
          id: string
          muscle_groups: Database["public"]["Enums"]["muscle_group"][]
          name: string
          position: number
          split_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          muscle_groups?: Database["public"]["Enums"]["muscle_group"][]
          name: string
          position?: number
          split_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          muscle_groups?: Database["public"]["Enums"]["muscle_group"][]
          name?: string
          position?: number
          split_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_days_split_id_user_id_fkey"
            columns: ["split_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workout_splits"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          session_date: string
          started_at: string
          status: Database["public"]["Enums"]["session_status"]
          title: string
          user_id: string
          workout_day_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          session_date: string
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          title: string
          user_id: string
          workout_day_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          session_date?: string
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          title?: string
          user_id?: string
          workout_day_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_workout_day_id_user_id_fkey"
            columns: ["workout_day_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workout_days"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      workout_splits: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          template_key: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          template_key?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          template_key?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_splits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_join_gym: { Args: { target: string }; Returns: boolean }
      complete_onboarding: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_split: {
        Args: { p_days: Json; p_name: string; p_template_key: string }
        Returns: string
      }
      delete_split: { Args: { p_split: string }; Returns: undefined }
      gym_member_count: { Args: { target: string }; Returns: number }
      is_username_available: { Args: { candidate: string }; Returns: boolean }
      move_day_exercise: {
        Args: { p_day: string; p_dir: number; p_exercise: string }
        Returns: undefined
      }
      move_workout_day: {
        Args: { p_day: string; p_dir: number }
        Returns: undefined
      }
      previous_record: {
        Args: { p_exercise: string; p_session: string }
        Returns: {
          out_session_date: string
          out_session_id: string
          out_unit: Database["public"]["Enums"]["weight_unit"]
          out_weight: number
          out_weight_kg: number
        }[]
      }
      recent_progress: {
        Args: { p_days?: number }
        Returns: {
          out_art: string
          out_convention: Database["public"]["Enums"]["tracking_convention"]
          out_exercise_id: string
          out_muscle: Database["public"]["Enums"]["muscle_group"]
          out_name: string
          out_previous_kg: number
          out_prior_best_kg: number
          out_session_date: string
          out_session_id: string
          out_slug: string
          out_unit: Database["public"]["Enums"]["weight_unit"]
          out_weight: number
          out_weight_kg: number
        }[]
      }
      records_between: {
        Args: { p_from: string; p_to: string }
        Returns: {
          out_art: string
          out_convention: Database["public"]["Enums"]["tracking_convention"]
          out_exercise_id: string
          out_muscle: Database["public"]["Enums"]["muscle_group"]
          out_name: string
          out_previous_kg: number
          out_prior_best_kg: number
          out_session_date: string
          out_session_id: string
          out_slug: string
          out_unit: Database["public"]["Enums"]["weight_unit"]
          out_weight: number
          out_weight_kg: number
        }[]
      }
      save_exercise_record: {
        Args: {
          p_exercise: string
          p_session: string
          p_unit: Database["public"]["Enums"]["weight_unit"]
          p_weight: number
        }
        Returns: {
          out_result: string
          out_unit: Database["public"]["Enums"]["weight_unit"]
          out_weight: number
          out_weight_kg: number
        }[]
      }
      set_active_split: { Args: { p_split: string }; Returns: undefined }
      verified_member_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: {
      account_status: "active" | "suspended" | "deleted"
      equipment_type:
        | "barbell"
        | "dumbbell"
        | "cable"
        | "machine"
        | "bodyweight"
        | "smith"
        | "ez_bar"
      gym_status: "pending" | "verified" | "rejected"
      muscle_group:
        | "back"
        | "chest"
        | "shoulders"
        | "biceps"
        | "triceps"
        | "legs"
      session_status: "draft" | "completed" | "cancelled"
      tracking_convention:
        | "total_with_bar"
        | "per_dumbbell"
        | "machine_stack"
        | "added_load"
        | "assistance"
      visibility_level: "private" | "friends" | "public"
      weight_unit: "kg" | "lb"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_status: ["active", "suspended", "deleted"],
      equipment_type: [
        "barbell",
        "dumbbell",
        "cable",
        "machine",
        "bodyweight",
        "smith",
        "ez_bar",
      ],
      gym_status: ["pending", "verified", "rejected"],
      muscle_group: ["back", "chest", "shoulders", "biceps", "triceps", "legs"],
      session_status: ["draft", "completed", "cancelled"],
      tracking_convention: [
        "total_with_bar",
        "per_dumbbell",
        "machine_stack",
        "added_load",
        "assistance",
      ],
      visibility_level: ["private", "friends", "public"],
      weight_unit: ["kg", "lb"],
    },
  },
} as const
