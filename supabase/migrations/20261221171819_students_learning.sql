-- Students, contacts, course categories, assessments, learning plans.

create type public.student_status as enum ('prospect', 'assessed', 'active', 'inactive', 'archived');
create type public.gender as enum ('male', 'female');
create type public.contact_relationship as enum ('father', 'mother', 'guardian', 'sibling', 'spouse', 'self', 'other');
create type public.assessment_kind as enum ('initial', 'follow_up');
create type public.learning_plan_status as enum ('draft', 'active', 'completed', 'superseded', 'cancelled');

-- ---------------------------------------------------------------------------
-- Students
-- ---------------------------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) > 0),
  phone text,
  email text,
  social_handle text,
  date_of_birth date,
  gender public.gender,
  address text,
  school_grade smallint check (school_grade between 1 and 12),
  registration_date date not null default current_date,
  status public.student_status not null default 'prospect',
  notes text,
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index students_name_trgm_idx on public.students using gin (full_name extensions.gin_trgm_ops);
create index students_phone_idx on public.students (phone) where phone is not null;
create index students_status_idx on public.students (status) where archived_at is null;
select public.attach_standard_triggers('public.students');

-- ---------------------------------------------------------------------------
-- Contacts (guardians and other contacts), shared between students
-- ---------------------------------------------------------------------------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) > 0),
  phone text,
  email text,
  social_handle text,
  notes text,
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contacts_has_channel check (num_nonnulls(phone, email, social_handle) > 0)
);

create index contacts_name_trgm_idx on public.contacts using gin (full_name extensions.gin_trgm_ops);
create index contacts_phone_idx on public.contacts (phone) where phone is not null;
select public.attach_standard_triggers('public.contacts');

create table public.student_contacts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete restrict,
  relationship public.contact_relationship not null default 'guardian',
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, contact_id)
);

create unique index student_contacts_one_primary_idx on public.student_contacts (student_id) where is_primary;
create index student_contacts_contact_idx on public.student_contacts (contact_id);
select public.attach_standard_triggers('public.student_contacts');

-- ---------------------------------------------------------------------------
-- Course categories (managed in the app)
-- ---------------------------------------------------------------------------
create table public.course_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]+$'),
  name_en text not null check (length(trim(name_en)) > 0),
  name_ar text not null check (length(trim(name_ar)) > 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

select public.attach_standard_triggers('public.course_categories');

-- ---------------------------------------------------------------------------
-- Assessments (free; never linked to billing)
-- ---------------------------------------------------------------------------
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  assessed_on date not null default current_date,
  kind public.assessment_kind not null default 'initial',
  cefr_level public.cefr_level not null,
  target_cefr_level public.cefr_level,
  strengths text,
  weaknesses text,
  improvement_areas text,
  goals text,
  recommendations text,
  notes text,
  session_id uuid, -- FK added with the sessions table
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index assessments_student_idx on public.assessments (student_id, assessed_on desc, created_at desc);
select public.attach_standard_triggers('public.assessments');

-- The current CEFR level is the level of the latest non-archived assessment.
-- It changes only when Mohammed records a new assessment.
create view public.student_current_levels
with (security_invoker = true) as
select distinct on (a.student_id)
  a.student_id,
  a.cefr_level,
  a.assessed_on,
  a.id as assessment_id
from public.assessments a
where a.archived_at is null
order by a.student_id, a.assessed_on desc, a.created_at desc;

-- ---------------------------------------------------------------------------
-- Learning plans (estimates only; never create subscriptions or sessions)
-- ---------------------------------------------------------------------------
create table public.learning_plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  assessment_id uuid references public.assessments (id) on delete restrict,
  current_cefr_level public.cefr_level,
  target_cefr_level public.cefr_level,
  objectives text,
  focus_skills text[] not null default '{}',
  weaknesses text,
  recommended_category_id uuid references public.course_categories (id) on delete restrict,
  estimated_weeks integer check (estimated_weeks >= 0),
  estimated_sessions integer check (estimated_sessions >= 0),
  sessions_per_week numeric(3, 1) check (sessions_per_week >= 0),
  status public.learning_plan_status not null default 'draft',
  notes text,
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index learning_plans_student_idx on public.learning_plans (student_id, created_at desc);
select public.attach_standard_triggers('public.learning_plans');
