-- Removes the TEST DATA rows loaded by load.sql. Run only when Osama asks, in the Supabase SQL
-- editor (it needs the table owner, because sessions are normally never deleted).
-- If Google Calendar is connected, cancel the test sessions in the app first and wait for the
-- sync, so their Google events are removed too.
do $$
declare
  v_students uuid[] := array(select id from public.students where notes = 'TEST DATA' and full_name like 'Test student %');
  v_enrollments uuid[] := array(select id from public.enrollments where student_id = any (v_students));
  v_groups uuid[] := array(select id from public.groups where code = 'TEST-G1' and notes = 'TEST DATA');
  v_sessions uuid[] := array(
    select id from public.sessions
    where enrollment_id = any (v_enrollments) or group_id = any (v_groups) or student_id = any (v_students)
  );
begin
  if exists (
    select 1 from public.group_memberships
    where group_id = any (v_groups) and not (enrollment_id = any (v_enrollments))
  ) then
    raise exception 'The test group has real members. Nothing was removed.';
  end if;

  alter table public.sessions disable trigger sessions_no_delete;
  delete from public.calendar_sync_jobs where session_id = any (v_sessions);
  delete from public.calendar_event_mappings where session_id = any (v_sessions);
  delete from public.session_participants where session_id = any (v_sessions);
  delete from public.sessions where id = any (v_sessions);
  alter table public.sessions enable trigger sessions_no_delete;

  delete from public.recurring_schedules where enrollment_id = any (v_enrollments) or group_id = any (v_groups);
  delete from public.group_memberships where group_id = any (v_groups);
  delete from public.groups where id = any (v_groups);
  delete from public.enrollments where id = any (v_enrollments);
  delete from public.students where id = any (v_students);
end $$;
