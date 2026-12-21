-- Recurring schedules, sessions, participants (attendance), progress, homework.

create type public.session_type as enum ('lesson', 'assessment', 'makeup');
create type public.session_status as enum ('scheduled', 'completed', 'cancelled', 'rescheduled', 'no_show');
create type public.attendance_status as enum ('pending', 'present', 'late', 'absent', 'excused');
create type public.homework_status as enum ('assigned', 'submitted', 'reviewed', 'skipped');

-- ---------------------------------------------------------------------------
-- Weekly rules. One row per weekday slot ("Sun and Wed 5 PM" = two rows).
-- Times are local wall-clock times in time_zone, so DST never shifts lessons.
-- ---------------------------------------------------------------------------
create table public.recurring_schedules (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid references public.enrollments (id) on delete restrict,
  group_id uuid references public.groups (id) on delete restrict,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  duration_minutes integer not null check (duration_minutes between 15 and 480),
  time_zone text not null default 'Asia/Hebron',
  effective_from date not null,
  effective_until date,
  location text,
  meeting_url text,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recurring_schedules_owner check (num_nonnulls(enrollment_id, group_id) = 1),
  constraint recurring_schedules_dates check (effective_until is null or effective_until >= effective_from)
);

create index recurring_schedules_enrollment_idx on public.recurring_schedules (enrollment_id) where enrollment_id is not null;
create index recurring_schedules_group_idx on public.recurring_schedules (group_id) where group_id is not null;
select public.attach_standard_triggers('public.recurring_schedules');

-- ---------------------------------------------------------------------------
-- Sessions: one row per occurrence. Never deleted; cancelled instead.
-- Owner is exactly one of: enrollment (individual), group, student (assessment).
-- ---------------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid references public.enrollments (id) on delete restrict,
  group_id uuid references public.groups (id) on delete restrict,
  student_id uuid references public.students (id) on delete restrict,
  recurring_schedule_id uuid references public.recurring_schedules (id) on delete restrict,
  occurrence_date date,
  session_type public.session_type not null default 'lesson',
  title text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  time_zone text not null default 'Asia/Hebron',
  location text,
  meeting_url text,
  status public.session_status not null default 'scheduled',
  status_reason text,
  is_exception boolean not null default false,
  previous_starts_at timestamptz,
  teacher_id uuid references public.staff_profiles (id) on delete set null,
  notes text,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sessions_owner check (num_nonnulls(enrollment_id, group_id, student_id) = 1),
  constraint sessions_assessment_owner check ((session_type = 'assessment') = (student_id is not null)),
  constraint sessions_times check (ends_at > starts_at),
  constraint sessions_occurrence check ((recurring_schedule_id is null) = (occurrence_date is null)),
  -- Regenerating a schedule can never create a duplicate occurrence.
  unique (recurring_schedule_id, occurrence_date)
);

create index sessions_starts_idx on public.sessions (starts_at);
create index sessions_status_starts_idx on public.sessions (status, starts_at);
create index sessions_enrollment_idx on public.sessions (enrollment_id) where enrollment_id is not null;
create index sessions_group_idx on public.sessions (group_id) where group_id is not null;
create index sessions_student_idx on public.sessions (student_id) where student_id is not null;
select public.attach_standard_triggers('public.sessions');

alter table public.assessments
  add constraint assessments_session_fk foreign key (session_id) references public.sessions (id) on delete set null;

-- Sessions are never hard-deleted.
create or replace function public.prevent_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% rows cannot be deleted', tg_table_name using errcode = '23514';
end;
$$;

create trigger sessions_no_delete
before delete on public.sessions
for each row execute function public.prevent_delete();

-- ---------------------------------------------------------------------------
-- Participants: one row per enrollment per session (attendance lives here).
-- This is how a single group session belongs to every member's enrollment.
-- ---------------------------------------------------------------------------
create table public.session_participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete restrict,
  enrollment_id uuid references public.enrollments (id) on delete restrict,
  attendance public.attendance_status not null default 'pending',
  attendance_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, enrollment_id)
);

-- Assessment sessions have exactly one participant without an enrollment.
create unique index session_participants_assessment_idx
  on public.session_participants (session_id) where enrollment_id is null;
create index session_participants_enrollment_idx on public.session_participants (enrollment_id);
select public.attach_standard_triggers('public.session_participants');

-- ---------------------------------------------------------------------------
-- Progress: per student per session (group members get individual feedback)
-- ---------------------------------------------------------------------------
create table public.session_progress (
  id uuid primary key default gen_random_uuid(),
  session_participant_id uuid not null unique references public.session_participants (id) on delete restrict,
  topics_covered text,
  skills_practiced text[] not null default '{}',
  performance text,
  improvements text,
  difficulties text,
  next_objectives text,
  teacher_notes text,
  rating smallint check (rating between 1 and 5),
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

select public.attach_standard_triggers('public.session_progress');

create table public.homework (
  id uuid primary key default gen_random_uuid(),
  session_participant_id uuid not null references public.session_participants (id) on delete restrict,
  enrollment_id uuid references public.enrollments (id) on delete restrict,
  description text not null check (length(trim(description)) > 0),
  due_on date,
  status public.homework_status not null default 'assigned',
  feedback text,
  reviewed_in_session_id uuid references public.sessions (id) on delete set null,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index homework_enrollment_idx on public.homework (enrollment_id, status);
create index homework_participant_idx on public.homework (session_participant_id);
select public.attach_standard_triggers('public.homework');
