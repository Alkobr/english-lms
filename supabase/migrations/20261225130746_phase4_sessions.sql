-- Phase 4 (part A): session generation from weekly schedules, one-off sessions,
-- rescheduling, status changes, conflict checks and attendance helpers.
-- All functions are SECURITY INVOKER: row level security applies exactly as for
-- direct table access, so only staff can use them.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Wall-clock date + time in an IANA zone -> instant. DST-safe.
create or replace function public.local_to_instant(p_date date, p_time time, p_tz text)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select (p_date + p_time) at time zone p_tz;
$$;

-- Today in the business time zone.
create or replace function public.business_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone coalesce((select s.time_zone from public.app_settings s limit 1), 'Asia/Hebron'))::date;
$$;

-- Future group sessions follow membership: pending attendance rows of people who left
-- are removed; current members get a row. Recorded attendance is never touched.
create policy staff_delete_pending on public.session_participants
for delete to authenticated
using (
  (select private.is_staff())
  and attendance = 'pending'
  and exists (
    select 1 from public.sessions s
    where s.id = session_id and s.starts_at > now() and s.status = 'scheduled'
  )
);

create or replace function public.sync_session_participants(p_session_ids uuid[] default null)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Individual lessons: the enrollment itself.
  insert into public.session_participants (session_id, enrollment_id)
  select s.id, s.enrollment_id
  from public.sessions s
  where s.enrollment_id is not null
    and (p_session_ids is null or s.id = any (p_session_ids))
  on conflict do nothing;

  -- Assessment bookings: one row without an enrollment.
  insert into public.session_participants (session_id, enrollment_id)
  select s.id, null
  from public.sessions s
  where s.student_id is not null
    and (p_session_ids is null or s.id = any (p_session_ids))
    and not exists (select 1 from public.session_participants sp where sp.session_id = s.id)
  on conflict do nothing;

  -- Group sessions in the future: every member whose membership covers the session date.
  insert into public.session_participants (session_id, enrollment_id)
  select s.id, gm.enrollment_id
  from public.sessions s
  join public.group_memberships gm on gm.group_id = s.group_id
  join public.enrollments e on e.id = gm.enrollment_id
  where s.group_id is not null
    and s.status = 'scheduled'
    and s.starts_at > now()
    and (p_session_ids is null or s.id = any (p_session_ids))
    and e.archived_at is null
    and gm.joined_on <= (s.starts_at at time zone s.time_zone)::date
    and (gm.left_on is null or gm.left_on >= (s.starts_at at time zone s.time_zone)::date)
  on conflict do nothing;

  delete from public.session_participants sp
  using public.sessions s
  where sp.session_id = s.id
    and s.group_id is not null
    and s.status = 'scheduled'
    and s.starts_at > now()
    and sp.attendance = 'pending'
    and (p_session_ids is null or s.id = any (p_session_ids))
    and not exists (
      select 1 from public.group_memberships gm
      where gm.group_id = s.group_id
        and gm.enrollment_id = sp.enrollment_id
        and gm.joined_on <= (s.starts_at at time zone s.time_zone)::date
        and (gm.left_on is null or gm.left_on >= (s.starts_at at time zone s.time_zone)::date)
    );
end;
$$;

-- ---------------------------------------------------------------------------
-- Generation: weekly slots -> real session rows for the rolling window.
-- Only active enrollments and active groups get sessions. Running it again
-- creates nothing new (unique schedule + occurrence date). Never creates
-- sessions in the past.
-- ---------------------------------------------------------------------------
create or replace function public.generate_sessions(p_schedule_id uuid default null)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_today date := public.business_today();
  v_until date := v_today + 7 * coalesce((select s.session_generation_weeks from public.app_settings s limit 1), 8);
  v_ids uuid[];
