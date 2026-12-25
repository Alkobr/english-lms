-- Phase 5: billing months from subscriptions, price changes as new terms, list views.
-- Decisions: prepaid, due on the first day of each billing month (D9); the billing month starts on
-- the subscription's billing day, by default the student's start day capped at the 28th (Osama,
-- 2026-12-25); no automatic fee changes (D10); one payment covers one month of one student (D11).

-- The billing date (billing day) of the month that contains p_date.
create or replace function public.billing_anchor_on_or_before(p_date date, p_billing_day integer)
returns date
language sql
immutable
set search_path = ''
as $$
  select case
    when extract(day from p_date)::int >= p_billing_day
      then make_date(extract(year from p_date)::int, extract(month from p_date)::int, p_billing_day)
    else (make_date(extract(year from p_date)::int, extract(month from p_date)::int, p_billing_day) - interval '1 month')::date
  end;
$$;

-- Creates the billing months that should exist by now: every month of an active subscription term
-- that starts within the next 7 days (so it shows as Pending before it is due). The amount is
-- copied from the term and never changes afterwards. Running it again creates nothing new.
create or replace function public.generate_billing_periods(p_subscription_id uuid default null)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_horizon date := public.business_today() + 7;
  v_count integer;
begin
  with terms as (
    select s.*
    from public.subscriptions s
    join public.enrollments e on e.id = s.enrollment_id
    where s.status = 'active'
      and e.archived_at is null
      and (p_subscription_id is null or s.id = p_subscription_id)
  ),
  months as (
    select t.id as subscription_id, t.monthly_amount_minor, g::date as period_start
    from terms t
    cross join lateral generate_series(
      public.billing_anchor_on_or_before(t.effective_from, t.billing_day),
      least(v_horizon, coalesce(t.effective_to, v_horizon)),
      interval '1 month'
    ) g
  ),
  created as (
    insert into public.billing_periods (subscription_id, enrollment_id, student_id, period_start, period_end, due_date, amount_due_minor)
    select m.subscription_id, null, null, m.period_start, (m.period_start + interval '1 month' - interval '1 day')::date, m.period_start, m.monthly_amount_minor
    from months m
    on conflict (subscription_id, period_start) do nothing
    returning 1
  )
  select count(*) into v_count from created;
  return v_count;
end;
$$;

-- Columns filled by the guard trigger may be null on insert.
alter table public.billing_periods alter column enrollment_id drop not null;
alter table public.billing_periods alter column student_id drop not null;
alter table public.billing_periods add constraint billing_periods_owner_set check (enrollment_id is not null and student_id is not null) not valid;
alter table public.billing_periods validate constraint billing_periods_owner_set;

-- "Change price from a billing date": ends the current term the day before and starts a new term
-- with the new amount. Months already billed keep their amount. A month on or after the change
-- date that was created early (unpaid) is voided and re-created at the new price.
create or replace function public.change_subscription_price(
  p_subscription_id uuid,
  p_from date,
  p_amount_minor bigint,
  p_notes text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.subscriptions;
  v_new uuid;
begin
  select * into v_old from public.subscriptions where id = p_subscription_id for update;
  if v_old.id is null then
    raise exception 'Subscription not found' using errcode = 'P0002';
  end if;
  if v_old.status = 'cancelled' then
    raise exception 'Cancelled subscription' using errcode = '23514';
  end if;
  if extract(day from p_from)::int <> v_old.billing_day then
    raise exception 'The change must start on a billing date' using errcode = '23514';
  end if;
  if p_from <= v_old.effective_from then
    raise exception 'The change must start after the current price started' using errcode = '23514';
  end if;
  if v_old.effective_to is not null and p_from > v_old.effective_to then
    raise exception 'This price term has already ended' using errcode = '23514';
  end if;
  if exists (
    select 1 from public.billing_periods bp
    join public.payments p on p.billing_period_id = bp.id and p.voided_at is null
    where bp.subscription_id = p_subscription_id and bp.period_start >= p_from and bp.voided_at is null
  ) then
    raise exception 'A month after this date already has a payment' using errcode = '23514';
  end if;

  update public.billing_periods
  set voided_at = now(), void_reason = 'price_changed'
  where subscription_id = p_subscription_id and period_start >= p_from and voided_at is null;

  update public.subscriptions set effective_to = p_from - 1 where id = p_subscription_id;
  insert into public.subscriptions (
    enrollment_id, pricing_model, monthly_amount_minor, currency, expected_sessions_per_cycle,
    billing_day, effective_from, effective_to, status, pricing_notes
  ) values (
    v_old.enrollment_id, v_old.pricing_model, p_amount_minor, v_old.currency, v_old.expected_sessions_per_cycle,
    v_old.billing_day, p_from, v_old.effective_to, v_old.status, nullif(trim(p_notes), '')
  )
  returning id into v_new;

  perform public.generate_billing_periods(v_new);
  return v_new;
end;
$$;

-- Subscriptions with student, course and balance, for lists.
create or replace view public.subscription_list
with (security_invoker = true) as
select
  s.id,
  s.enrollment_id,
  e.student_id,
  st.full_name as student_name,
  e.category_id,
  c.name_en as category_name_en,
  c.name_ar as category_name_ar,
  e.delivery_type,
  e.status as enrollment_status,
  s.pricing_model,
  s.monthly_amount_minor,
  s.currency,
  s.expected_sessions_per_cycle,
  s.billing_day,
  s.effective_from,
  s.effective_to,
  s.status,
  s.pricing_notes,
  s.created_at,
  (select min(b.due_date) from public.billing_period_balances b
     where b.subscription_id = s.id and b.status in ('pending', 'partial', 'overdue')) as next_due_date,
  coalesce((select sum(b.remaining_minor) from public.billing_period_balances b
     where b.subscription_id = s.id and b.status in ('partial', 'overdue', 'pending')), 0)::bigint as open_minor,
  (select count(*) from public.billing_period_balances b where b.subscription_id = s.id and b.status = 'overdue')::int as overdue_count
from public.subscriptions s
join public.enrollments e on e.id = s.enrollment_id
join public.students st on st.id = e.student_id
join public.course_categories c on c.id = e.category_id;

-- Payments with who and what, for the payments list.
create or replace view public.payment_list
with (security_invoker = true) as
select
  p.id,
  p.billing_period_id,
  p.enrollment_id,
  p.student_id,
  st.full_name as student_name,
  p.amount_minor,
  p.currency,
  p.paid_on,
  p.payment_method_id,
  pm.name_en as method_name_en,
  pm.name_ar as method_name_ar,
  p.reference,
  p.notes,
  p.voided_at,
  p.void_reason,
  p.created_at,
  bp.period_start,
  bp.period_end,
  c.name_en as category_name_en,
  c.name_ar as category_name_ar
from public.payments p
join public.students st on st.id = p.student_id
join public.payment_methods pm on pm.id = p.payment_method_id
join public.billing_periods bp on bp.id = p.billing_period_id
join public.enrollments e on e.id = p.enrollment_id
join public.course_categories c on c.id = e.category_id;

revoke execute on function public.generate_billing_periods(uuid) from anon;
revoke execute on function public.change_subscription_price(uuid, date, bigint, text) from anon;

select cron.schedule('generate-billing-daily', '20 0 * * *', $$select public.generate_billing_periods()$$);
