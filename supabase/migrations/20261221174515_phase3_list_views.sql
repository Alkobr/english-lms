-- Read models for list pages. security_invoker: underlying RLS still applies.

create view public.student_list
with (security_invoker = true) as
select
  s.id,
  s.full_name,
  s.phone,
  s.email,
  s.social_handle,
  s.status,
  s.registration_date,
  s.school_grade,
  s.archived_at,
  s.created_at,
  cl.cefr_level as current_level,
  coalesce(e.active_count, 0)::integer as active_enrollments,
  coalesce(e.has_individual, false) as has_individual,
  coalesce(e.has_group, false) as has_group,
  coalesce(e.category_ids, '{}') as active_category_ids,
  pc.full_name as primary_contact_name,
  pc.phone as primary_contact_phone
from public.students s
left join public.student_current_levels cl on cl.student_id = s.id
left join lateral (
  select
    count(*) as active_count,
    bool_or(en.delivery_type = 'individual') as has_individual,
    bool_or(en.delivery_type = 'group') as has_group,
    array_agg(distinct en.category_id) as category_ids
  from public.enrollments en
  where en.student_id = s.id and en.status = 'active' and en.archived_at is null
) e on true
left join lateral (
  select c.full_name, c.phone
  from public.student_contacts sc
  join public.contacts c on c.id = sc.contact_id
  where sc.student_id = s.id and c.archived_at is null
  order by sc.is_primary desc, sc.created_at
  limit 1
) pc on true;

create view public.enrollment_list
with (security_invoker = true) as
select
  e.id,
  e.student_id,
  e.category_id,
  e.delivery_type,
  e.learning_plan_id,
  e.enrolled_on,
  e.starts_on,
  e.ends_on,
  e.status,
  e.default_duration_minutes,
  e.notes,
  e.archived_at,
  e.created_at,
  s.full_name as student_name,
  s.archived_at as student_archived_at,
  cl.cefr_level as student_level,
  c.code as category_code,
  c.name_en as category_name_en,
  c.name_ar as category_name_ar,
  g.id as group_id,
  g.code as group_code,
  g.name as group_name,
  m.membership_id
from public.enrollments e
join public.students s on s.id = e.student_id
join public.course_categories c on c.id = e.category_id
left join public.student_current_levels cl on cl.student_id = e.student_id
left join lateral (
  select gm.id as membership_id, gm.group_id
  from public.group_memberships gm
  where gm.enrollment_id = e.id
    and (gm.left_on is null or gm.left_on >= public.business_today())
  order by gm.joined_on desc
  limit 1
) m on true
left join public.groups g on g.id = m.group_id;

create view public.group_list
with (security_invoker = true) as
select
  g.id,
  g.code,
  g.name,
  g.category_id,
  g.cefr_level,
  g.objectives,
  g.status,
  g.created_on,
  g.notes,
  g.archived_at,
  g.created_at,
  c.code as category_code,
  c.name_en as category_name_en,
  c.name_ar as category_name_ar,
  (
    select count(*)::integer
    from public.group_memberships gm
    where gm.group_id = g.id
      and gm.joined_on <= public.business_today()
      and (gm.left_on is null or gm.left_on >= public.business_today())
  ) as current_members
from public.groups g
join public.course_categories c on c.id = g.category_id;

create view public.category_usage
with (security_invoker = true) as
select
  c.id as category_id,
  (select count(*)::integer from public.enrollments e where e.category_id = c.id)
  + (select count(*)::integer from public.groups g where g.category_id = c.id)
  + (select count(*)::integer from public.learning_plans lp where lp.recommended_category_id = c.id) as usage_count
from public.course_categories c;

revoke all on public.student_list, public.enrollment_list, public.group_list, public.category_usage from anon;
