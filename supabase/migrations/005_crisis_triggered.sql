alter table therapist_sessions
  add column if not exists system_prompt text,
  add column if not exists crisis_triggered boolean not null default false;
