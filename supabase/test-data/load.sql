-- TEST DATA for trying sessions and Google Calendar sync. Clearly fake; never load it into a
-- database with real students. Run in the Supabase SQL editor. Remove it with cleanup.sql.
-- Every row is marked: student names start with "Test student", notes say TEST DATA,
-- the group code is TEST-G1.
do $$
declare
  v_conv uuid := (select id from public.course_categories where code = 'conversation');
  v_gram uuid := (select id from public.course_categories where code = 'grammar');
  v_today date := public.business_today();
  s1 uuid; s2 uuid; s3 uuid; s4 uuid;
  e1 uuid; e2 uuid; e3 uuid; e4 uuid;
  g uuid; past uuid;
begin
  if exists (select 1 from public.students where coalesce(notes, '') <> 'TEST DATA') then
    raise exception 'This database has real students. Test data is not loaded.';
  end if;
  if exists (select 1 from public.students where notes = 'TEST DATA') then
    raise exception 'Test data is already loaded.';
  end if;

  insert into public.students (full_name, phone, status, notes) values ('Test student 1', '+970 599 000 001', 'active', 'TEST DATA') returning id into s1;
  insert into public.students (full_name, phone, status, notes) values ('Test student 2', '+970 599 000 002', 'active', 'TEST DATA') returning id into s2;
  insert into public.students (full_name, phone, status, notes) values ('Test student 3', '+970 599 000 003', 'active', 'TEST DATA') returning id into s3;
  insert into public.students (full_name, phone, status, notes) values ('Test student 4', '+970 599 000 004', 'assessed', 'TEST DATA') returning id into s4;

  insert into public.enrollments (student_id, category_id, delivery_type, enrolled_on, starts_on, status, default_duration_minutes, notes)
  values (s1, v_conv, 'individual', v_today, v_today, 'active', 60, 'TEST DATA') returning id into e1;
  insert into public.enrollments (student_id, category_id, delivery_type, enrolled_on, starts_on, status, default_duration_minutes, notes)
  values (s2, v_gram, 'individual', v_today, v_today, 'active', 45, 'TEST DATA') returning id into e2;
  insert into public.enrollments (student_id, category_id, delivery_type, enrolled_on, starts_on, status, notes)
  values (s3, v_conv, 'group', v_today, v_today, 'active', 'TEST DATA') returning id into e3;
  insert into public.enrollments (student_id, category_id, delivery_type, enrolled_on, starts_on, status, notes)
  values (s4, v_conv, 'group', v_today, v_today, 'active', 'TEST DATA') returning id into e4;

  insert into public.groups (code, name, category_id, cefr_level, status, created_on, notes)
  values ('TEST-G1', 'Test group', v_conv, 'A2', 'active', v_today, 'TEST DATA') returning id into g;
  insert into public.group_memberships (group_id, enrollment_id, joined_on) values (g, e3, v_today), (g, e4, v_today);

  -- Weekly times (0 = Sunday … 6 = Saturday), Palestine time.
  insert into public.recurring_schedules (enrollment_id, weekday, start_time, duration_minutes, effective_from, location)
  values (e1, 0, '16:00', 60, v_today, 'Test room'), (e1, 2, '16:00', 60, v_today, 'Test room'),
         (e2, 1, '17:30', 45, v_today, null);
  insert into public.recurring_schedules (group_id, weekday, start_time, duration_minutes, effective_from, location)
  values (g, 3, '18:00', 90, v_today, 'Test room'), (g, 6, '11:00', 90, v_today, 'Test room');

  perform public.generate_sessions();

  -- One assessment booking next week, and one finished lesson yesterday with attendance.
  perform public.create_session('assessment', null, null, s4, v_today + 7, '12:00', 30, null, null, 'TEST assessment', 'TEST DATA');
  past := public.create_session('lesson', e1, null, null, v_today - 1, '16:00', 60, 'Test room', null, null, 'TEST DATA');
  update public.sessions set status = 'completed' where id = past;
  update public.session_participants set attendance = 'present' where session_id = past;
end $$;
