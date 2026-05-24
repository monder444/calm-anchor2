create table if not exists therapist_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references therapist_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

alter table therapist_messages enable row level security;
create policy "Users manage own messages" on therapist_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
