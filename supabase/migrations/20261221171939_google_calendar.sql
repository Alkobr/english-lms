-- Google Calendar sync tables. Server-only: no client role can read or write them.
-- Sync logic is implemented in Phase 4; these tables only reserve the structure.

create type public.calendar_connection_status as enum ('active', 'needs_reauth', 'disconnected');
create type public.calendar_sync_state as enum ('pending', 'synced', 'error', 'conflict', 'unlinked');
create type public.calendar_job_operation as enum ('upsert', 'cancel');
create type public.calendar_job_status as enum ('queued', 'running', 'done', 'failed', 'dead');
create type public.calendar_conflict_kind as enum (
  'both_changed', 'deleted_completed_session', 'unlinked_event', 'locked_session_changed'
);

create table public.google_calendar_connections (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_profiles (id) on delete restrict,
  google_account_email text not null,
  calendar_id text,
  busy_calendar_ids text[] not null default '{}',
  refresh_token_secret_id uuid, -- reference to an encrypted secret in Supabase Vault
  scopes text[] not null default '{}',
  sync_token text,
  channel_id text,
  channel_resource_id text,
  channel_token_hash text,
  channel_expires_at timestamptz,
  last_full_sync_at timestamptz,
  last_incremental_sync_at timestamptz,
  status public.calendar_connection_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index google_calendar_connections_active_idx
  on public.google_calendar_connections (staff_id) where status <> 'disconnected';
create trigger google_calendar_connections_updated_at
before update on public.google_calendar_connections
for each row execute function public.set_updated_at();

create table public.calendar_event_mappings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.sessions (id) on delete restrict,
  connection_id uuid not null references public.google_calendar_connections (id) on delete restrict,
  google_event_id text not null,
  google_etag text,
  last_pushed_hash text,
  last_pushed_at timestamptz,
  last_pulled_updated_at timestamptz,
  sync_state public.calendar_sync_state not null default 'pending',
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (connection_id, google_event_id)
);

create trigger calendar_event_mappings_updated_at
before update on public.calendar_event_mappings
for each row execute function public.set_updated_at();

create table public.calendar_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.google_calendar_connections (id) on delete restrict,
  session_id uuid not null references public.sessions (id) on delete restrict,
  operation public.calendar_job_operation not null,
  payload_hash text,
  status public.calendar_job_status not null default 'queued',
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- At most one queued job per session: new changes collapse into it.
create unique index calendar_sync_jobs_one_queued_idx
  on public.calendar_sync_jobs (session_id) where status = 'queued';
create index calendar_sync_jobs_due_idx on public.calendar_sync_jobs (next_attempt_at) where status in ('queued', 'failed');
create trigger calendar_sync_jobs_updated_at
before update on public.calendar_sync_jobs
for each row execute function public.set_updated_at();

create table public.calendar_sync_log (
  id bigint generated always as identity primary key,
  connection_id uuid references public.google_calendar_connections (id) on delete set null,
  direction text not null check (direction in ('push', 'pull', 'reconcile')),
  google_event_id text,
  session_id uuid references public.sessions (id) on delete set null,
  outcome text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index calendar_sync_log_created_idx on public.calendar_sync_log (created_at desc);

create table public.calendar_conflicts (
  id uuid primary key default gen_random_uuid(),
  mapping_id uuid references public.calendar_event_mappings (id) on delete set null,
  google_event_id text,
  kind public.calendar_conflict_kind not null,
  app_snapshot jsonb,
  google_snapshot jsonb,
  resolution text,
  resolved_at timestamptz,
  resolved_by uuid references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index calendar_conflicts_open_idx on public.calendar_conflicts (created_at desc) where resolved_at is null;
create trigger calendar_conflicts_updated_at
before update on public.calendar_conflicts
for each row execute function public.set_updated_at();
