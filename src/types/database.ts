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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          business_name: string
          default_currency: string
          default_session_minutes: number
          id: boolean
          overdue_grace_days: number
          session_generation_weeks: number
          time_zone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_name?: string
          default_currency?: string
          default_session_minutes?: number
          id?: boolean
          overdue_grace_days?: number
          session_generation_weeks?: number
          time_zone?: string
          updated_at?: string
        }
        Update: {
          business_name?: string
          default_currency?: string
          default_session_minutes?: number
          id?: boolean
          overdue_grace_days?: number
          session_generation_weeks?: number
          time_zone?: string
          updated_at?: string
        }
        Relationships: []
      }
      assessments: {
        Row: {
          archived_at: string | null
          assessed_on: string
          cefr_level: Database["public"]["Enums"]["cefr_level"]
          created_at: string
          created_by: string | null
          goals: string | null
          id: string
          improvement_areas: string | null
          kind: Database["public"]["Enums"]["assessment_kind"]
          notes: string | null
          recommendations: string | null
          session_id: string | null
          strengths: string | null
          student_id: string
          target_cefr_level: Database["public"]["Enums"]["cefr_level"] | null
          updated_at: string
          weaknesses: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          assessed_on?: string
          cefr_level: Database["public"]["Enums"]["cefr_level"]
          created_at?: string
          created_by?: string | null
          goals?: string | null
          id?: string
          improvement_areas?: string | null
          kind?: Database["public"]["Enums"]["assessment_kind"]
          notes?: string | null
          recommendations?: string | null
          session_id?: string | null
          strengths?: string | null
          student_id: string
          target_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          updated_at?: string
          weaknesses?: string | null
        }
        Update: {
          archived_at?: string | null
          assessed_on?: string
          cefr_level?: Database["public"]["Enums"]["cefr_level"]
          created_at?: string
          created_by?: string | null
          goals?: string | null
          id?: string
          improvement_areas?: string | null
          kind?: Database["public"]["Enums"]["assessment_kind"]
          notes?: string | null
          recommendations?: string | null
          session_id?: string | null
          strengths?: string | null
          student_id?: string
          target_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          updated_at?: string
          weaknesses?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_session_fk"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_session_fk"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          at: string
          before: Json | null
          id: number
          row_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          at?: string
          before?: Json | null
          id?: never
          row_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          at?: string
          before?: Json | null
          id?: never
          row_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      billing_adjustments: {
        Row: {
          amount_minor: number
          billing_period_id: string
          created_at: string
          created_by: string | null
          id: string
          reason: string
          updated_at: string
          void_reason: string | null
          voided_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          billing_period_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          reason: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          amount_minor?: number
          billing_period_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_adjustments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_month_list"
            referencedColumns: ["billing_period_id"]
          },
          {
            foreignKeyName: "billing_adjustments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_period_balances"
            referencedColumns: ["billing_period_id"]
          },
          {
            foreignKeyName: "billing_adjustments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_adjustments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_periods: {
        Row: {
          amount_due_minor: number
          created_at: string
          created_by: string | null
          currency: string
          due_date: string
          enrollment_id: string | null
          id: string
          notes: string | null
          period_end: string
          period_start: string
          student_id: string | null
          subscription_id: string
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          waive_reason: string | null
          waived: boolean
        }
        ComputedFields: never
        Insert: {
          amount_due_minor: number
          created_at?: string
          created_by?: string | null
          currency?: string
          due_date: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          period_end: string
          period_start: string
          student_id?: string | null
          subscription_id: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          waive_reason?: string | null
          waived?: boolean
        }
        Update: {
          amount_due_minor?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          due_date?: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          period_end?: string
          period_start?: string
          student_id?: string | null
          subscription_id?: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          waive_reason?: string | null
          waived?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "billing_periods_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscription_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_conflicts: {
        Row: {
          app_snapshot: Json | null
          created_at: string
          google_event_id: string | null
          google_snapshot: Json | null
          id: string
          kind: Database["public"]["Enums"]["calendar_conflict_kind"]
          mapping_id: string | null
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app_snapshot?: Json | null
          created_at?: string
          google_event_id?: string | null
          google_snapshot?: Json | null
          id?: string
          kind: Database["public"]["Enums"]["calendar_conflict_kind"]
          mapping_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          updated_at?: string
        }
        Update: {
          app_snapshot?: Json | null
          created_at?: string
          google_event_id?: string | null
          google_snapshot?: Json | null
          id?: string
          kind?: Database["public"]["Enums"]["calendar_conflict_kind"]
          mapping_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_conflicts_mapping_id_fkey"
            columns: ["mapping_id"]
            isOneToOne: false
            referencedRelation: "calendar_event_mappings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_conflicts_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_event_mappings: {
        Row: {
          connection_id: string
          created_at: string
          google_etag: string | null
          google_event_id: string
          id: string
          last_error: string | null
          last_pulled_updated_at: string | null
          last_pushed_at: string | null
          last_pushed_hash: string | null
          session_id: string
          sync_state: Database["public"]["Enums"]["calendar_sync_state"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connection_id: string
          created_at?: string
          google_etag?: string | null
          google_event_id: string
          id?: string
          last_error?: string | null
          last_pulled_updated_at?: string | null
          last_pushed_at?: string | null
          last_pushed_hash?: string | null
          session_id: string
          sync_state?: Database["public"]["Enums"]["calendar_sync_state"]
          updated_at?: string
        }
        Update: {
          connection_id?: string
          created_at?: string
          google_etag?: string | null
          google_event_id?: string
          id?: string
          last_error?: string | null
          last_pulled_updated_at?: string | null
          last_pushed_at?: string | null
          last_pushed_hash?: string | null
          session_id?: string
          sync_state?: Database["public"]["Enums"]["calendar_sync_state"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_event_mappings_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "google_calendar_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_event_mappings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "session_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_event_mappings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_sync_jobs: {
        Row: {
          attempts: number
          connection_id: string
          created_at: string
          id: string
          last_error: string | null
          next_attempt_at: string
          operation: Database["public"]["Enums"]["calendar_job_operation"]
          payload_hash: string | null
          session_id: string
          status: Database["public"]["Enums"]["calendar_job_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          connection_id: string
          created_at?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          operation: Database["public"]["Enums"]["calendar_job_operation"]
          payload_hash?: string | null
          session_id: string
          status?: Database["public"]["Enums"]["calendar_job_status"]
          updated_at?: string
        }
        Update: {
          attempts?: number
          connection_id?: string
          created_at?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          operation?: Database["public"]["Enums"]["calendar_job_operation"]
          payload_hash?: string | null
          session_id?: string
          status?: Database["public"]["Enums"]["calendar_job_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_sync_jobs_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "google_calendar_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_sync_jobs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_sync_jobs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_sync_log: {
        Row: {
          connection_id: string | null
          created_at: string
          detail: Json | null
          direction: string
          google_event_id: string | null
          id: number
          outcome: string
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          connection_id?: string | null
          created_at?: string
          detail?: Json | null
          direction: string
          google_event_id?: string | null
          id?: never
          outcome: string
          session_id?: string | null
        }
        Update: {
          connection_id?: string | null
          created_at?: string
          detail?: Json | null
          direction?: string
          google_event_id?: string | null
          id?: never
          outcome?: string
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calendar_sync_log_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "google_calendar_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_sync_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_sync_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          email: string | null
          full_name: string
          id: string
          notes: string | null
          phone: string | null
          social_handle: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name: string
          id?: string
          notes?: string | null
          phone?: string | null
          social_handle?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string | null
          social_handle?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_categories: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name_ar: string
          name_en: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar: string
          name_en: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar?: string
          name_en?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          archived_at: string | null
          category_id: string
          created_at: string
          created_by: string | null
          default_duration_minutes: number | null
          delivery_type: Database["public"]["Enums"]["delivery_type"]
          ends_on: string | null
          enrolled_on: string
          id: string
          learning_plan_id: string | null
          notes: string | null
          starts_on: string | null
          status: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category_id: string
          created_at?: string
          created_by?: string | null
          default_duration_minutes?: number | null
          delivery_type: Database["public"]["Enums"]["delivery_type"]
          ends_on?: string | null
          enrolled_on?: string
          id?: string
          learning_plan_id?: string | null
          notes?: string | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          category_id?: string
          created_at?: string
          created_by?: string | null
          default_duration_minutes?: number | null
          delivery_type?: Database["public"]["Enums"]["delivery_type"]
          ends_on?: string | null
          enrolled_on?: string
          id?: string
          learning_plan_id?: string | null
          notes?: string | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category_usage"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "enrollments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_learning_plan_id_fkey"
            columns: ["learning_plan_id"]
            isOneToOne: false
            referencedRelation: "learning_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      google_calendar_connections: {
        Row: {
          busy_calendar_ids: string[]
          calendar_id: string | null
          channel_expires_at: string | null
          channel_id: string | null
          channel_resource_id: string | null
          channel_token_hash: string | null
          created_at: string
          google_account_email: string
          id: string
          last_full_sync_at: string | null
          last_incremental_sync_at: string | null
          refresh_token_secret_id: string | null
          scopes: string[]
          staff_id: string
          status: Database["public"]["Enums"]["calendar_connection_status"]
          sync_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          busy_calendar_ids?: string[]
          calendar_id?: string | null
          channel_expires_at?: string | null
          channel_id?: string | null
          channel_resource_id?: string | null
          channel_token_hash?: string | null
          created_at?: string
          google_account_email: string
          id?: string
          last_full_sync_at?: string | null
          last_incremental_sync_at?: string | null
          refresh_token_secret_id?: string | null
          scopes?: string[]
          staff_id: string
          status?: Database["public"]["Enums"]["calendar_connection_status"]
          sync_token?: string | null
          updated_at?: string
        }
        Update: {
          busy_calendar_ids?: string[]
          calendar_id?: string | null
          channel_expires_at?: string | null
          channel_id?: string | null
          channel_resource_id?: string | null
          channel_token_hash?: string | null
          created_at?: string
          google_account_email?: string
          id?: string
          last_full_sync_at?: string | null
          last_incremental_sync_at?: string | null
          refresh_token_secret_id?: string | null
          scopes?: string[]
          staff_id?: string
          status?: Database["public"]["Enums"]["calendar_connection_status"]
          sync_token?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_calendar_connections_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_memberships: {
        Row: {
          created_at: string
          enrollment_id: string
          group_id: string
          id: string
          joined_on: string
          leave_reason: string | null
          left_on: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enrollment_id: string
          group_id: string
          id?: string
          joined_on?: string
          leave_reason?: string | null
          left_on?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          enrollment_id?: string
          group_id?: string
          id?: string
          joined_on?: string
          leave_reason?: string | null
          left_on?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_memberships_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_memberships_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_memberships_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "group_memberships_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_memberships_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          archived_at: string | null
          category_id: string
          cefr_level: Database["public"]["Enums"]["cefr_level"] | null
          code: string
          created_at: string
          created_by: string | null
          created_on: string
          id: string
          name: string
          notes: string | null
          objectives: string | null
          status: Database["public"]["Enums"]["group_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category_id: string
          cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          code: string
          created_at?: string
          created_by?: string | null
          created_on?: string
          id?: string
          name: string
          notes?: string | null
          objectives?: string | null
          status?: Database["public"]["Enums"]["group_status"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          category_id?: string
          cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          code?: string
          created_at?: string
          created_by?: string | null
          created_on?: string
          id?: string
          name?: string
          notes?: string | null
          objectives?: string | null
          status?: Database["public"]["Enums"]["group_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "groups_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category_usage"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "groups_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      homework: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          due_on: string | null
          enrollment_id: string | null
          feedback: string | null
          id: string
          reviewed_in_session_id: string | null
          session_participant_id: string
          status: Database["public"]["Enums"]["homework_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description: string
          due_on?: string | null
          enrollment_id?: string | null
          feedback?: string | null
          id?: string
          reviewed_in_session_id?: string | null
          session_participant_id: string
          status?: Database["public"]["Enums"]["homework_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          due_on?: string | null
          enrollment_id?: string | null
          feedback?: string | null
          id?: string
          reviewed_in_session_id?: string | null
          session_participant_id?: string
          status?: Database["public"]["Enums"]["homework_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_reviewed_in_session_id_fkey"
            columns: ["reviewed_in_session_id"]
            isOneToOne: false
            referencedRelation: "session_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_reviewed_in_session_id_fkey"
            columns: ["reviewed_in_session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_session_participant_id_fkey"
            columns: ["session_participant_id"]
            isOneToOne: false
            referencedRelation: "session_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_plans: {
        Row: {
          archived_at: string | null
          assessment_id: string | null
          created_at: string
          created_by: string | null
          current_cefr_level: Database["public"]["Enums"]["cefr_level"] | null
          estimated_sessions: number | null
          estimated_weeks: number | null
          focus_skills: string[]
          id: string
          notes: string | null
          objectives: string | null
          recommended_category_id: string | null
          sessions_per_week: number | null
          status: Database["public"]["Enums"]["learning_plan_status"]
          student_id: string
          target_cefr_level: Database["public"]["Enums"]["cefr_level"] | null
          updated_at: string
          weaknesses: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          assessment_id?: string | null
          created_at?: string
          created_by?: string | null
          current_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          estimated_sessions?: number | null
          estimated_weeks?: number | null
          focus_skills?: string[]
          id?: string
          notes?: string | null
          objectives?: string | null
          recommended_category_id?: string | null
          sessions_per_week?: number | null
          status?: Database["public"]["Enums"]["learning_plan_status"]
          student_id: string
          target_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          updated_at?: string
          weaknesses?: string | null
        }
        Update: {
          archived_at?: string | null
          assessment_id?: string | null
          created_at?: string
          created_by?: string | null
          current_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          estimated_sessions?: number | null
          estimated_weeks?: number | null
          focus_skills?: string[]
          id?: string
          notes?: string | null
          objectives?: string | null
          recommended_category_id?: string | null
          sessions_per_week?: number | null
          status?: Database["public"]["Enums"]["learning_plan_status"]
          student_id?: string
          target_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null
          updated_at?: string
          weaknesses?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_plans_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_plans_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "student_current_levels"
            referencedColumns: ["assessment_id"]
          },
          {
            foreignKeyName: "learning_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_plans_recommended_category_id_fkey"
            columns: ["recommended_category_id"]
            isOneToOne: false
            referencedRelation: "category_usage"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "learning_plans_recommended_category_id_fkey"
            columns: ["recommended_category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_plans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_plans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name_ar: string
          name_en: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar: string
          name_en: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar?: string
          name_en?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_minor: number
          billing_period_id: string
          created_at: string
          created_by: string | null
          currency: string
          enrollment_id: string
          id: string
          idempotency_key: string
          notes: string | null
          paid_on: string
          payment_method_id: string
          reference: string | null
          student_id: string
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          billing_period_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          enrollment_id: string
          id?: string
          idempotency_key: string
          notes?: string | null
          paid_on: string
          payment_method_id: string
          reference?: string | null
          student_id: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount_minor?: number
          billing_period_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          enrollment_id?: string
          id?: string
          idempotency_key?: string
          notes?: string | null
          paid_on?: string
          payment_method_id?: string
          reference?: string | null
          student_id?: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_month_list"
            referencedColumns: ["billing_period_id"]
          },
          {
            foreignKeyName: "payments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_period_balances"
            referencedColumns: ["billing_period_id"]
          },
          {
            foreignKeyName: "payments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_schedules: {
        Row: {
          created_at: string
          created_by: string | null
          duration_minutes: number
          effective_from: string
          effective_until: string | null
          enrollment_id: string | null
          group_id: string | null
          id: string
          location: string | null
          meeting_url: string | null
          start_time: string
          time_zone: string
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          duration_minutes: number
          effective_from: string
          effective_until?: string | null
          enrollment_id?: string | null
          group_id?: string | null
          id?: string
          location?: string | null
          meeting_url?: string | null
          start_time: string
          time_zone?: string
          updated_at?: string
          weekday: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          effective_from?: string
          effective_until?: string | null
          enrollment_id?: string | null
          group_id?: string | null
          id?: string
          location?: string | null
          meeting_url?: string | null
          start_time?: string
          time_zone?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "recurring_schedules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "recurring_schedules_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      session_participants: {
        Row: {
          attendance: Database["public"]["Enums"]["attendance_status"]
          attendance_note: string | null
          created_at: string
          enrollment_id: string | null
          id: string
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendance?: Database["public"]["Enums"]["attendance_status"]
          attendance_note?: string | null
          created_at?: string
          enrollment_id?: string | null
          id?: string
          session_id: string
          updated_at?: string
        }
        Update: {
          attendance?: Database["public"]["Enums"]["attendance_status"]
          attendance_note?: string | null
          created_at?: string
          enrollment_id?: string | null
          id?: string
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_participants_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_participants_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_progress: {
        Row: {
          created_at: string
          created_by: string | null
          difficulties: string | null
          id: string
          improvements: string | null
          next_objectives: string | null
          performance: string | null
          rating: number | null
          session_participant_id: string
          skills_practiced: string[]
          teacher_notes: string | null
          topics_covered: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          difficulties?: string | null
          id?: string
          improvements?: string | null
          next_objectives?: string | null
          performance?: string | null
          rating?: number | null
          session_participant_id: string
          skills_practiced?: string[]
          teacher_notes?: string | null
          topics_covered?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          difficulties?: string | null
          id?: string
          improvements?: string | null
          next_objectives?: string | null
          performance?: string | null
          rating?: number | null
          session_participant_id?: string
          skills_practiced?: string[]
          teacher_notes?: string | null
          topics_covered?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_progress_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_progress_session_participant_id_fkey"
            columns: ["session_participant_id"]
            isOneToOne: true
            referencedRelation: "session_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          enrollment_id: string | null
          group_id: string | null
          id: string
          is_exception: boolean
          location: string | null
          meeting_url: string | null
          notes: string | null
          occurrence_date: string | null
          previous_starts_at: string | null
          recurring_schedule_id: string | null
          session_type: Database["public"]["Enums"]["session_type"]
          starts_at: string
          status: Database["public"]["Enums"]["session_status"]
          status_reason: string | null
          student_id: string | null
          teacher_id: string | null
          time_zone: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          enrollment_id?: string | null
          group_id?: string | null
          id?: string
          is_exception?: boolean
          location?: string | null
          meeting_url?: string | null
          notes?: string | null
          occurrence_date?: string | null
          previous_starts_at?: string | null
          recurring_schedule_id?: string | null
          session_type?: Database["public"]["Enums"]["session_type"]
          starts_at: string
          status?: Database["public"]["Enums"]["session_status"]
          status_reason?: string | null
          student_id?: string | null
          teacher_id?: string | null
          time_zone?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          enrollment_id?: string | null
          group_id?: string | null
          id?: string
          is_exception?: boolean
          location?: string | null
          meeting_url?: string | null
          notes?: string | null
          occurrence_date?: string | null
          previous_starts_at?: string | null
          recurring_schedule_id?: string | null
          session_type?: Database["public"]["Enums"]["session_type"]
          starts_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          status_reason?: string | null
          student_id?: string | null
          teacher_id?: string | null
          time_zone?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_recurring_schedule_id_fkey"
            columns: ["recurring_schedule_id"]
            isOneToOne: false
            referencedRelation: "recurring_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          locale: Database["public"]["Enums"]["app_locale"]
          role: Database["public"]["Enums"]["staff_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id: string
          is_active?: boolean
          locale?: Database["public"]["Enums"]["app_locale"]
          role?: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          locale?: Database["public"]["Enums"]["app_locale"]
          role?: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Relationships: []
      }
      student_contacts: {
        Row: {
          contact_id: string
          created_at: string
          id: string
          is_primary: boolean
          relationship: Database["public"]["Enums"]["contact_relationship"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          id?: string
          is_primary?: boolean
          relationship?: Database["public"]["Enums"]["contact_relationship"]
          student_id: string
          updated_at?: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          id?: string
          is_primary?: boolean
          relationship?: Database["public"]["Enums"]["contact_relationship"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_contacts_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_contacts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_contacts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string | null
          archived_at: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          email: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"] | null
          id: string
          notes: string | null
          phone: string | null
          registration_date: string
          school_grade: number | null
          social_handle: string | null
          status: Database["public"]["Enums"]["student_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          email?: string | null
          full_name: string
          gender?: Database["public"]["Enums"]["gender"] | null
          id?: string
          notes?: string | null
          phone?: string | null
          registration_date?: string
          school_grade?: number | null
          social_handle?: string | null
          status?: Database["public"]["Enums"]["student_status"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          email?: string | null
          full_name?: string
          gender?: Database["public"]["Enums"]["gender"] | null
          id?: string
          notes?: string | null
          phone?: string | null
          registration_date?: string
          school_grade?: number | null
          social_handle?: string | null
          status?: Database["public"]["Enums"]["student_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_cycle: Database["public"]["Enums"]["billing_cycle"]
          billing_day: number
          created_at: string
          created_by: string | null
          currency: string
          effective_from: string
          effective_to: string | null
          enrollment_id: string
          expected_sessions_per_cycle: number | null
          id: string
          monthly_amount_minor: number
          pricing_model: Database["public"]["Enums"]["pricing_model"]
          pricing_notes: string | null
          renewal_notes: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          billing_day: number
          created_at?: string
          created_by?: string | null
          currency?: string
          effective_from: string
          effective_to?: string | null
          enrollment_id: string
          expected_sessions_per_cycle?: number | null
          id?: string
          monthly_amount_minor: number
          pricing_model?: Database["public"]["Enums"]["pricing_model"]
          pricing_notes?: string | null
          renewal_notes?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Update: {
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          billing_day?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          effective_from?: string
          effective_to?: string | null
          enrollment_id?: string
          expected_sessions_per_cycle?: number | null
          id?: string
          monthly_amount_minor?: number
          pricing_model?: Database["public"]["Enums"]["pricing_model"]
          pricing_notes?: string | null
          renewal_notes?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      billing_month_list: {
        Row: {
          adjustment_count: number | null
          billing_period_id: string | null
          category_name_ar: string | null
          category_name_en: string | null
          currency: string | null
          due_date: string | null
          enrollment_id: string | null
          notes: string | null
          paid_minor: number | null
          period_end: string | null
          period_start: string | null
          remaining_minor: number | null
          status: Database["public"]["Enums"]["payment_status"] | null
          student_id: string | null
          student_name: string | null
          subscription_id: string | null
          total_due_minor: number | null
          waive_reason: string | null
          waived: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscription_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_period_balances: {
        Row: {
          billing_period_id: string | null
          currency: string | null
          due_date: string | null
          enrollment_id: string | null
          paid_minor: number | null
          period_end: string | null
          period_start: string | null
          remaining_minor: number | null
          status: Database["public"]["Enums"]["payment_status"] | null
          student_id: string | null
          subscription_id: string | null
          total_due_minor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscription_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      category_usage: {
        Row: {
          category_id: string | null
          usage_count: number | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          usage_count?: never
        }
        Update: {
          category_id?: string | null
          usage_count?: never
        }
        Relationships: []
      }
      enrollment_balances: {
        Row: {
          enrollment_id: string | null
          overdue_periods: number | null
          paid_minor: number | null
          remaining_minor: number | null
          student_id: string | null
          total_due_minor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollment_list: {
        Row: {
          archived_at: string | null
          category_code: string | null
          category_id: string | null
          category_name_ar: string | null
          category_name_en: string | null
          created_at: string | null
          default_duration_minutes: number | null
          delivery_type: Database["public"]["Enums"]["delivery_type"] | null
          ends_on: string | null
          enrolled_on: string | null
          group_code: string | null
          group_id: string | null
          group_name: string | null
          id: string | null
          learning_plan_id: string | null
          membership_id: string | null
          notes: string | null
          starts_on: string | null
          status: Database["public"]["Enums"]["enrollment_status"] | null
          student_archived_at: string | null
          student_id: string | null
          student_level: Database["public"]["Enums"]["cefr_level"] | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "enrollments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category_usage"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "enrollments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_learning_plan_id_fkey"
            columns: ["learning_plan_id"]
            isOneToOne: false
            referencedRelation: "learning_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      group_list: {
        Row: {
          archived_at: string | null
          category_code: string | null
          category_id: string | null
          category_name_ar: string | null
          category_name_en: string | null
          cefr_level: Database["public"]["Enums"]["cefr_level"] | null
          code: string | null
          created_at: string | null
          created_on: string | null
          current_members: number | null
          id: string | null
          name: string | null
          notes: string | null
          objectives: string | null
          status: Database["public"]["Enums"]["group_status"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "groups_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category_usage"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "groups_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_list: {
        Row: {
          amount_minor: number | null
          billing_period_id: string | null
          category_name_ar: string | null
          category_name_en: string | null
          created_at: string | null
          currency: string | null
          enrollment_id: string | null
          id: string | null
          method_name_ar: string | null
          method_name_en: string | null
          notes: string | null
          paid_on: string | null
          payment_method_id: string | null
          period_end: string | null
          period_start: string | null
          reference: string | null
          student_id: string | null
          student_name: string | null
          void_reason: string | null
          voided_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "payments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_month_list"
            referencedColumns: ["billing_period_id"]
          },
          {
            foreignKeyName: "payments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_period_balances"
            referencedColumns: ["billing_period_id"]
          },
          {
            foreignKeyName: "payments_billing_period_id_fkey"
            columns: ["billing_period_id"]
            isOneToOne: false
            referencedRelation: "billing_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      session_list: {
        Row: {
          attended_count: number | null
          category_name_ar: string | null
          category_name_en: string | null
          ends_at: string | null
          enrollment_id: string | null
          group_code: string | null
          group_id: string | null
          group_level: Database["public"]["Enums"]["cefr_level"] | null
          group_name: string | null
          id: string | null
          is_exception: boolean | null
          location: string | null
          meeting_url: string | null
          notes: string | null
          occurrence_date: string | null
          participant_count: number | null
          participant_student_ids: string[] | null
          pending_count: number | null
          previous_starts_at: string | null
          recurring_schedule_id: string | null
          session_type: Database["public"]["Enums"]["session_type"] | null
          starts_at: string | null
          status: Database["public"]["Enums"]["session_status"] | null
          status_reason: string | null
          student_id: string | null
          student_name: string | null
          time_zone: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_recurring_schedule_id_fkey"
            columns: ["recurring_schedule_id"]
            isOneToOne: false
            referencedRelation: "recurring_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      student_balances: {
        Row: {
          overdue_periods: number | null
          paid_minor: number | null
          remaining_minor: number | null
          student_id: string | null
          total_due_minor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_periods_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_current_levels: {
        Row: {
          assessed_on: string | null
          assessment_id: string | null
          cefr_level: Database["public"]["Enums"]["cefr_level"] | null
          student_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_list: {
        Row: {
          active_category_ids: string[] | null
          active_enrollments: number | null
          archived_at: string | null
          created_at: string | null
          current_level: Database["public"]["Enums"]["cefr_level"] | null
          email: string | null
          full_name: string | null
          has_group: boolean | null
          has_individual: boolean | null
          id: string | null
          phone: string | null
          primary_contact_name: string | null
          primary_contact_phone: string | null
          registration_date: string | null
          school_grade: number | null
          social_handle: string | null
          status: Database["public"]["Enums"]["student_status"] | null
        }
        ComputedFields: never
        Relationships: []
      }
      subscription_list: {
        Row: {
          billing_day: number | null
          category_id: string | null
          category_name_ar: string | null
          category_name_en: string | null
          created_at: string | null
          currency: string | null
          delivery_type: Database["public"]["Enums"]["delivery_type"] | null
          effective_from: string | null
          effective_to: string | null
          enrollment_id: string | null
          enrollment_status:
            | Database["public"]["Enums"]["enrollment_status"]
            | null
          expected_sessions_per_cycle: number | null
          id: string | null
          monthly_amount_minor: number | null
          next_due_date: string | null
          open_minor: number | null
          overdue_count: number | null
          pricing_model: Database["public"]["Enums"]["pricing_model"] | null
          pricing_notes: string | null
          status: Database["public"]["Enums"]["subscription_status"] | null
          student_id: string | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "enrollments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category_usage"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "enrollments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      attach_standard_triggers: {
        Args: { p_table: unknown }
        Returns: undefined
      }
      billing_anchor_on_or_before: {
        Args: { p_billing_day: number; p_date: string }
        Returns: string
      }
      business_today: { Args: Record<PropertyKey, never>; Returns: string }
      calendar_claim_jobs: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          connection_id: string
          created_at: string
          id: string
          last_error: string | null
          next_attempt_at: string
          operation: Database["public"]["Enums"]["calendar_job_operation"]
          payload_hash: string | null
          session_id: string
          status: Database["public"]["Enums"]["calendar_job_status"]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "calendar_sync_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      calendar_enqueue: {
        Args: {
          p_operation: Database["public"]["Enums"]["calendar_job_operation"]
          p_session_id: string
        }
        Returns: undefined
      }
      calendar_enqueue_all: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      calendar_forget_refresh_token: {
        Args: { p_connection_id: string }
        Returns: undefined
      }
      calendar_read_refresh_token: {
        Args: { p_connection_id: string }
        Returns: string
      }
      calendar_release_stuck_jobs: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      calendar_store_refresh_token: {
        Args: { p_connection_id: string; p_token: string }
        Returns: undefined
      }
      cancel_schedule_sessions_from: {
        Args: { p_from: string; p_schedule_id: string }
        Returns: number
      }
      change_schedule_from: {
        Args: {
          p_duration_minutes: number
          p_from: string
          p_location: string
          p_meeting_url: string
          p_schedule_id: string
          p_start_time: string
          p_weekday: number
        }
        Returns: string
      }
      change_subscription_price: {
        Args: {
          p_amount_minor: number
          p_from: string
          p_notes: string
          p_subscription_id: string
        }
        Returns: string
      }
      create_enrollment: {
        Args: {
          p_category_id: string
          p_default_duration_minutes: number
          p_delivery_type: Database["public"]["Enums"]["delivery_type"]
          p_ends_on: string
          p_enrolled_on: string
          p_group_id: string
          p_learning_plan_id: string
          p_notes: string
          p_starts_on: string
          p_status: Database["public"]["Enums"]["enrollment_status"]
          p_student_id: string
        }
        Returns: string
      }
      create_session: {
        Args: {
          p_date: string
          p_duration_minutes: number
          p_enrollment_id: string
          p_group_id: string
          p_location: string
          p_meeting_url: string
          p_notes: string
          p_session_type: Database["public"]["Enums"]["session_type"]
          p_start_time: string
          p_student_id: string
          p_title: string
        }
        Returns: string
      }
      end_schedule: {
        Args: { p_last_date: string; p_schedule_id: string }
        Returns: undefined
      }
      generate_billing_periods: {
        Args: { p_subscription_id?: string }
        Returns: number
      }
      generate_sessions: { Args: { p_schedule_id?: string }; Returns: number }
      local_to_instant: {
        Args: { p_date: string; p_time: string; p_tz: string }
        Returns: string
      }
      record_payment: {
        Args: {
          p_amount_minor: number
          p_billing_period_id: string
          p_idempotency_key: string
          p_notes: string
          p_paid_on: string
          p_payment_method_id: string
          p_reference: string
        }
        Returns: string
      }
      reschedule_session: {
        Args: {
          p_date: string
          p_duration_minutes: number
          p_session_id: string
          p_start_time: string
        }
        Returns: undefined
      }
      session_conflicts: {
        Args: { p_ends: string; p_exclude_id?: string; p_starts: string }
        Returns: string[]
      }
      set_session_status: {
        Args: {
          p_reason: string
          p_session_id: string
          p_status: Database["public"]["Enums"]["session_status"]
        }
        Returns: undefined
      }
      sync_session_participants: {
        Args: { p_session_ids?: string[] }
        Returns: undefined
      }
      void_billing_period: {
        Args: { p_billing_period_id: string; p_reason: string }
        Returns: undefined
      }
    }
    Enums: {
      app_locale: "ar" | "en"
      assessment_kind: "initial" | "follow_up"
      attendance_status: "pending" | "present" | "late" | "absent" | "excused"
      billing_cycle: "monthly"
      calendar_conflict_kind:
        | "both_changed"
        | "deleted_completed_session"
        | "unlinked_event"
        | "locked_session_changed"
      calendar_connection_status: "active" | "needs_reauth" | "disconnected"
      calendar_job_operation: "upsert" | "cancel"
      calendar_job_status: "queued" | "running" | "done" | "failed" | "dead"
      calendar_sync_state:
        | "pending"
        | "synced"
        | "error"
        | "conflict"
        | "unlinked"
      cefr_level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"
      contact_relationship:
        | "father"
        | "mother"
        | "guardian"
        | "sibling"
        | "spouse"
        | "self"
        | "other"
      delivery_type: "individual" | "group"
      enrollment_status:
        | "pending"
        | "active"
        | "paused"
        | "completed"
        | "withdrawn"
      gender: "male" | "female"
      group_status: "forming" | "active" | "closed"
      homework_status: "assigned" | "submitted" | "reviewed" | "skipped"
      learning_plan_status:
        | "draft"
        | "active"
        | "completed"
        | "superseded"
        | "cancelled"
      payment_status: "paid" | "partial" | "pending" | "overdue" | "waived"
      pricing_model:
        | "fixed_monthly"
        | "per_session_quantity"
        | "negotiated"
        | "custom"
      session_status:
        | "scheduled"
        | "completed"
        | "cancelled"
        | "rescheduled"
        | "no_show"
      session_type: "lesson" | "assessment" | "makeup"
      staff_role: "owner" | "admin" | "teacher"
      student_status:
        | "prospect"
        | "assessed"
        | "active"
        | "inactive"
        | "archived"
      subscription_status: "active" | "paused" | "cancelled" | "expired"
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
      app_locale: ["ar", "en"],
      assessment_kind: ["initial", "follow_up"],
      attendance_status: ["pending", "present", "late", "absent", "excused"],
      billing_cycle: ["monthly"],
      calendar_conflict_kind: [
        "both_changed",
        "deleted_completed_session",
        "unlinked_event",
        "locked_session_changed",
      ],
      calendar_connection_status: ["active", "needs_reauth", "disconnected"],
      calendar_job_operation: ["upsert", "cancel"],
      calendar_job_status: ["queued", "running", "done", "failed", "dead"],
      calendar_sync_state: [
        "pending",
        "synced",
        "error",
        "conflict",
        "unlinked",
      ],
      cefr_level: ["A1", "A2", "B1", "B2", "C1", "C2"],
      contact_relationship: [
        "father",
        "mother",
        "guardian",
        "sibling",
        "spouse",
        "self",
        "other",
      ],
      delivery_type: ["individual", "group"],
      enrollment_status: [
        "pending",
        "active",
        "paused",
        "completed",
        "withdrawn",
      ],
      gender: ["male", "female"],
      group_status: ["forming", "active", "closed"],
      homework_status: ["assigned", "submitted", "reviewed", "skipped"],
      learning_plan_status: [
        "draft",
        "active",
        "completed",
        "superseded",
        "cancelled",
      ],
      payment_status: ["paid", "partial", "pending", "overdue", "waived"],
      pricing_model: [
        "fixed_monthly",
        "per_session_quantity",
        "negotiated",
        "custom",
      ],
      session_status: [
        "scheduled",
        "completed",
        "cancelled",
        "rescheduled",
        "no_show",
      ],
      session_type: ["lesson", "assessment", "makeup"],
      staff_role: ["owner", "admin", "teacher"],
      student_status: [
        "prospect",
        "assessed",
        "active",
        "inactive",
        "archived",
      ],
      subscription_status: ["active", "paused", "cancelled", "expired"],
    },
  },
} as const
