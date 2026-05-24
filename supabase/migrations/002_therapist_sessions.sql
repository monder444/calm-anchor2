create table if not exists therapist_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  therapist_id text not null,
  topic text,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

alter table therapist_sessions enable row level security;
create policy "Users manage own sessions" on therapist_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
