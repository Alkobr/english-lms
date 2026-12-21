-- Subscriptions, billing periods, adjustments, payment methods, payments, balance views.
-- Money is stored as integer minor units (agorot). No floating point anywhere.

create type public.pricing_model as enum ('fixed_monthly', 'per_session_quantity', 'negotiated', 'custom');
create type public.billing_cycle as enum ('monthly');
create type public.subscription_status as enum ('active', 'paused', 'cancelled', 'expired');
create type public.payment_status as enum ('paid', 'partial', 'pending', 'overdue', 'waived');

-- ---------------------------------------------------------------------------
-- Subscriptions: the agreed price terms for one enrollment, versioned by date
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments (id) on delete restrict,
  pricing_model public.pricing_model not null default 'fixed_monthly',
  monthly_amount_minor bigint not null check (monthly_amount_minor >= 0),
  currency char(3) not null default 'ILS' check (currency ~ '^[A-Z]{3}$'),
  expected_sessions_per_cycle integer check (expected_sessions_per_cycle >= 0),
  billing_cycle public.billing_cycle not null default 'monthly',
  billing_day smallint not null check (billing_day between 1 and 28),
  effective_from date not null,
  effective_to date,
  status public.subscription_status not null default 'active',
  pricing_notes text,
  renewal_notes text,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscriptions_dates check (effective_to is null or effective_to >= effective_from),
  -- Price terms of one enrollment may not overlap in time.
  constraint subscriptions_no_overlap exclude using gist (
    enrollment_id with =,
    daterange(effective_from, effective_to, '[]') with &&
  ) where (status <> 'cancelled')
);

create index subscriptions_status_idx on public.subscriptions (status);
select public.attach_standard_triggers('public.subscriptions');

-- ---------------------------------------------------------------------------
-- Billing periods: what is owed for one month. Amount frozen at creation.
-- Prepaid: due on the first day of the period (decision D9).
-- ---------------------------------------------------------------------------
create table public.billing_periods (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions (id) on delete restrict,
  enrollment_id uuid not null references public.enrollments (id) on delete restrict,
  student_id uuid not null references public.students (id) on delete restrict,
  period_start date not null,
  period_end date not null,
  due_date date not null,
  amount_due_minor bigint not null check (amount_due_minor >= 0),
  currency char(3) not null default 'ILS' check (currency ~ '^[A-Z]{3}$'),
  waived boolean not null default false,
  waive_reason text,
  voided_at timestamptz,
  void_reason text,
  notes text,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_periods_dates check (period_end >= period_start),
  constraint billing_periods_waive_reason check (not waived or waive_reason is not null),
  constraint billing_periods_void_reason check (voided_at is null or void_reason is not null),
  unique (subscription_id, period_start)
);

create index billing_periods_enrollment_idx on public.billing_periods (enrollment_id, period_start desc);
create index billing_periods_student_idx on public.billing_periods (student_id, period_start desc);
create index billing_periods_due_idx on public.billing_periods (due_date) where voided_at is null;
select public.attach_standard_triggers('public.billing_periods');

-- Derive enrollment/student from the subscription and freeze financial fields.
create or replace function public.billing_periods_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    select s.enrollment_id, e.student_id, s.currency
      into new.enrollment_id, new.student_id, new.currency
    from public.subscriptions s
    join public.enrollments e on e.id = s.enrollment_id
    where s.id = new.subscription_id;
    return new;
  end if;

  if new.subscription_id is distinct from old.subscription_id
     or new.enrollment_id is distinct from old.enrollment_id
     or new.student_id is distinct from old.student_id
     or new.amount_due_minor is distinct from old.amount_due_minor
     or new.currency is distinct from old.currency
     or new.period_start is distinct from old.period_start
     or new.period_end is distinct from old.period_end then
    raise exception 'Billing period amounts and dates cannot be changed; void it and create a new one'
      using errcode = '23514';
  end if;

  if old.voided_at is not null and new.voided_at is null then
    raise exception 'A voided billing period cannot be restored' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger billing_periods_guard
before insert or update on public.billing_periods
for each row execute function public.billing_periods_guard();

-- ---------------------------------------------------------------------------
-- Manual adjustments (discounts, credits, extra charges) with a reason
-- ---------------------------------------------------------------------------
create table public.billing_adjustments (
  id uuid primary key default gen_random_uuid(),
  billing_period_id uuid not null references public.billing_periods (id) on delete restrict,
  amount_minor bigint not null check (amount_minor <> 0),
  reason text not null check (length(trim(reason)) > 0),
  voided_at timestamptz,
  void_reason text,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_adjustments_void_reason check (voided_at is null or void_reason is not null)
);

create index billing_adjustments_period_idx on public.billing_adjustments (billing_period_id);
select public.attach_standard_triggers('public.billing_adjustments');

-- ---------------------------------------------------------------------------
-- Payment methods (configurable)
-- ---------------------------------------------------------------------------
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]+$'),
  name_en text not null,
  name_ar text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

select public.attach_standard_triggers('public.payment_methods');

