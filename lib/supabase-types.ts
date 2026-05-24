export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { user_id: string; display_name: string; avatar_url: string | null; created_at: string };
        Insert: { user_id: string; display_name?: string; avatar_url?: string | null };
        Update: { display_name?: string; avatar_url?: string | null };
        Relationships: [];
      };
      therapist_sessions: {
        Row: {
          id: string;
          user_id: string;
          therapist_id: string;
          topic: string | null;
          system_prompt: string | null;
          started_at: string;
          ended_at: string | null;
          crisis_triggered: boolean;
        };
        Insert: {
          user_id: string;
          therapist_id: string;
          topic?: string | null;
          system_prompt?: string | null;
          started_at?: string;
        };
        Update: { ended_at?: string | null; crisis_triggered?: boolean };
        Relationships: [];
      };
      therapist_messages: {
        Row: { id: string; session_id: string; user_id: string; role: string; content: string; created_at: string };
        Insert: { session_id: string; user_id: string; role: string; content: string };
        Update: Record<string, never>;
        Relationships: [];
      };
      user_therapist_preferences: {
        Row: { user_id: string; selected_therapist_id: string; updated_at: string };
        Insert: { user_id: string; selected_therapist_id?: string };
        Update: { selected_therapist_id?: string; updated_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
