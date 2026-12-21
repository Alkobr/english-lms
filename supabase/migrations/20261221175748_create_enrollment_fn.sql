-- Creates an enrollment, and optionally its first group membership, in one transaction.
-- SECURITY INVOKER: row level security applies exactly as for direct table access.
-- Also applies workflow W1: a prospect/assessed student becomes active when the enrollment is active.
create or replace function public.create_enrollment(
  p_student_id uuid,
  p_category_id uuid,
  p_delivery_type public.delivery_type,
  p_learning_plan_id uuid,
  p_enrolled_on date,
  p_starts_on date,
  p_ends_on date,
  p_status public.enrollment_status,
  p_default_duration_minutes integer,
  p_notes text,
  p_group_id uuid
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_group_id is not null and not exists (
    select 1 from public.groups g
    where g.id = p_group_id and g.category_id = p_category_id and g.status <> 'closed' and g.archived_at is null
  ) then
    raise exception 'Group % does not accept this enrollment', p_group_id using errcode = '23514';
  end if;

  insert into public.enrollments (
    student_id, category_id, delivery_type, learning_plan_id, enrolled_on,
    starts_on, ends_on, status, default_duration_minutes, notes
  ) values (
    p_student_id, p_category_id, p_delivery_type, p_learning_plan_id, p_enrolled_on,
    p_starts_on, p_ends_on, p_status, p_default_duration_minutes, p_notes
  )
  returning id into v_id;

  if p_group_id is not null then
    insert into public.group_memberships (group_id, enrollment_id, joined_on)
    values (p_group_id, v_id, coalesce(p_starts_on, p_enrolled_on));
  end if;

  if p_status = 'active' then
    update public.students set status = 'active'
    where id = p_student_id and status in ('prospect', 'assessed');
  end if;

  return v_id;
end;
$$;

revoke all on function public.create_enrollment(uuid, uuid, public.delivery_type, uuid, date, date, date, public.enrollment_status, integer, text, uuid) from public, anon;
grant execute on function public.create_enrollment(uuid, uuid, public.delivery_type, uuid, date, date, date, public.enrollment_status, integer, text, uuid) to authenticated;
