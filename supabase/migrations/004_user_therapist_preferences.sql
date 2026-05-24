create table if not exists user_therapist_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  selected_therapist_id text not null default 'aria',
  updated_at timestamptz not null default now()
);

alter table user_therapist_preferences enable row level security;
create policy "Users manage own preferences" on user_therapist_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
