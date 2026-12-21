-- Row Level Security. Only active staff can access business data.
-- Anonymous visitors get nothing. Calendar tables are server-only.

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;

-- Enable RLS everywhere.
do $$
declare
  t text;
begin
  foreach t in array array[
    'staff_profiles', 'app_settings', 'audit_logs',
    'students', 'contacts', 'student_contacts', 'course_categories',
    'assessments', 'learning_plans', 'enrollments', 'groups', 'group_memberships',
    'subscriptions', 'billing_periods', 'billing_adjustments', 'payment_methods', 'payments',
    'recurring_schedules', 'sessions', 'session_participants', 'session_progress', 'homework',
    'google_calendar_connections', 'calendar_event_mappings', 'calendar_sync_jobs',
    'calendar_sync_log', 'calendar_conflicts'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end;
$$;

-- Full read/write for staff on ordinary business tables (no hard deletes of history:
-- soft deletion uses archived_at; tables below without a delete policy cannot be deleted).
do $$
declare
  t text;
begin
  foreach t in array array[
    'students', 'contacts', 'course_categories', 'assessments', 'learning_plans',
    'enrollments', 'groups', 'group_memberships', 'subscriptions', 'payment_methods',
    'recurring_schedules', 'session_participants', 'session_progress', 'homework'
  ] loop
    execute format($f$create policy staff_select on public.%I for select to authenticated using ((select public.is_staff()))$f$, t);
    execute format($f$create policy staff_insert on public.%I for insert to authenticated with check ((select public.is_staff()))$f$, t);
    execute format($f$create policy staff_update on public.%I for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))$f$, t);
  end loop;
end;
$$;

-- Hard delete allowed only where rows are pure links or unused reference data.
-- Foreign keys (ON DELETE RESTRICT) still block deleting anything that history uses.
create policy staff_delete on public.student_contacts for delete to authenticated using ((select public.is_staff()));
create policy staff_delete on public.course_categories for delete to authenticated using ((select public.is_staff()));
create policy staff_delete on public.payment_methods for delete to authenticated using ((select public.is_staff()));
create policy staff_delete on public.students for delete to authenticated using ((select public.is_staff()));
create policy staff_delete on public.contacts for delete to authenticated using ((select public.is_staff()));

-- Financial and session history: select, insert, update (void) only. Never delete.
do $$
declare
  t text;
begin
  foreach t in array array['billing_periods', 'billing_adjustments', 'payments', 'sessions'] loop
    execute format($f$create policy staff_select on public.%I for select to authenticated using ((select public.is_staff()))$f$, t);
    execute format($f$create policy staff_insert on public.%I for insert to authenticated with check ((select public.is_staff()))$f$, t);
    execute format($f$create policy staff_update on public.%I for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))$f$, t);
  end loop;
end;
$$;

-- Staff profiles: staff can read; each person can change only their own name and language.
create policy staff_select on public.staff_profiles for select to authenticated using ((select public.is_staff()));
create policy self_update on public.staff_profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.is_staff()))
  with check (id = (select auth.uid()));
revoke insert, update, delete on public.staff_profiles from authenticated;
grant update (full_name, locale) on public.staff_profiles to authenticated;

-- Settings: read and update by staff.
create policy staff_select on public.app_settings for select to authenticated using ((select public.is_staff()));
create policy staff_update on public.app_settings for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
revoke insert, delete on public.app_settings from authenticated;

-- Audit log: read-only for staff; rows are written by triggers only.
create policy staff_select on public.audit_logs for select to authenticated using ((select public.is_staff()));
revoke insert, update, delete on public.audit_logs from authenticated;

-- Calendar tables: no policies, and no grants for client roles. Only the server's
-- service role (used by sync jobs) can touch them.
revoke all on public.google_calendar_connections, public.calendar_event_mappings,
  public.calendar_sync_jobs, public.calendar_sync_log, public.calendar_conflicts
  from authenticated;

-- Internal helpers are not callable by clients.
revoke execute on function public.attach_standard_triggers(regclass) from authenticated;
revoke execute on function public.audit_row_change() from authenticated;
