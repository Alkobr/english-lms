-- Foundation: extensions, shared enums, helper functions, staff, settings, audit log.

create extension if not exists btree_gist with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Shared enums (English internal values; translated only in the UI)
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('owner', 'admin', 'teacher');
create type public.app_locale as enum ('ar', 'en');
create type public.cefr_level as enum ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Staff profiles (one row per auth user allowed into the app)
-- Rows are created deliberately by an administrator, never by sign-up.
-- ---------------------------------------------------------------------------
create table public.staff_profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  full_name text not null check (length(trim(full_name)) > 0),
  role public.staff_role not null default 'teacher',
  locale public.app_locale not null default 'ar',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger staff_profiles_updated_at
before update on public.staff_profiles
for each row execute function public.set_updated_at();

-- True when the current request belongs to an active staff member.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles sp
    where sp.id = (select auth.uid())
      and sp.is_active
  );
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to authenticated;

-- ---------------------------------------------------------------------------
-- Application settings (single row)
-- ---------------------------------------------------------------------------
create table public.app_settings (
  id boolean primary key default true check (id),
  business_name text not null default 'English Teaching',
  time_zone text not null default 'Asia/Hebron',
  default_currency char(3) not null default 'ILS',
  default_session_minutes integer not null default 60 check (default_session_minutes between 15 and 480),
  session_generation_weeks integer not null default 8 check (session_generation_weeks between 1 and 26),
  overdue_grace_days integer not null default 0 check (overdue_grace_days between 0 and 60),
  updated_at timestamptz not null default now()
);

create trigger app_settings_updated_at
before update on public.app_settings
for each row execute function public.set_updated_at();

-- Business-local "today", used by derived statuses.
create or replace function public.business_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone coalesce(
    (select s.time_zone from public.app_settings s limit 1),
    'Asia/Hebron'
  ))::date;
$$;

-- ---------------------------------------------------------------------------
-- Audit log (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id uuid,
  action text not null check (action in ('insert', 'update', 'delete')),
  actor_id uuid,
  before jsonb,
  after jsonb,
  at timestamptz not null default now()
);

create index audit_logs_row_idx on public.audit_logs (table_name, row_id, at desc);
create index audit_logs_at_idx on public.audit_logs (at desc);

create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row_id uuid;
begin
  if tg_op = 'DELETE' then
    v_row_id := (to_jsonb(old) ->> 'id')::uuid;
  else
    v_row_id := (to_jsonb(new) ->> 'id')::uuid;
  end if;

  insert into public.audit_logs (table_name, row_id, action, actor_id, before, after)
  values (
    tg_table_name,
    v_row_id,
    lower(tg_op),
    (select auth.uid()),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.audit_row_change() from public;

-- Attach updated_at + audit triggers to a business table in one call.
create or replace function public.attach_standard_triggers(p_table regclass)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_name text := (select c.relname from pg_catalog.pg_class c where c.oid = p_table);
begin
  execute format(
    'create trigger %I before update on %s for each row execute function public.set_updated_at()',
    v_name || '_updated_at', p_table
  );
  execute format(
    'create trigger %I after insert or update or delete on %s for each row execute function public.audit_row_change()',
    v_name || '_audit', p_table
  );
end;
$$;

revoke all on function public.attach_standard_triggers(regclass) from public;
