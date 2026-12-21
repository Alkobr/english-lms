-- Indexes for foreign keys used in joins and lookups.
-- created_by / voided_by audit columns are intentionally left unindexed (never queried by).
create index enrollments_category_idx on public.enrollments (category_id);
create index groups_category_idx on public.groups (category_id);
create index learning_plans_assessment_idx on public.learning_plans (assessment_id) where assessment_id is not null;
create index learning_plans_category_idx on public.learning_plans (recommended_category_id) where recommended_category_id is not null;
create index assessments_session_idx on public.assessments (session_id) where session_id is not null;
create index payments_enrollment_idx on public.payments (enrollment_id);
create index payments_method_idx on public.payments (payment_method_id);
create index sessions_teacher_idx on public.sessions (teacher_id) where teacher_id is not null;
create index homework_reviewed_session_idx on public.homework (reviewed_in_session_id) where reviewed_in_session_id is not null;
create index calendar_sync_jobs_connection_idx on public.calendar_sync_jobs (connection_id);
create index calendar_sync_log_connection_idx on public.calendar_sync_log (connection_id);
create index calendar_sync_log_session_idx on public.calendar_sync_log (session_id) where session_id is not null;
create index calendar_conflicts_mapping_idx on public.calendar_conflicts (mapping_id) where mapping_id is not null;