begin
  with created as (
    insert into public.sessions (
      enrollment_id, group_id, recurring_schedule_id, occurrence_date, session_type,
      starts_at, ends_at, time_zone, location, meeting_url
    )
    select
      rs.enrollment_id, rs.group_id, rs.id, d.day, 'lesson',
      public.local_to_instant(d.day, rs.start_time, rs.time_zone),
      public.local_to_instant(d.day, rs.start_time, rs.time_zone) + make_interval(mins => rs.duration_minutes),
      rs.time_zone, rs.location, rs.meeting_url
    from public.recurring_schedules rs
    cross join lateral (
      select g::date as day
      from generate_series(
        greatest(v_today, rs.effective_from),
        least(v_until, coalesce(rs.effective_until, v_until)),
        interval '1 day'
      ) g
    ) d
    left join public.enrollments e on e.id = rs.enrollment_id
    left join public.groups gr on gr.id = rs.group_id
    where (p_schedule_id is null or rs.id = p_schedule_id)
      and extract(dow from d.day) = rs.weekday
      and public.local_to_instant(d.day, rs.start_time, rs.time_zone) > now()
      and (
        rs.enrollment_id is null
        or (e.status = 'active' and e.archived_at is null
            and (e.starts_on is null or d.day >= e.starts_on)
            and (e.ends_on is null or d.day <= e.ends_on))
      )
      and (rs.group_id is null or (gr.status = 'active' and gr.archived_at is null))
    on conflict (recurring_schedule_id, occurrence_date) do nothing
    returning id
  )
  select coalesce(array_agg(id), '{}') into v_ids from created;

  perform public.sync_session_participants(v_ids);
  return coalesce(array_length(v_ids, 1), 0);
end;
$$;

-- Cancel future, untouched sessions of a slot from a date on (schedule changed).
-- Sessions edited one by one (is_exception) stay as they are, as rule R10 says.
create or replace function public.cancel_schedule_sessions_from(p_schedule_id uuid, p_from date)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.sessions
  set status = 'cancelled', status_reason = 'schedule_changed'
  where recurring_schedule_id = p_schedule_id
    and occurrence_date >= p_from
    and status = 'scheduled'
    and not is_exception
    and starts_at > now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- End a weekly slot after a date. Future sessions after it are cancelled.
create or replace function public.end_schedule(p_schedule_id uuid, p_last_date date)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_from date;
begin
  select effective_from into v_from from public.recurring_schedules where id = p_schedule_id;
  if v_from is null then
    raise exception 'Schedule not found' using errcode = 'P0002';
  end if;
  update public.recurring_schedules
  set effective_until = greatest(p_last_date, v_from)
  where id = p_schedule_id;
  perform public.cancel_schedule_sessions_from(p_schedule_id, p_last_date + 1);
end;
$$;

