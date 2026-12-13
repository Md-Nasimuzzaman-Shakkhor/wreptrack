export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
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
          phone_discoverable: boolean;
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
          phone_discoverable?: boolean;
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
          phone_discoverable?: boolean;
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
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      can_join_gym: { Args: { target: string }; Returns: boolean };
      complete_onboarding: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      is_username_available: { Args: { candidate: string }; Returns: boolean };
    };
    Enums: {
      account_status: "active" | "suspended" | "deleted";
      gym_status: "pending" | "verified" | "rejected";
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
      gym_status: ["pending", "verified", "rejected"],
      visibility_level: ["private", "friends", "public"],
      weight_unit: ["kg", "lb"],
    },
  },
} as const;
