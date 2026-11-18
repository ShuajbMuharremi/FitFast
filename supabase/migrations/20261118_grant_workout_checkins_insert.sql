-- Re-apply the phone insert grant. A live insert was returning
-- "permission denied for table workout_checkins" (SQLSTATE 42501),
-- which means the table exists but anon/authenticated cannot insert.
grant insert on table public.workout_checkins to anon, authenticated;
grant usage, select on sequence public.workout_checkins_id_seq to anon, authenticated;

drop policy if exists "Mobile can create workout check-ins" on public.workout_checkins;
create policy "Mobile can create workout check-ins"
  on public.workout_checkins
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(activity_name)) between 2 and 80
    and char_length(btrim(focus)) between 2 and 50
    and minutes between 1 and 240
  );
