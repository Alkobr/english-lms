# English LMS

Personalized English Learning Management System for an independent English teacher: students, assessments, learning plans, enrollments, groups, monthly subscriptions, payments, sessions and two-way Google Calendar sync. Bilingual: Arabic (RTL) and English (LTR).

- Plan and decisions: [docs/phase-0-1-plan.md](docs/phase-0-1-plan.md)
- Foundation decisions: [docs/decisions/0001-foundation-choices.md](docs/decisions/0001-foundation-choices.md)

## Status

| Phase | State |
|---|---|
| 0–1 Analysis and architecture | Approved |
| 2 Foundation | Done: layout, sidebar, Arabic/English, login, database schema with RLS |
| 3 Core business | Built (branch `phase-3-core`): students and contacts, assessments with compare, learning plans, categories, enrollments, groups with members and suggestions. CSV import not built yet |
| 4 Scheduling and Google Calendar | Next |

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui (Radix) · next-intl · Supabase (Postgres, Auth) · Zod · Vitest.

## Local development

```bash
cp .env.example .env.local   # fill in the publishable key
npm install
npm run dev                  # http://localhost:3000
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` (CI runs all four).

## Project layout

```
src/app/            routes: (auth) login and password pages, (app) the 10 protected sections
src/components/     ui/ (shadcn), layout/ (sidebar, header, page shells)
src/features/       feature UI (forms, client components) per module
src/server/         server-only code: auth (requireStaff, actions), services, integrations
src/lib/            pure utilities: money (integer agorot), env, supabase clients, safe redirects
src/i18n/           locale config and next-intl request config
messages/           ar.json, en.json (same keys, checked by a test)
supabase/migrations versioned SQL; already applied to the hosted project
tests/unit/         Vitest tests
```

## Database

All tables live in `public` with Row Level Security forced on. Only users with an active row in `staff_profiles` can read or write business data. Payments, billing periods and sessions can never be deleted (void or cancel instead). Every change to business tables is written to `audit_logs`. Balances are computed by views (`billing_period_balances`, `enrollment_balances`, `student_balances`) and never stored.

To regenerate types after a migration: use the Supabase CLI (`supabase gen types typescript`) into `src/types/database.ts`.

## Supabase dashboard setup (one-time)

1. **Authentication > Sign In / Providers**: turn **off** "Allow new users to sign up". Keep Email enabled.
2. **Authentication > URL Configuration**: set Site URL to the deployed app URL, and add `<app URL>/auth/confirm` (and `http://localhost:3000/auth/confirm` for development) to Redirect URLs.
3. **Authentication > Users > Invite user**: invite Mohammed's email. He sets his password from the email link.
4. Give the account access by adding a staff profile (SQL editor):
   ```sql
   insert into public.staff_profiles (id, full_name, role)
   select id, 'Mohammed', 'owner' from auth.users where email = '<his email>';
   ```

## Environment variables

| Name | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser + server | Publishable key; data is protected by RLS |
| `NEXT_PUBLIC_SITE_URL` | server | Public app URL used in password-reset links |

Server-only secrets for Google Calendar arrive in Phase 4 and must never use the `NEXT_PUBLIC_` prefix.
