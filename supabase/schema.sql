-- StudyFlow cloud persistence (Supabase PostgreSQL)
-- Run this script in Supabase Dashboard -> SQL Editor.
-- Each signed-in user can access only their own row.

create table if not exists public.studyflow_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint studyflow_data_payload_is_object
    check (jsonb_typeof(data) = 'object')
);

create index if not exists studyflow_data_updated_at_idx
  on public.studyflow_data (updated_at desc);

create or replace function public.set_studyflow_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_studyflow_updated_at() from public;

drop trigger if exists studyflow_data_set_updated_at on public.studyflow_data;
create trigger studyflow_data_set_updated_at
before update on public.studyflow_data
for each row execute function public.set_studyflow_updated_at();

alter table public.studyflow_data enable row level security;

drop policy if exists "Users can read their own StudyFlow data" on public.studyflow_data;
create policy "Users can read their own StudyFlow data"
on public.studyflow_data for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own StudyFlow data" on public.studyflow_data;
create policy "Users can create their own StudyFlow data"
on public.studyflow_data for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own StudyFlow data" on public.studyflow_data;
create policy "Users can update their own StudyFlow data"
on public.studyflow_data for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

revoke all on public.studyflow_data from anon;
grant select, insert, update on public.studyflow_data to authenticated;