-- ---------------------------------------------------------------------------
-- Payments: immutable transactions against one billing period (decision D11)
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  billing_period_id uuid not null references public.billing_periods (id) on delete restrict,
  enrollment_id uuid not null references public.enrollments (id) on delete restrict,
  student_id uuid not null references public.students (id) on delete restrict,
  amount_minor bigint not null check (amount_minor > 0),
  currency char(3) not null default 'ILS' check (currency ~ '^[A-Z]{3}$'),
  paid_on date not null,
  payment_method_id uuid not null references public.payment_methods (id) on delete restrict,
  reference text,
  notes text,
  idempotency_key uuid not null unique,
  voided_at timestamptz,
  void_reason text,
  voided_by uuid references public.staff_profiles (id) on delete set null,
  created_by uuid default auth.uid() references public.staff_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_void_reason check (voided_at is null or void_reason is not null)
);

create index payments_period_idx on public.payments (billing_period_id);
create index payments_student_idx on public.payments (student_id, paid_on desc);
create index payments_paid_on_idx on public.payments (paid_on) where voided_at is null;
select public.attach_standard_triggers('public.payments');

create or replace function public.payments_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    select bp.enrollment_id, bp.student_id, bp.currency
      into new.enrollment_id, new.student_id, new.currency
    from public.billing_periods bp
    where bp.id = new.billing_period_id and bp.voided_at is null;

    if new.enrollment_id is null then
      raise exception 'Billing period not found or voided' using errcode = '23503';
    end if;
    new.voided_at := null;
    new.void_reason := null;
    new.voided_by := null;
    return new;
  end if;

  if tg_op = 'DELETE' then
    raise exception 'Payments cannot be deleted; void them instead' using errcode = '23514';
  end if;

  if new.billing_period_id is distinct from old.billing_period_id
     or new.enrollment_id is distinct from old.enrollment_id
     or new.student_id is distinct from old.student_id
     or new.amount_minor is distinct from old.amount_minor
     or new.currency is distinct from old.currency
     or new.paid_on is distinct from old.paid_on
     or new.payment_method_id is distinct from old.payment_method_id
     or new.idempotency_key is distinct from old.idempotency_key then
    raise exception 'Payments cannot be edited; void and re-enter instead' using errcode = '23514';
  end if;

  if old.voided_at is not null and new.voided_at is null then
    raise exception 'A voided payment cannot be restored' using errcode = '23514';
  end if;

  if old.voided_at is null and new.voided_at is not null then
    new.voided_by := (select auth.uid());
  end if;
  return new;
end;
$$;

create trigger payments_guard
before insert or update or delete on public.payments
for each row execute function public.payments_guard();

-- ---------------------------------------------------------------------------
-- Computed balances. Nothing stores a balance.
-- ---------------------------------------------------------------------------
create view public.billing_period_balances
with (security_invoker = true) as
with totals as (
  select
    bp.id as billing_period_id,
    bp.amount_due_minor
      + coalesce((select sum(ba.amount_minor) from public.billing_adjustments ba
                  where ba.billing_period_id = bp.id and ba.voided_at is null), 0) as total_due_minor,
    coalesce((select sum(p.amount_minor) from public.payments p
              where p.billing_period_id = bp.id and p.voided_at is null), 0) as paid_minor
  from public.billing_periods bp
  where bp.voided_at is null
)
select
  bp.id as billing_period_id,
  bp.subscription_id,
  bp.enrollment_id,
  bp.student_id,
  bp.period_start,
  bp.period_end,
  bp.due_date,
  bp.currency,
  t.total_due_minor,
  t.paid_minor,
  greatest(t.total_due_minor - t.paid_minor, 0) as remaining_minor,
  case
    when bp.waived then 'waived'::public.payment_status
    when t.paid_minor >= t.total_due_minor then 'paid'::public.payment_status
    when public.business_today() >= bp.due_date
         + (select coalesce(s.overdue_grace_days, 0) from public.app_settings s limit 1)
      then 'overdue'::public.payment_status
    when t.paid_minor > 0 then 'partial'::public.payment_status
    else 'pending'::public.payment_status
  end as status
from public.billing_periods bp
join totals t on t.billing_period_id = bp.id;

create view public.enrollment_balances
with (security_invoker = true) as
select
  b.enrollment_id,
  b.student_id,
  sum(b.total_due_minor) filter (where b.status <> 'waived') as total_due_minor,
  sum(b.paid_minor) as paid_minor,
  sum(b.remaining_minor) filter (where b.status <> 'waived') as remaining_minor,
  count(*) filter (where b.status = 'overdue') as overdue_periods
from public.billing_period_balances b
group by b.enrollment_id, b.student_id;

create view public.student_balances
with (security_invoker = true) as
select
  b.student_id,
  sum(b.total_due_minor) filter (where b.status <> 'waived') as total_due_minor,
  sum(b.paid_minor) as paid_minor,
  sum(b.remaining_minor) filter (where b.status <> 'waived') as remaining_minor,
  count(*) filter (where b.status = 'overdue') as overdue_periods
from public.billing_period_balances b
group by b.student_id;
