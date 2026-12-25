-- Phase 4 (part B): Google Calendar sync plumbing.
-- The refresh token lives in Supabase Vault. Only the server (service role) can store or read it.
-- Every session change writes an outbox job in the same transaction (rule: changes survive outages).

-- ---------------------------------------------------------------------------
-- Vault helpers: service role only.
-- ---------------------------------------------------------------------------
create or replace function public.calendar_store_refresh_token(p_connection_id uuid, p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret uuid;
begin
  select refresh_token_secret_id into v_secret
  from public.google_calendar_connections where id = p_connection_id;
  if not found then
    raise exception 'Connection not found' using errcode = 'P0002';
  end if;
  if v_secret is null then
    v_secret := vault.create_secret(p_token, 'google_refresh_' || p_connection_id::text, 'Google Calendar refresh token');
    update public.google_calendar_connections set refresh_token_secret_id = v_secret where id = p_connection_id;
  else
    perform vault.update_secret(v_secret, p_token);
  end if;
end;
$$;

create or replace function public.calendar_read_refresh_token(p_connection_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select ds.decrypted_secret
  from public.google_calendar_connections c
  join vault.decrypted_secrets ds on ds.id = c.refresh_token_secret_id
  where c.id = p_connection_id;
$$;

-- Removes the stored token when Mohammed disconnects.
create or replace function public.calendar_forget_refresh_token(p_connection_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret uuid;
begin
  select refresh_token_secret_id into v_secret from public.google_calendar_connections where id = p_connection_id;
  update public.google_calendar_connections
  set refresh_token_secret_id = null, status = 'disconnected', sync_token = null,
      channel_id = null, channel_resource_id = null, channel_token_hash = null, channel_expires_at = null
  where id = p_connection_id;
  if v_secret is not null then
    delete from vault.secrets where id = v_secret;
  end if;
end;
$$;

revoke execute on function public.calendar_store_refresh_token(uuid, text) from public, anon, authenticated;
revoke execute on function public.calendar_read_refresh_token(uuid) from public, anon, authenticated;
revoke execute on function public.calendar_forget_refresh_token(uuid) from public, anon, authenticated;
grant execute on function public.calendar_store_refresh_token(uuid, text) to service_role;
grant execute on function public.calendar_read_refresh_token(uuid) to service_role;
grant execute on function public.calendar_forget_refresh_token(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Outbox: one queued job per session; new changes collapse into it.
-- ---------------------------------------------------------------------------
create or replace function public.calendar_enqueue(p_session_id uuid, p_operation public.calendar_job_operation)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_connection uuid;
begin
  select id into v_connection from public.google_calendar_connections where status = 'active' order by created_at limit 1;
  if v_connection is null then
    return;
  end if;
  -- A cancel only matters if Google already has the event.
  if p_operation = 'cancel' and not exists (
    select 1 from public.calendar_event_mappings m where m.session_id = p_session_id and m.sync_state <> 'unlinked'
  ) and not exists (
    select 1 from public.calendar_sync_jobs j where j.session_id = p_session_id and j.status in ('queued', 'running', 'failed')
  ) then
    return;
  end if;
  insert into public.calendar_sync_jobs (connection_id, session_id, operation)
  values (v_connection, p_session_id, p_operation)
  on conflict (session_id) where status = 'queued'
  do update set operation = excluded.operation, next_attempt_at = now(), attempts = 0, last_error = null;
  -- A failed job for the same session is replaced by the new one.
  update public.calendar_sync_jobs set status = 'done', last_error = 'superseded'
  where session_id = p_session_id and status = 'failed';
end;
$$;

revoke execute on function public.calendar_enqueue(uuid, public.calendar_job_operation) from public, anon, authenticated;

create or replace function public.sessions_calendar_outbox()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and new.starts_at is not distinct from old.starts_at
     and new.ends_at is not distinct from old.ends_at
     and new.status is not distinct from old.status
     and new.title is not distinct from old.title
     and new.location is not distinct from old.location
     and new.meeting_url is not distinct from old.meeting_url then
    return null;
  end if;
  perform public.calendar_enqueue(new.id, case when new.status = 'cancelled' then 'cancel' else 'upsert' end::public.calendar_job_operation);
  return null;
end;
$$;

create trigger sessions_calendar_outbox
after insert or update on public.sessions
for each row execute function public.sessions_calendar_outbox();

-- After connecting: queue the last week and everything ahead.
create or replace function public.calendar_enqueue_all()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
  r record;
begin
  for r in
    select s.id, s.status from public.sessions s
    where s.starts_at >= now() - interval '7 days'
  loop
    if r.status <> 'cancelled' then
      perform public.calendar_enqueue(r.id, 'upsert');
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;

revoke execute on function public.calendar_enqueue_all() from public, anon, authenticated;
grant execute on function public.calendar_enqueue_all() to service_role;

-- Jobs ready to send, claimed in one step so two workers never send the same job.
create or replace function public.calendar_claim_jobs(p_limit integer default 25)
returns setof public.calendar_sync_jobs
language sql
security definer
set search_path = ''
as $$
  update public.calendar_sync_jobs j
  set status = 'running', attempts = j.attempts + 1
  where j.id in (
    select id from public.calendar_sync_jobs
    where status in ('queued', 'failed') and next_attempt_at <= now()
    order by next_attempt_at
    limit p_limit
    for update skip locked
  )
  returning j.*;
$$;

revoke execute on function public.calendar_claim_jobs(integer) from public, anon, authenticated;
grant execute on function public.calendar_claim_jobs(integer) to service_role;

-- Jobs stuck in "running" (worker stopped mid-way) go back to the queue after 10 minutes.
create or replace function public.calendar_release_stuck_jobs()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.calendar_sync_jobs set status = 'failed', next_attempt_at = now()
  where status = 'running' and updated_at < now() - interval '10 minutes';
$$;

revoke execute on function public.calendar_release_stuck_jobs() from public, anon, authenticated;
grant execute on function public.calendar_release_stuck_jobs() to service_role;
