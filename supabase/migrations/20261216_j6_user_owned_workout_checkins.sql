-- J6: bind workout check-ins to a Supabase Auth user.
-- Existing J5 rows remain in the table with a NULL owner and are hidden by the new RLS rules.
alter table public.workout_checkins
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

create index if not exists workout_checkins_user_id_created_at_idx
  on public.workout_checkins (user_id, created_at desc);

comment on column public.workout_checkins.user_id is
  'Supabase Auth owner; legacy J5 rows may be NULL and are not visible to app users.';

alter table public.workout_checkins enable row level security;

-- Remove the previous anonymous check-in policy and any table-wide grants.
drop policy if exists "Mobile can create workout check-ins" on public.workout_checkins;
drop policy if exists "Authenticated users can read own workout check-ins" on public.workout_checkins;
drop policy if exists "Authenticated users can insert own workout check-ins" on public.workout_checkins;

revoke all privileges on table public.workout_checkins from public, anon, authenticated;
grant select, insert on table public.workout_checkins to authenticated;

revoke all privileges on sequence public.workout_checkins_id_seq from public, anon, authenticated;
grant usage on sequence public.workout_checkins_id_seq to authenticated;

create policy "Authenticated users can read own workout check-ins"
  on public.workout_checkins
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Authenticated users can insert own workout check-ins"
  on public.workout_checkins
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
