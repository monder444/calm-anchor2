export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { user_id: string; display_name: string; avatar_url: string | null; created_at: string };
        Insert: { user_id: string; display_name?: string; avatar_url?: string | null };
        Update: { display_name?: string; avatar_url?: string | null };
      };
      therapist_sessions: {
        Row: { id: string; user_id: string; therapist_id: string; topic: string | null; started_at: string; ended_at: string | null };
        Insert: { user_id: string; therapist_id: string; topic?: string | null; started_at?: string };
        Update: { ended_at?: string | null };
      };
      therapist_messages: {
        Row: { id: string; session_id: string; user_id: string; role: string; content: string; created_at: string };
        Insert: { session_id: string; user_id: string; role: string; content: string };
        Update: never;
      };
      user_therapist_preferences: {
        Row: { user_id: string; selected_therapist_id: string; updated_at: string };
        Insert: { user_id: string; selected_therapist_id?: string };
        Update: { selected_therapist_id?: string; updated_at?: string };
      };
    };
  };
}
