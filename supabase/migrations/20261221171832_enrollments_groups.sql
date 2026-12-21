-- Enrollments, groups and group memberships.

create type public.delivery_type as enum ('individual', 'group');
create type public.enrollment_status as enum ('pending', 'active', 'paused', 'completed', 'withdrawn');
create type public.group_status as enum ('forming', 'active', 'closed');

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  category_id uuid not null references public.course_categories (id) on delete restrict,
  delivery_type public.delivery_type not null,
  learning_plan_id uuid references public.learning_plans (id) on delete restrict,
  enrolled_on date not null default current_date,
  starts_on date,
  ends_on date,
  status public.enrollment_status not null default 'pending',
  default_duration_minutes integer check (default_duration_minutes between 15 and 480),
  notes text,
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enrollments_dates check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create index enrollments_student_idx on public.enrollments (student_id);
create index enrollments_status_idx on public.enrollments (status) where archived_at is null;
create index enrollments_plan_idx on public.enrollments (learning_plan_id) where learning_plan_id is not null;
select public.attach_standard_triggers('public.enrollments');

-- The learning plan must belong to the same student.
create or replace function public.check_enrollment_plan_student()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.learning_plan_id is not null and not exists (
    select 1 from public.learning_plans lp
    where lp.id = new.learning_plan_id and lp.student_id = new.student_id
  ) then
    raise exception 'Learning plan % does not belong to student %', new.learning_plan_id, new.student_id
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger enrollments_plan_student
before insert or update of learning_plan_id, student_id on public.enrollments
for each row execute function public.check_enrollment_plan_student();

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (length(trim(code)) > 0),
  name text not null check (length(trim(name)) > 0),
  category_id uuid not null references public.course_categories (id) on delete restrict,
  cefr_level public.cefr_level,
  objectives text,
  status public.group_status not null default 'forming',
  created_on date not null default current_date,
  notes text,
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

select public.attach_standard_triggers('public.groups');

-- Membership links a group to a student's *enrollment*, with a period.
-- Leaving a group closes the period; history is never deleted.
create table public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete restrict,
  enrollment_id uuid not null references public.enrollments (id) on delete restrict,
  joined_on date not null default current_date,
  left_on date,
  leave_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint group_memberships_dates check (left_on is null or left_on >= joined_on),
  constraint group_memberships_no_overlap exclude using gist (
    enrollment_id with =,
    daterange(joined_on, left_on, '[]') with &&
  )
);

create index group_memberships_group_idx on public.group_memberships (group_id);
select public.attach_standard_triggers('public.group_memberships');

create or replace function public.check_group_membership_enrollment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.enrollments e
    where e.id = new.enrollment_id and e.delivery_type = 'group'
  ) then
    raise exception 'Only group enrollments can join a group' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger group_memberships_enrollment_type
before insert or update of enrollment_id on public.group_memberships
for each row execute function public.check_group_membership_enrollment();