-- "This and following": the old slot ends the day before p_from, a new slot starts on p_from.
-- If the old slot has not started yet, it is changed in place instead.
create or replace function public.change_schedule_from(
  p_schedule_id uuid,
  p_from date,
  p_weekday smallint,
  p_start_time time,
  p_duration_minutes integer,
  p_location text,
  p_meeting_url text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.recurring_schedules;
  v_new uuid;
begin
  select * into v_old from public.recurring_schedules where id = p_schedule_id for update;
  if v_old.id is null then
    raise exception 'Schedule not found' using errcode = 'P0002';
  end if;
  if v_old.effective_until is not null and p_from > v_old.effective_until then
    raise exception 'This weekly time has already ended' using errcode = '23514';
  end if;

  perform public.cancel_schedule_sessions_from(p_schedule_id, p_from);

  if p_from <= v_old.effective_from then
    update public.recurring_schedules
    set weekday = p_weekday, start_time = p_start_time, duration_minutes = p_duration_minutes,
        location = p_location, meeting_url = p_meeting_url, effective_from = p_from
    where id = p_schedule_id;
    v_new := p_schedule_id;
    -- Cancelled rows of this slot keep their (schedule, date) keys, so a date that
    -- stays on the same weekday would not be recreated. Free those keys first.
    update public.sessions
    set recurring_schedule_id = null, occurrence_date = null
    where recurring_schedule_id = p_schedule_id and status = 'cancelled' and status_reason = 'schedule_changed'
      and occurrence_date >= p_from;
  else
    update public.recurring_schedules set effective_until = p_from - 1 where id = p_schedule_id;
    insert into public.recurring_schedules (
      enrollment_id, group_id, weekday, start_time, duration_minutes, time_zone,
      effective_from, effective_until, location, meeting_url
    ) values (
      v_old.enrollment_id, v_old.group_id, p_weekday, p_start_time, p_duration_minutes, v_old.time_zone,
      p_from, v_old.effective_until, p_location, p_meeting_url
    )
    returning id into v_new;
  end if;

  perform public.generate_sessions(v_new);
  return v_new;
end;
$$;

-- ---------------------------------------------------------------------------
-- One-off sessions (lesson or make-up for an enrollment or group; assessment for a student)
-- ---------------------------------------------------------------------------
create or replace function public.create_session(
  p_session_type public.session_type,
  p_enrollment_id uuid,
  p_group_id uuid,
  p_student_id uuid,
  p_date date,
  p_start_time time,
  p_duration_minutes integer,
  p_location text,
  p_meeting_url text,
  p_title text,
  p_notes text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tz text := coalesce((select s.time_zone from public.app_settings s limit 1), 'Asia/Hebron');
  v_start timestamptz := public.local_to_instant(p_date, p_start_time, v_tz);
  v_id uuid;
begin
  if p_duration_minutes is null or p_duration_minutes not between 15 and 480 then
    raise exception 'Invalid duration' using errcode = '23514';
  end if;

  insert into public.sessions (
    enrollment_id, group_id, student_id, session_type, title, starts_at, ends_at,
    time_zone, location, meeting_url, notes, teacher_id
  ) values (
    p_enrollment_id, p_group_id, p_student_id, p_session_type, p_title, v_start,
    v_start + make_interval(mins => p_duration_minutes),
    v_tz, p_location, p_meeting_url, p_notes, (select auth.uid())
  )
  returning id into v_id;

  -- Group members are attached even when the session is in the past (recording a lesson after the fact).
  if p_group_id is not null then
    insert into public.session_participants (session_id, enrollment_id)
    select v_id, gm.enrollment_id
    from public.group_memberships gm
    join public.enrollments e on e.id = gm.enrollment_id and e.archived_at is null
    where gm.group_id = p_group_id
      and gm.joined_on <= p_date
      and (gm.left_on is null or gm.left_on >= p_date)
    on conflict do nothing;
  end if;
  perform public.sync_session_participants(array[v_id]);
  return v_id;
end;
$$;

-- Move a session to a new date and time. Keeps the previous start for history; a
-- session from a weekly slot becomes an exception so slot changes leave it alone.
create or replace function public.reschedule_session(
  p_session_id uuid,
  p_date date,
  p_start_time time,
  p_duration_minutes integer
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_s public.sessions;
  v_start timestamptz;
begin
  select * into v_s from public.sessions where id = p_session_id for update;
  if v_s.id is null then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;
  if v_s.status <> 'scheduled' then
    raise exception 'Only scheduled sessions can be moved' using errcode = '23514';
  end if;
  if p_duration_minutes is null or p_duration_minutes not between 15 and 480 then
    raise exception 'Invalid duration' using errcode = '23514';
  end if;
  v_start := public.local_to_instant(p_date, p_start_time, v_s.time_zone);
  if v_start = v_s.starts_at and v_start + make_interval(mins => p_duration_minutes) = v_s.ends_at then
    return;
  end if;

  update public.sessions
  set previous_starts_at = v_s.starts_at,
      starts_at = v_start,
      ends_at = v_start + make_interval(mins => p_duration_minutes),
      is_exception = (recurring_schedule_id is not null)
  where id = p_session_id;

  perform public.sync_session_participants(array[p_session_id]);
end;
$$;

-- Status changes. Cancelled sessions never become completed by themselves; a cancelled
-- session can be restored to scheduled only while it is in the future.
create or replace function public.set_session_status(
  p_session_id uuid,
  p_status public.session_status,
  p_reason text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_s public.sessions;
begin
  select * into v_s from public.sessions where id = p_session_id for update;
  if v_s.id is null then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;
  if p_status = 'rescheduled' then
    raise exception 'Use reschedule_session to move a session' using errcode = '23514';
  end if;
  if p_status = 'scheduled' and v_s.status = 'cancelled' and v_s.starts_at <= now() then
    raise exception 'A past cancelled session cannot be restored' using errcode = '23514';
  end if;
  if p_status = 'cancelled' and exists (
    select 1 from public.session_participants sp where sp.session_id = p_session_id and sp.attendance <> 'pending'
  ) then
    raise exception 'A session with recorded attendance cannot be cancelled' using errcode = '23514';
  end if;

  update public.sessions
  set status = p_status,
      status_reason = case when p_status in ('cancelled', 'no_show') then nullif(trim(p_reason), '') else null end
  where id = p_session_id;
end;
$$;

-- Scheduled sessions that overlap a time range (for the warning before saving).
create or replace function public.session_conflicts(
  p_starts timestamptz,
  p_ends timestamptz,
  p_exclude_id uuid default null
)
returns setof uuid
language sql
stable
security invoker
set search_path = ''
as $$
  select s.id
  from public.sessions s
  where s.status = 'scheduled'
    and s.starts_at < p_ends
    and s.ends_at > p_starts
    and (p_exclude_id is null or s.id <> p_exclude_id)
  order by s.starts_at
  limit 10;
$$;

-- ---------------------------------------------------------------------------
-- List view for calendars and lists: who, what, where, attendance counts.
-- ---------------------------------------------------------------------------
create or replace view public.session_list
with (security_invoker = true) as
select
  s.id,
  s.starts_at,
  s.ends_at,
  s.time_zone,
  s.status,
  s.status_reason,
  s.session_type,
  s.title,
  s.location,
  s.meeting_url,
  s.notes,
  s.is_exception,
  s.previous_starts_at,
  s.recurring_schedule_id,
  s.occurrence_date,
  s.enrollment_id,
  s.group_id,
  coalesce(s.student_id, e.student_id) as student_id,
  coalesce(st.full_name, est.full_name) as student_name,
  g.code as group_code,
  g.name as group_name,
  g.cefr_level as group_level,
  coalesce(c.name_en, gc.name_en) as category_name_en,
  coalesce(c.name_ar, gc.name_ar) as category_name_ar,
  (select count(*) from public.session_participants sp where sp.session_id = s.id)::int as participant_count,
  (select count(*) from public.session_participants sp where sp.session_id = s.id and sp.attendance in ('present', 'late'))::int as attended_count,
  (select count(*) from public.session_participants sp where sp.session_id = s.id and sp.attendance = 'pending')::int as pending_count,
  array(
    select distinct coalesce(pe.student_id, s.student_id)
    from public.session_participants sp
    left join public.enrollments pe on pe.id = sp.enrollment_id
    where sp.session_id = s.id
  ) as participant_student_ids
from public.sessions s
left join public.enrollments e on e.id = s.enrollment_id
left join public.students est on est.id = e.student_id
left join public.students st on st.id = s.student_id
left join public.course_categories c on c.id = e.category_id
left join public.groups g on g.id = s.group_id
left join public.course_categories gc on gc.id = g.category_id;

-- Helper functions are not part of the client API.
revoke execute on function public.sync_session_participants(uuid[]) from public, anon;
revoke execute on function public.cancel_schedule_sessions_from(uuid, date) from public, anon;
grant execute on function public.sync_session_participants(uuid[]) to authenticated;
revoke execute on function public.generate_sessions(uuid) from anon;
revoke execute on function public.end_schedule(uuid, date) from anon;
revoke execute on function public.change_schedule_from(uuid, date, smallint, time, integer, text, text) from anon;
revoke execute on function public.create_session(public.session_type, uuid, uuid, uuid, date, time, integer, text, text, text, text) from anon;
revoke execute on function public.reschedule_session(uuid, date, time, integer) from anon;
revoke execute on function public.set_session_status(uuid, public.session_status, text) from anon;
revoke execute on function public.session_conflicts(timestamptz, timestamptz, uuid) from anon;

-- ---------------------------------------------------------------------------
-- Daily top-up of the rolling window (00:15 UTC). pg_cron runs as the database
-- owner, so row level security does not stop it.
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron;
select cron.schedule('generate-sessions-daily', '15 0 * * *', $$select public.generate_sessions()$$);
