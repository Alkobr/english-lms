# English Learning Management System: Phase 0 and Phase 1 Plan

Prepared for Mohammed (reviewed by Osama) · 21 December 2026 · Status: **draft for review, no code written**

This document covers only Phase 0 (repository and requirements analysis) and Phase 1 (architecture and planning) from Section 16 of the brief. Nothing here is implemented. Phase 2 starts only after the open questions in section 0.4 are answered and the calendar conflict rules in section 1.8 are approved.

Labels used throughout:
- **[Brief]** stated in the brief
- **[Sheet]** observed in `sample_courses_tracker_for_developer.xlsx`
- **[Assumption]** my default where the brief is silent; easy to change, please confirm
- **[Question]** must be answered by Mohammed before the affected part is built

---

## Decisions log (21 December 2026, from Osama)

These answers replace the matching defaults and questions below.

| # | Topic | Decision |
|---|---|---|
| D1 | Plan | Data model (1.6) and project structure (0.5) **approved** |
| D2 | Time zone | `Asia/Hebron` |
| D3 | Digits | Western digits (1, 2, 3) in both languages |
| D4 | Categories | One "School English" category + separate school grade field. Mohammed can add, edit and delete categories. A category already used by enrollments or groups is archived instead of deleted, so history stays intact |
| D5 | Hosting | Free tiers only (Supabase free; free hosting plan to be chosen before go-live, see 1.7) |
| D6 | Invitations | Students and guardians are never invited to Google events |
| D7 | Cancel / reschedule | Cancelling a session deletes its Google event (the session stays in the app as Cancelled). Rescheduling in the app moves the Google event |
| D8 | Fee | Each student has their own **monthly** price. Reports aggregate everything |
| D9 | Due date | **Prepaid**: each month is due on its first day (before the month starts). Unpaid on day one = Overdue. Before that it shows as Pending. Grace days setting defaults to 0 |
| D10 | Edge cases | No automatic fee changes for cancelled, missed or paused sessions. Mohammed handles them with manual adjustments (discount, credit) with a reason |
| D11 | Payment scope | One payment covers one month for one student only. No combined payments |
| D12 | Discounts / refunds | Per-student price; Mohammed applies discounts or refunds manually as adjustments |
| D13 | Currency | NIS (ILS) only |
| D14 | Supabase | Existing project "MohammedProject" (eu-west-1, Postgres 17, empty) |
| D15 | Conflict rules | Delegated to Claude; final set in 1.8 |

| D16 | Login | Supabase Auth email + password, sign-up disabled, Mohammed invited by email |
| D17 | Calendar | Dedicated "Classes" Google calendar created by the app |

Still open: Mohammed's login email; who owns the Google Cloud project (recommended: Mohammed); free production host.

---

# Part A: Phase 0, repository and requirements analysis

## 0.1 Repository status

There is no repository attached to this project and no existing code, dependencies or database. This is a **greenfield** project, so nothing can be overwritten. The preferred stack from Section 12 of the brief is adopted as is, because no existing code gives a reason to change it. The proposed starting structure is in section 0.5.

## 0.2 What the sample spreadsheet tells us

The file is explicitly marked as fully synthetic, but its structure mirrors how Mohammed runs the business today. It has three sheets.

### Sheet 1: "Sample Courses Data" (the working ledger)

One row per **student per course**, 8 sample rows, with a totals row and four summary tiles (unique learners, total fees, total paid, total remaining).

| Column | Example values | What it means for the new system |
|---|---|---|
| Date | 2026-03-02 | Registration or inquiry date, separate from the course start date (stated in the sheet's own notes) |
| Student Name | Sample Learner 1 | Name is the only identifier today. The new system uses internal IDs |
| Category | Conversation, Grammar, Business, IELTS / TOEFL, Grade 7 … Grade 12, Other | Dropdown list. **Grades 7 to 12 are separate values**, while the brief has one category "School English (Grade 7–12)" |
| Type | Individual, Group | Becomes `enrollments.delivery_type` |
| Group Name / ID | GRP-DEMO-01, GRP-DEMO-02 | Free text today. Becomes a `groups` table |
| Notes / Description | Mixed Arabic and English text | Confirms bilingual, mixed-direction text in notes |
| Course Fee (NIS) | 320 to 900 | One fee per row. **Not stated whether this is per month or per course**; the notes call it "fee per student/billing cycle" |
| Amount Paid (NIS) | 0, 120, 250, full | A single cumulative number. Installments are invisible today |
| Remaining (NIS) | formula Fee − Paid | Must be computed, never typed |
| Payment Method | Cash, Bank Transfer, Visa | One method per row, even on rows with 0 paid, so it is really a "preferred method" today |
| Payment Status | Paid, Partial, Pending, Overdue | Typed by hand. Notes say derive it: Paid = 0 due, Partial = some paid, Pending/Overdue = 0 paid |
| Schedule / Days | "Sun / Wed (5:00 PM)", "TBD" | Free text, typically 2 sessions a week at one fixed time. "TBD" is common, so enrollment must not require a schedule |
| Contact | 000-000-0004, @example_user_6 | Phone **or social handle**. Two group members share one guardian number |

### Sheet 2: "Student Summary"

Per-student roll-up using COUNTIF and SUMIF over student name: enrollment count, total fee, total paid, total remaining. This is the "student financial statement" the new app must produce, and it shows why names cannot be keys (two students with the same name would merge).

### Sheet 3: "Developer Notes & Schema"

A field dictionary plus five recommendations, all of which this plan adopts: bilingual RTL/LTR UI; students separate from guardians/contacts; one row per payment transaction; start date, billing date and weekly schedule as structured fields; a real groups table instead of free text.

### Patterns worth noting

- **Group members pay individually and differently.** Both members of GRP-DEMO-01 owe 320 NIS; one paid in full, one paid 120. Each group member therefore needs their own subscription and balance (matches the brief).
- **Pricing differs by student, not only by category.** Individual courses range 550 to 900 NIS; group seats 320 to 350 NIS. No formula is visible, which supports "no hardcoded pricing".
- **Recurring schedules dominate.** Every scheduled row is two fixed weekdays at one time. One-off sessions are not visible in the sheet, but the brief requires them.
- **Siblings share a guardian.** Confirms the `contacts` + `student_contacts` design.
- **Status today ignores due dates.** "Overdue" vs "Pending" both mean 0 paid; there is no due date column. The new system needs a due date per billing period to tell them apart.

## 0.3 Business understanding (summary)

Mohammed is a solo English teacher. A student is registered, given a **free** assessment interview, and Mohammed records a CEFR level, strengths, weaknesses and goals. He writes a **learning plan** (an estimate, not a contract). He then **enrolls** the student in a course category, either individually or into a group of compatible students that he picks himself. Each enrollment is billed by a **monthly subscription** whose price is agreed per student. **Sessions** are mostly recurring weekly slots, sometimes one-offs, and must appear in his **Google Calendar**, which he also edits directly. After each session he records **attendance and progress per student**. The app replaces his spreadsheet and gives him a dashboard of today's work, money owed, and students needing attention.

The key separation the whole design protects:

| Concept | Answers | Lifespan |
|---|---|---|
| Student | Who is this person? | Permanent |
| Assessment | What level are they at, on this date? | Snapshot, many per student |
| Learning plan | What do we intend to achieve, roughly how long? | Editable estimate |
| Enrollment | What are they actually taking, individually or in which group? | From start to end of a course |
| Subscription | What did we agree they pay, how often? | Versioned price terms per enrollment |
| Billing period | What do they owe for this month? | One per month, frozen amount |
| Payment | What money actually arrived? | Immutable transaction |
| Session | When is/was a lesson? | One per occurrence |
| Attendance / progress | How did this student do in this session? | One per student per session |

## 0.4 Ambiguities, contradictions and open questions

Grouped by area, highest impact first. Each has my recommended default so work can proceed on that basis if Mohammed agrees.

### Billing and money (blocks Phase 5 design)

1. **What does "Course Fee" mean today?** [Sheet vs Brief] Is the 320 to 900 NIS a monthly amount, or a fee for the whole course? *Default: monthly amount.*
2. **When is a month billed and when is it due?** At the start of the period (prepaid) or the end? How many days of grace before "Overdue"? *Default: billed on the subscription start day each month, due the same day, overdue after 7 days.*
3. **"Monthly fee based on session quantity": fixed or usage-based?** Does the student pay for an agreed number of sessions (for example 8 sessions = 600 NIS, regardless of attendance), or for sessions actually delivered? *Default: agreed quantity, fixed price; actual sessions are shown for information only.*
4. **What happens to the bill when sessions are cancelled, missed (no-show), or the subscription is paused mid-month?** Make-up session, credit to next month, or no change? *Default: no automatic adjustment; Mohammed can add a manual adjustment line with a reason.*
5. **Discounts, sibling discounts, refunds.** Are any used? *Default: support a manual adjustment (positive or negative) on a billing period; no discount rules.*
6. **Can one payment cover more than one month or more than one enrollment** (for example a parent paying for two siblings at once)? *Default: one payment belongs to one billing period; a combined payment is entered as two payments with the same reference. Allocation across periods can be added later if needed.*
7. **Is "Partial" past its due date shown as "Overdue"?** The sheet only treats 0-paid as overdue. *Default: anything unpaid past due is Overdue; the balance shows how much.*
8. **Currency.** Always NIS (ISO code ILS), or sometimes USD/JOD? *Default: ILS only, but the currency column exists.*

### Students, categories and groups

9. **School English: one category or six?** [Contradiction] The brief lists "School English (Grade 7–12)"; the sheet lists Grade 7, 8, … 12 as separate categories. *Default: one category "School English" plus a separate "school grade" field on the student, so grade can change each year without changing categories.*
10. **"Business" vs "Business English".** Assumed the same; will use the brief's name.
11. **Is a phone number required?** The brief says capture phone; the sheet allows a social handle instead. *Default: a student needs at least one contact method, which can be their own phone, a guardian's phone, or a social handle.*
12. **Can a student be in more than one active enrollment at the same time** (for example Grammar individually and Conversation in a group)? *Default: yes.*
13. **When a student leaves a group mid-month, what happens to that month's fee?** Tied to question 4.
14. **Group price:** is there a group-level price that each member inherits, or is each member's price set individually? *Default: individual price per member, prefilled from the last member's price as a convenience.*

### Assessments and learning plans

15. **Assessment appointments.** The dashboard should show "upcoming assessment appointments", but the brief does not define scheduling an assessment. *Default: an assessment can be booked as a session of type "Assessment" linked to the student (no enrollment, no fee), and it syncs to Google Calendar like any other session.*
16. **Does the CEFR level need half-steps** (for example B1+)? *Default: the six levels only.*
17. **Learning plan edits:** keep a version history of each change, or just an audit trail? *Default: audit trail only; Mohammed creates a new plan when the direction really changes.*

### Sessions and Google Calendar (blocks Phase 4 design)

18. **Which Google calendar?** Put lesson events into Mohammed's main calendar, or a dedicated "Classes" calendar the app creates? *Default: dedicated calendar (safer: the app never touches personal events), while reading his main calendar's busy times for conflict warnings.*
19. **Should students or guardians be invited to events?** Inviting sends them Google emails and exposes their addresses. *Default: no invitations.*
20. **"Rescheduled" status meaning.** Does rescheduling move the session to a new time (one record), or close the old session as "Rescheduled" and create a new one? *Default: move in place and keep the previous time in history; the "Rescheduled" status is shown while the move is recent. Alternative is cleaner for reporting but doubles records.*
21. **Events created directly in Google Calendar.** Should they become sessions automatically? *Default: no. They go to an "unlinked events" inbox where Mohammed links them to a student or group with one click.* (Automatic creation is impossible without knowing the student and enrollment.)
22. **Existing calendar events.** Should his current recurring lesson events be imported, or should the app start fresh and he deletes the old ones? *Default: start fresh, with an optional one-time import assistant in Phase 4.*
23. **Online meeting links.** Should the app create Google Meet links automatically? *Default: manual link field only.*
24. **Time zone.** Bethlehem uses the IANA zone `Asia/Hebron`, which has had different daylight-saving dates from `Asia/Jerusalem`. Which does Mohammed's Google Calendar use? *Default: `Asia/Hebron`, configurable in Settings.*
25. **Conflict resolution rules** in section 1.8 need explicit approval, as the brief requires.

### Scope and operations

26. **Migrating the current Google Sheet.** The brief does not mention importing existing students and payments. *Default: offer a one-time CSV import in Phase 3/5; otherwise Mohammed re-enters active students.*
27. **Language of numbers and dates in Arabic mode**: Western digits (1, 2, 3) or Arabic-Indic (١، ٢، ٣)? *Default: Western digits, Gregorian calendar.*
28. **Exports:** which formats? *Default: CSV and Excel; PDF statements later if needed.*
29. **Authentication method:** email + password, or "Sign in with Google"? Supabase Auth is listed as the preferred choice, not a hard requirement. *Default: Supabase Auth with Google sign-in restricted to Mohammed's address, plus email/password as a fallback.*
30. **Hosting budget.** Reliable calendar sync needs frequent background jobs. Vercel's free plan only allows daily cron jobs. *Default: Vercel + Supabase, using Supabase scheduled jobs for frequent work; confirm whether paid plans (about $20 to $45/month combined) are acceptable for backups and reliability.*
31. **Google app verification.** Calendar scopes are "sensitive". An unverified Google app in "Testing" mode has refresh tokens that expire after 7 days, which would break sync weekly. Production needs Google's OAuth verification (privacy policy, domain, a review). *Default: start in Testing during development and begin verification in Phase 4. Who owns the Google Cloud project and the domain?*

## 0.5 Proposed initial project structure

```
english-lms/
├─ src/
│  ├─ app/                              # Next.js App Router (routing + composition only)
│  │  ├─ (language from cookie; see docs/decisions/0001)
│  │  │  ├─ (auth)/login/
│  │  │  └─ (app)/                      # protected layout: sidebar, header, breadcrumbs
│  │  │     ├─ dashboard/
│  │  │     ├─ students/[studentId]/(tabs)
│  │  │     ├─ assessments/
│  │  │     ├─ learning-plans/
│  │  │     ├─ courses/                 # categories + groups
│  │  │     ├─ sessions/                # calendar, list, day, week
│  │  │     ├─ subscriptions/
│  │  │     ├─ payments/
│  │  │     ├─ reports/
│  │  │     └─ settings/                # profile, language, categories, payment methods, Google
│  │  └─ api/
│  │     ├─ google/oauth/callback/      # OAuth code exchange (server only)
│  │     ├─ google/calendar/webhook/    # push notification receiver
│  │     └─ jobs/                       # cron entry points (secret-protected)
│  ├─ features/                         # one folder per module, UI side
│  │  └─ students/ { components/, actions.ts, queries.ts, schemas.ts }
│  │     (same shape for assessments, learning-plans, enrollments, groups,
│  │      sessions, attendance, progress, subscriptions, payments, reports, dashboard)
│  ├─ server/                           # never imported by client components
│  │  ├─ services/                      # business rules, one file per domain
│  │  ├─ repositories/                  # database access via Supabase server client
│  │  ├─ auth/                          # session helpers, requireStaff(), roles
│  │  ├─ integrations/google-calendar/  # client, mapper, push, pull, reconcile
│  │  └─ jobs/                          # outbox worker, billing period generator, channel renewal
│  ├─ components/
│  │  ├─ ui/                            # shadcn/ui primitives
│  │  ├─ layout/                        # sidebar, header, page shells
│  │  └─ data-table/                    # shared TanStack Table wrapper
│  ├─ lib/                              # pure utilities: money, dates/time zones, ids, cefr
│  ├─ i18n/                             # next-intl config
│  └─ types/                            # generated database types
├─ messages/ { ar.json, en.json }
├─ supabase/
│  ├─ migrations/                       # versioned SQL, the single source of schema truth
│  ├─ seed.dev.sql                      # clearly fake development data, never run in production
│  └─ config.toml
├─ tests/ { unit/, integration/, e2e/ }
├─ docs/ { architecture.md, env.md, decisions/ }
└─ .env.example
```

Rule: React components call **server actions** in `features/*/actions.ts`; actions validate with Zod and call **services**; services enforce business rules and call **repositories**. Components never contain business rules, and nothing under `server/` reaches the browser bundle (enforced with the `server-only` package).

---

# Part B: Phase 1, architecture and planning

## 1.1 Product requirements summary

**Product:** a private, bilingual (Arabic/English) back-office web app for one teacher to run a personalized English-teaching business end to end, with Google Calendar as a synchronized schedule.

**Users:** Mohammed (owner, the only user at launch). The model allows more staff later (teacher, admin roles) without schema changes. No student portal.

**Success criteria:** Mohammed stops using the spreadsheet; every lesson in the app appears exactly once in Google Calendar and vice versa; every balance is computed from payments; he can answer "what do I have today and who owes me" in one screen.

## 1.2 Functional requirements

IDs are for traceability in later phases.

**Students and contacts**
- FR-ST-1 Create, edit, archive and restore students (name, phone, email, birth date, gender, address, registration date, notes, status, school grade). Unique internal UUID.
- FR-ST-2 Contacts (guardians or others) stored once and linked to many students with a relationship label and a "primary contact" flag.
- FR-ST-3 Student list: search (name, phone, contact), filter (status, CEFR, category, delivery type), sort, pagination, status badges, current CEFR, active enrollment.
- FR-ST-4 Student profile tabs: Overview, Assessments, Learning Plans, Enrollments, Sessions, Progress, Payments, Notes.
- FR-ST-5 Duplicate warning (not blocking) when name + phone match an existing student.

**Assessments**
- FR-AS-1 Record assessments (date, type initial/follow-up, CEFR level, target level, strengths, weaknesses, areas to improve, goals, recommendations, notes). Free; no billing link.
- FR-AS-2 History per student and side-by-side comparison of any two assessments.
- FR-AS-3 The student's current CEFR level is the level of their latest assessment. It changes only when Mohammed records an assessment. No automatic promotion.

**Learning plans**
- FR-LP-1 Create and edit plans (current/target level, objectives, focus skills, weaknesses, recommended category, estimated duration in weeks, estimated sessions, sessions per week, notes, status).
- FR-LP-2 Plans optionally reference the assessment they were based on. Estimates never create subscriptions or sessions.
- FR-LP-3 Link a plan to one or more enrollments.

**Categories, enrollments, groups**
- FR-CG-1 Manage course categories (add, rename, reorder, deactivate) in Settings, with Arabic and English names.
- FR-CG-2 Enrollments: student, category, individual/group, learning plan, enrollment date, start date, end date, status, notes. Many per student.
- FR-CG-3 Groups: code, name, category, CEFR level, objectives, status, notes, shared weekly schedule.
- FR-CG-4 Add or remove a group member by opening or closing a membership period; history is kept.
- FR-CG-5 Suggest compatible students for a group (same category, same or adjacent CEFR level, active enrollment without a group). Suggestions only; Mohammed confirms each placement.

**Scheduling and sessions**
- FR-SE-1 Recurring weekly schedules (one or many weekday + time + duration slots) per individual enrollment or per group, with effective-from and effective-until dates.
- FR-SE-2 One-off sessions for an enrollment, a group, or an assessment.
- FR-SE-3 Sessions are generated from schedules for a rolling window (default 8 weeks ahead) and stored as real rows.
- FR-SE-4 Edit "this occurrence only" or "this and following"; past sessions are never altered by schedule changes.
- FR-SE-5 Statuses: scheduled, completed, cancelled, rescheduled, no-show. Cancelled sessions never become completed automatically.
- FR-SE-6 Conflict check before saving: overlap with other sessions, and (optionally) with busy times in Mohammed's main Google Calendar. Warning with override.
- FR-SE-7 Calendar view (month/week/day), list view, daily agenda.
- FR-SE-8 Attendance per participant (present, late, absent, excused).

**Google Calendar** (details in 1.8)
- FR-GC-1 Connect and disconnect a Google account via OAuth from Settings.
- FR-GC-2 Every app session creates, updates or cancels exactly one Google event.
- FR-GC-3 Changes in Google (time moves, deletions) update the app within about a minute via push notifications, with periodic reconciliation as a safety net.
- FR-GC-4 Sync status visible per session and globally; failed items retryable; conflicts listed for review.

**Progress and homework**
- FR-PR-1 Per student per session: topics covered, skills practiced, performance, improvements, difficulties, next objectives, teacher notes, optional rating 1 to 5.
- FR-PR-2 Homework assigned in a session, with due date and status (assigned, submitted, reviewed), reviewable in later sessions.
- FR-PR-3 In group sessions, progress is entered individually per member (a "copy to all" helper for shared fields such as topics).

**Subscriptions, billing, payments**
- FR-FI-1 Subscription per enrollment: pricing model (fixed monthly, per-session quantity, negotiated, custom), monthly amount, expected sessions, start date, billing day, status (active, paused, cancelled, expired), notes.
- FR-FI-2 Price changes create a new subscription term from a date; old billing periods keep their old amount.
- FR-FI-3 Billing periods generated monthly for active subscriptions, each with frozen amount due, due date, and optional manual adjustments with reasons.
- FR-FI-4 Payments: amount, date, method (configurable list), reference, notes, linked to a billing period. Multiple partial payments allowed.
- FR-FI-5 Computed (never editable): amount due, paid, remaining, status (paid, partial, pending, overdue) per period, per enrollment, per student, and in total.
- FR-FI-6 Duplicate protection: idempotent submission, plus a warning for same student + amount + date.
- FR-FI-7 Payments are never deleted; mistakes are voided with a reason and stay visible in history.
- FR-FI-8 Student financial statement (all charges, payments, balance), printable/exportable.

**Dashboard and reports**
- FR-DB-1 Today's schedule, next 7 days, student statistics, financial overview, reminders (overdue, expiring subscriptions, active enrollments without upcoming sessions, upcoming assessments, calendar sync problems). All from live data.
- FR-RP-1 Reports listed in Section 15 of the brief, filterable by date range, exportable to CSV/Excel. Only metrics computable from stored data.

**Settings**
- FR-SET-1 Language, time zone, currency display, categories, payment methods, default session duration, Google connection, sync status.

## 1.3 Non-functional requirements

| Area | Requirement |
|---|---|
| Security | All routes behind authentication; server-side authorization on every action; Row Level Security on every table; no public signup; secrets only in environment variables; Google tokens encrypted at rest and never sent to the browser |
| Privacy | Assessment and progress notes never written to Google Calendar; many students are minors, so guardian data is only visible to staff |
| Data integrity | Foreign keys, check constraints, unique constraints and transactions for multi-row operations; money as integer minor units (agorot) |
| Auditability | Audit log of create/update/delete/void on business tables with actor and before/after values |
| Reliability | Calendar sync is idempotent, retried with backoff, recoverable after outages, and reconciled periodically |
| Time | All instants stored as `timestamptz` (UTC); displayed in the business time zone; recurring rules stored in local time so DST changes do not shift lessons |
| Localization | Arabic (RTL) and English (LTR), full layout mirroring, persisted preference, no hard-coded strings, enums translated only at display |
| Accessibility | WCAG 2.1 AA: semantic HTML, labelled controls, keyboard navigation, visible focus, sufficient contrast |
| Performance | Lists paginated server-side; typical pages load in under 1.5 s on a normal connection; dashboard queries use indexed aggregates |
| Responsiveness | Desktop first; tablet and mobile usable for: today's schedule, attendance, progress note, record payment, student lookup |
| Maintainability | Layered code (UI / actions / services / repositories), typed end to end, migrations versioned, ADRs for key decisions |
| Testing | Unit tests for money, billing and schedule logic; integration tests for sync (including duplicate notifications, retries, expired sync tokens); end-to-end tests for core workflows |
| Backup | Daily database backups minimum; point-in-time recovery recommended before go-live |
| Data hygiene | Development seed data clearly fake and never loaded in production |

## 1.4 Key user workflows

**W1. New student to first lesson**
1. Students → New student. Enter details; link an existing guardian or create one. Status: *Prospect*.
2. Book a free assessment (optional): a session of type Assessment, which appears in Google Calendar.
3. Record the assessment: level, strengths, weaknesses, goals, recommendations. Student status: *Assessed*.
4. Create a learning plan from the assessment (fields prefilled). Plan status: *Active*.
5. Create an enrollment: category, individual or group, link the plan, start date. If group, pick a group from suggestions; Mohammed confirms.
6. Set the subscription: pricing model and monthly amount, billing start date. The first billing period is created.
7. Set the schedule: individual enrollments get their own weekly slots; group enrollments inherit the group schedule. Sessions for the next 8 weeks are generated and pushed to Google Calendar. Student status: *Active*.

**W2. Teaching day**
Dashboard → Today. Open a session → mark attendance per student → write progress per student → assign homework → session becomes *Completed*.

**W3. Rescheduling and cancelling**
In the app: open the session → reschedule (this occurrence or this and following) or cancel with a reason; Google updates automatically. In Google Calendar: drag the event → the app updates the session; delete the event → the app marks it cancelled and flags it for review.

**W4. Monthly billing**
On each billing day the job creates the next billing period for every active subscription. Dashboard shows due and overdue periods. Mohammed records payments (partial allowed); status and balances update automatically.

**W5. Group change**
Group → Members → Add (from suggestions or search) or End membership (with date). Future group sessions include or exclude the student from that date; past attendance and payments stay untouched.

**W6. Progress review and re-assessment**
Student → Progress shows sessions, notes, homework and attendance over time. New assessment → compare with previous. If Mohammed decides the level changed, the new assessment sets the new current level; he can then update or replace the learning plan.

**W7. Pause, finish or cancel**
Pause a subscription (no new billing periods; sessions optionally cancelled for the pause dates). Complete or withdraw an enrollment (future sessions cancelled and removed from Google; history and payments kept).

## 1.5 Navigation structure

The 10-item navigation from the brief is confirmed with no changes:

1. **Dashboard**
2. **Students** (list → profile with 8 tabs)
3. **Assessments** (all assessments, create, compare)
4. **Learning Plans** (list by status, create/edit, linked enrollments)
5. **Courses & Groups** (enrollments list, groups, group detail with members/schedule/progress; categories managed here and in Settings)
6. **Sessions & Calendar** (calendar month/week/day, list, today; session detail with attendance and progress; unlinked Google events inbox)
7. **Subscriptions** (list by status, renewals due, subscription detail with billing periods)
8. **Payments** (payment history, record payment, outstanding balances, student statements)
9. **Reports**
10. **Settings** (profile, language, time zone, categories, payment methods, Google Calendar connection and sync log, users later)

Header: breadcrumbs, global student search, language switcher, sync status indicator, user menu. Sidebar collapses to icons; on mobile it becomes a drawer.

## 1.6 Database design

### Entity decisions

Of the 22 candidate entities, 20 are kept (some renamed or merged) and 4 small supporting tables are added.

| Candidate | Decision | Reason |
|---|---|---|
| users | **Kept as `staff_profiles`** | Supabase Auth owns `auth.users`; profile holds name, role, locale. Enables future teachers |
| students | Kept | |
| guardians / contacts | **Kept as `contacts`** | A contact can be a parent, sibling or the student's employer |
| student_guardians | **Kept as `student_contacts`** | Many-to-many; siblings share a contact |
| assessments | Kept | |
| learning_plans | Kept | |
| course_categories | Kept | Data, not code; bilingual names |
| enrollments | Kept | Center of the model |
| groups | Kept | |
| group_members | **Kept as `group_memberships`** | Links a group to an **enrollment** (not a student) with joined/left dates, so history survives |
| subscriptions | Kept | Price agreement per enrollment, versioned by date |
| billing_periods | Kept | What is owed for a specific month; needed for "due vs paid vs overdue" and price history |
| payments | Kept | Immutable transactions |
| recurring_schedules | Kept | Weekly rules |
| sessions | Kept | One row per occurrence |
| session_attendance | **Merged into `session_participants`** | One row per enrollment per session; holds attendance. Also the link that makes a group session belong to every member's enrollment |
| session_progress | Kept | One per participant per session |
| homework | Kept | Has its own lifecycle across sessions |
| google_calendar_connections | Kept | |
| calendar_event_mappings | Kept | Keeps sync state out of `sessions` |
| synchronization_logs | **Split into `calendar_sync_jobs` + `calendar_sync_log`** | Jobs are the outbox (work to do, retries); log is history |
| audit_logs | Kept | |
| *(new)* payment_methods | Added | Brief wants "Other" configurable |
| *(new)* billing_adjustments | Added | Manual discounts or credits with a reason, without editing balances |
| *(new)* calendar_conflicts | Added | Items needing Mohammed's decision |
| *(new)* app_settings | Added | Time zone, currency, default duration, sync window |

### ERD

```mermaid
erDiagram
  staff_profiles ||--o{ sessions : teaches
  students ||--o{ student_contacts : has
  contacts ||--o{ student_contacts : linked
  students ||--o{ assessments : receives
  students ||--o{ learning_plans : has
  assessments |o--o{ learning_plans : "basis for"
  students ||--o{ enrollments : has
  course_categories ||--o{ enrollments : categorizes
  course_categories ||--o{ groups : categorizes
  learning_plans |o--o{ enrollments : guides
  groups ||--o{ group_memberships : contains
  enrollments ||--o{ group_memberships : "member via"
  enrollments ||--o{ subscriptions : "priced by"
  subscriptions ||--o{ billing_periods : generates
  billing_periods ||--o{ billing_adjustments : adjusts
  billing_periods ||--o{ payments : "paid by"
  payment_methods ||--o{ payments : method
  enrollments ||--o{ recurring_schedules : "individual schedule"
  groups ||--o{ recurring_schedules : "group schedule"
  recurring_schedules |o--o{ sessions : generates
  enrollments |o--o{ sessions : "individual session"
  groups |o--o{ sessions : "group session"
  students |o--o{ sessions : "assessment session"
  sessions ||--o{ session_participants : includes
  enrollments ||--o{ session_participants : attends
  session_participants ||--o| session_progress : records
  session_participants ||--o{ homework : assigned
  sessions ||--o| calendar_event_mappings : "mirrored as"
  google_calendar_connections ||--o{ calendar_event_mappings : owns
  google_calendar_connections ||--o{ calendar_sync_jobs : queues
  calendar_event_mappings ||--o{ calendar_conflicts : raises
```

### How the four central concepts relate (and stay separate)

- **Learning plan → enrollment:** optional link (`enrollments.learning_plan_id`). A plan's estimated duration and sessions are never copied into the subscription or schedule. One plan can guide several enrollments (for example grammar plus conversation).
- **Enrollment → subscription:** an enrollment has one *current* subscription term and older terms for history (`effective_from`/`effective_to`, no overlap allowed). Price changes add a term.
- **Subscription → billing period → payment:** the subscription says what was agreed; each billing period freezes what is owed for one month; payments only ever reference a billing period. Balances are always `amount_due + adjustments − sum(non-voided payments)`, computed in a database view.
- **Enrollment → session:** individual sessions point at the enrollment. Group sessions point at the **group**, and `session_participants` creates one row per member's enrollment. So "one enrollment has many sessions" holds for both, through `session_participants`, and there is still only one group session and one calendar event.

### Schema (key columns)

Conventions on every table: `id uuid primary key default gen_random_uuid()`, `created_at`, `updated_at timestamptz`, `created_by uuid` references staff. Text columns are UTF-8 `text`. Enums use Postgres enum types with English internal values (translated only in the UI).

**staff_profiles**: `id` (= auth.users.id), `full_name`, `role` (owner, admin, teacher), `locale` (ar, en), `is_active`.

**students**: `full_name`, `phone`, `email`, `date_of_birth`, `gender`, `address`, `school_grade` (7 to 12, nullable), `registration_date`, `status` (prospect, assessed, active, inactive, archived), `social_handle`, `notes`, `archived_at`. Check: at least one of `phone`, `social_handle`, or a linked contact (enforced in the service layer, since it spans tables). Index on lower(name), phone.

**contacts**: `full_name`, `phone`, `email`, `social_handle`, `notes`, `archived_at`.

**student_contacts**: `student_id`, `contact_id`, `relationship` (father, mother, guardian, sibling, self, other), `is_primary`. Unique (student_id, contact_id). Partial unique index: one primary per student.

**assessments**: `student_id`, `assessed_on date`, `kind` (initial, follow_up), `cefr_level` (A1…C2), `target_cefr_level`, `strengths`, `weaknesses`, `improvement_areas`, `goals`, `recommendations`, `notes`, `session_id` (nullable, if booked as a session), `archived_at`. Index (student_id, assessed_on desc). View `student_current_level` = latest non-archived assessment per student.

**learning_plans**: `student_id`, `assessment_id` (nullable), `current_cefr_level`, `target_cefr_level`, `objectives`, `focus_skills text[]`, `weaknesses`, `recommended_category_id`, `estimated_weeks`, `estimated_sessions`, `sessions_per_week`, `status` (draft, active, completed, superseded, cancelled), `notes`, `archived_at`. Checks: estimates ≥ 0.

**course_categories**: `code` (stable, unique), `name_en`, `name_ar`, `sort_order`, `is_active`. Seeded with Conversation, Grammar, Business English, IELTS/TOEFL, School English, Other. Never hard-deleted once referenced.

**enrollments**: `student_id`, `category_id`, `delivery_type` (individual, group), `learning_plan_id`, `enrolled_on`, `starts_on`, `ends_on`, `status` (pending, active, paused, completed, withdrawn), `default_duration_minutes`, `notes`, `archived_at`. Check `ends_on >= starts_on`.

**groups**: `code` (unique, e.g. GRP-2027-01), `name`, `category_id`, `cefr_level`, `objectives`, `status` (forming, active, closed), `created_on`, `notes`, `archived_at`.

**group_memberships**: `group_id`, `enrollment_id`, `joined_on`, `left_on`, `leave_reason`. Exclusion constraint: an enrollment cannot have overlapping memberships. Trigger check: enrollment must be `delivery_type = group`. Category mismatch is a warning in the service, not a hard block.

**subscriptions**: `enrollment_id`, `pricing_model` (fixed_monthly, per_session_quantity, negotiated, custom), `monthly_amount_minor bigint`, `currency char(3) default 'ILS'`, `expected_sessions_per_cycle`, `billing_cycle` (monthly; enum leaves room for others), `billing_day smallint 1..28`, `effective_from`, `effective_to`, `status` (active, paused, cancelled, expired), `pricing_notes`, `renewal_notes`. Exclusion constraint: no two overlapping active terms per enrollment. Checks: amount ≥ 0. `next_billing_date` is computed, not stored.

**billing_periods**: `subscription_id`, `enrollment_id` (denormalized for fast statements; trigger keeps it consistent), `period_start`, `period_end`, `due_date`, `amount_due_minor` (frozen copy at generation), `currency`, `status_override` (only "waived", with reason), `voided_at`, `void_reason`. Unique (subscription_id, period_start) prevents double billing.

**billing_adjustments**: `billing_period_id`, `amount_minor` (negative = discount/credit), `reason` (required), `voided_at`.

**payment_methods**: `code`, `name_en`, `name_ar`, `is_active`. Seeded: cash, bank_transfer, visa, other.

**payments**: `billing_period_id`, `student_id` and `enrollment_id` (denormalized, consistency enforced by trigger), `amount_minor > 0`, `currency`, `paid_on`, `payment_method_id`, `reference`, `notes`, `idempotency_key` (unique), `voided_at`, `void_reason`, `voided_by`. No delete permission for any role.

**View `billing_period_balances`**: due + adjustments, paid, remaining, derived status (paid / partial / pending / overdue / waived). Further views roll this up per enrollment and per student. Nothing stores a balance.

**recurring_schedules**: `enrollment_id` xor `group_id` (check exactly one), `weekday` (0 to 6), `start_time time` (local), `duration_minutes`, `time_zone` (IANA), `effective_from`, `effective_until`, `location`, `meeting_url`. One row per weekly slot ("Sun and Wed at 5 PM" = two rows), which makes "change only Wednesdays" simple.

**sessions**: exactly one owner, enforced by a check: `enrollment_id` (individual), `group_id` (group), or `student_id` (assessment). `recurring_schedule_id` + `occurrence_date` (unique together, so regeneration can never create duplicates), `session_type` (lesson, assessment, makeup), `title`, `starts_at`, `ends_at timestamptz`, `time_zone`, `location`, `meeting_url`, `status`, `status_reason`, `is_exception` (true when edited away from its rule), `previous_starts_at` (last reschedule), `teacher_id`, `notes`. Index (starts_at), (status, starts_at). Duration is computed from start/end.

**session_participants** (attendance): `session_id`, `enrollment_id` (null for assessment sessions, which use the session's student), `attendance` (pending, present, late, absent, excused), `attendance_note`. Unique (session_id, enrollment_id).

**session_progress**: `session_participant_id` (unique), `topics_covered`, `skills_practiced text[]`, `performance`, `improvements`, `difficulties`, `next_objectives`, `teacher_notes`, `rating smallint 1..5`.

**homework**: `session_participant_id` (assigned in), `enrollment_id`, `description`, `due_on`, `status` (assigned, submitted, reviewed, skipped), `feedback`, `reviewed_in_session_id`.

**google_calendar_connections**: `staff_id`, `google_account_email`, `calendar_id` (target calendar), `busy_calendar_ids text[]`, `encrypted_refresh_token`, `scopes`, `sync_token`, `channel_id`, `channel_resource_id`, `channel_token_hash`, `channel_expires_at`, `last_full_sync_at`, `last_incremental_sync_at`, `status` (active, needs_reauth, disconnected). Readable only by the server's service role.

**calendar_event_mappings**: `session_id` (unique), `connection_id`, `google_event_id` (unique per connection), `google_etag`, `last_pushed_hash`, `last_pushed_at`, `last_pulled_updated_at`, `sync_state` (pending, synced, error, conflict, unlinked).

**calendar_sync_jobs** (outbox): `connection_id`, `session_id`, `operation` (upsert, cancel), `payload_hash`, `status` (queued, running, done, failed, dead), `attempts`, `next_attempt_at`, `last_error`. Partial unique index: at most one queued job per session (new changes collapse into it).

**calendar_sync_log**: `connection_id`, `direction` (push, pull, reconcile), `event_id`, `session_id`, `outcome`, `detail jsonb`, `created_at`. Retained 90 days.

**calendar_conflicts**: `mapping_id` or `google_event_id`, `kind` (both_changed, deleted_completed_session, unlinked_event, locked_session_changed), `app_snapshot jsonb`, `google_snapshot jsonb`, `resolution`, `resolved_at`.

**audit_logs**: `table_name`, `row_id`, `action` (insert, update, archive, void, delete), `actor_id`, `before jsonb`, `after jsonb`, `at`. Written by a generic trigger on business tables. Append-only.

**app_settings**: single row: `time_zone`, `default_currency`, `default_session_minutes`, `session_generation_weeks`, `overdue_grace_days`.

### Deletion policy

| Data | Policy |
|---|---|
| Students, contacts, enrollments, groups, plans, assessments | Soft delete via `archived_at`; hidden by default, restorable. Hard delete only for records created by mistake with no dependants |
| Categories, payment methods | Deactivate (`is_active = false`); never deleted once used |
| Sessions | Never deleted; cancelled instead. Future generated sessions removed by a schedule change are cancelled with reason "schedule changed" |
| Payments, billing periods, adjustments | Never deleted or edited after save, except notes; corrected by voiding with a reason and re-entering |
| Group memberships, subscriptions | Closed with an end date; never deleted |
| Audit logs | Append-only |
| Foreign keys | `ON DELETE RESTRICT` by default, so history cannot be orphaned; `CASCADE` only for pure child rows such as `student_contacts` |

## 1.7 Technical architecture

```
Browser (React Server Components + small client islands)
   │  forms (React Hook Form + Zod)  ──►  Server Actions
   ▼
Next.js on Vercel
   ├─ app/ pages and layouts (RSC, read via queries)
   ├─ features/*/actions.ts   validate input, check session/role
   ├─ server/services/*       business rules (billing, scheduling, enrollment)
   ├─ server/repositories/*   SQL via Supabase server client (user JWT → RLS applies)
   ├─ server/integrations/google-calendar   OAuth, push, pull, reconcile
   └─ app/api/*               OAuth callback, Google webhook, job endpoints
   ▼
Supabase
   ├─ Postgres: tables, constraints, views, triggers (audit, consistency), RPC for multi-row transactions
   ├─ Auth: Mohammed's account; signups disabled
   ├─ Vault / pgcrypto: encryption for Google refresh token
   └─ pg_cron (+ pg_net): calls job endpoints every minute / hourly / nightly
   ▼
Google Calendar API (OAuth 2.0, events, watch channels)
```

Key decisions:

- **Data access:** Supabase JS client on the server only, using the logged-in user's session so Row Level Security applies to normal operations. The service-role key is used only by background jobs and the webhook, and only in server code. Types generated from the database. Multi-row operations that must be atomic (generate billing period, record payment, regenerate sessions) run as Postgres functions called through RPC.
- **Authorization:** RLS policy on every table allows access only to an active `staff_profiles` row; `role` checks in services prepare for future teachers (for example, a teacher sees only their sessions). Middleware redirects unauthenticated requests; every server action re-checks the session.
- **Validation:** one Zod schema per form, shared by client form and server action; the database constraints are the last line of defence.
- **Money:** integers in agorot end to end; a small `Money` utility formats per locale; no floats anywhere.
- **Time:** `timestamptz` for instants, local `time` + IANA zone for recurring rules; `date-fns-tz` (or Temporal polyfill) for conversion; tests cover DST transitions.
- **i18n:** `next-intl` with `[locale]` routes, `dir` on `<html>`, Tailwind logical utilities (`ms-`, `pe-`, `start-`) so layouts mirror automatically, `dir="auto"` on user-entered text so mixed Arabic/English renders correctly. Fonts: an Arabic-capable family such as IBM Plex Sans Arabic paired with a Latin family.
- **UI:** shadcn/ui + Radix, Lucide icons, TanStack Table for lists, FullCalendar (RTL-capable, standard plugins are MIT) for calendar views.
- **Background jobs:** a tiny outbox worker endpoint triggered every minute by Supabase `pg_cron` and also kicked immediately after a save, so sync feels instant but survives failures. Jobs: calendar push, incremental pull, channel renewal, nightly reconciliation, monthly billing period generation, rolling session generation, subscription expiry.
- **Observability:** sync log and conflict screens in Settings; server errors to Vercel logs (Sentry optional).

## 1.8 Google Calendar integration architecture (for approval, not implemented)

### Goals

Exactly one Google event per app session, changes flow both ways within about a minute, nothing is lost if notifications are missed, and no edit ping-pongs forever.

### Ownership model

- The **app is the source of truth** for who, what, billing and status. **Both sides may change the time** of a session.
- Events go into a **dedicated "Classes" calendar** owned by Mohammed's Google account (question 18). The app only manages events it created there. Mohammed's main calendar is read only for busy-time conflict warnings.

### Event design

- **One Google event per session, no Google recurrence rules.** The app expands recurring schedules into individual sessions (8-week rolling window) and creates individual events. This keeps a 1:1 mapping, makes "edit one occurrence" trivial, and avoids the hardest part of the Calendar API (recurring-instance exceptions). Trade-off: in Google, "this and following" edits are not available for these events; Mohammed makes series changes in the app. *Needs confirmation.*
- **Deterministic event IDs.** The Calendar API lets the client choose the event ID. The app derives it from the session UUID (base32hex encoded). Retrying a create can therefore never make a second event: Google returns "already exists" and the app links to it. This is the main duplicate-prevention guarantee.
- The session UUID is also stored in the event's private extended properties as a second key.
- Event content: title like "English: Sample Learner 1 (Conversation)" or the group name; time; location or meeting link; a short description with a deep link to the session in the app. **No assessment or progress notes, no phone numbers.** No attendees (question 19).
- Times are sent with explicit IANA time zone.

### App → Google (push)

1. A session change commits in the database **together with** an outbox row (`calendar_sync_jobs`) in the same transaction. If Google is down, the change is not lost.
2. The worker picks queued jobs, builds the event, computes a content hash, and skips the call if the hash equals the last pushed hash.
3. It calls insert (first time) or patch (later), using the stored ETag so Google rejects the write if the event changed since the app last saw it. That rejection is the signal for a two-sided conflict (rules below).
4. Cancelling a session deletes the Google event (it disappears from his calendar; the app keeps the session as cancelled). Rescheduling moves the event. *(Decided, D7.)*
5. Failures retry with exponential backoff (1 min, 5, 15, 60, then hourly up to 24 h), then become "dead" and show on the dashboard. Rate-limit and 5xx errors retry; 401 marks the connection "needs re-authorization".

### Google → App (pull)

1. On connect, the app does a full sync of the dedicated calendar, saves the returned **sync token**, and opens a **watch channel** (push notifications) pointing at `/api/google/calendar/webhook` with a secret channel token.
2. Google notifications only say "something changed" and carry no event data. The webhook verifies the channel ID and token, records the ping, and enqueues an incremental pull. Duplicate or out-of-order pings are harmless because the pull is idempotent.
3. The incremental pull lists events changed since the sync token and stores the new token. If Google answers **410 Gone** (token expired), the app discards the token, performs a full sync of the active window, and reconciles.
4. For each changed event: match by event ID (or extended property) to a mapping. **Echo suppression:** if the event's content hash equals the app's last pushed hash, it is the app's own write coming back and is ignored. This is what prevents infinite loops.
5. Channels expire, so a job renews each channel before expiry. Because push is not guaranteed, an incremental pull also runs every 10 to 15 minutes anyway, and a **nightly reconciliation** compares all sessions and events in the next 8 weeks plus the past 7 days and repairs any drift.

### Conflict-resolution rules (final set, reviewed against D7 to D10)

All ten rules are kept. Changes from the first draft: R2 no longer accepts location edits from Google (one simple rule: the app owns everything except time), and R11 was added to record D7. None of the rules touch money: a cancelled session never changes a bill on its own (D10).

| # | Situation | Proposed behaviour |
|---|---|---|
| R1 | Time or date changed in Google, app unchanged | Apply to the session. Session is marked as an exception to its weekly rule; old time kept in history. Conflict check runs; overlaps are flagged, not blocked |
| R2 | Title, description, colour or location changed in Google | App owns content: app values are written back on the next push |
| R3 | Event deleted or cancelled in Google, session is in the future | Session becomes **Cancelled** (reason "cancelled in Google Calendar") and appears in the review list. Never hard-deleted |
| R4 | Event deleted in Google, session already completed or attendance recorded | Session is not changed; mapping marked unlinked; a conflict item is raised. History is protected |
| R5 | Any Google change to a session in the past with attendance/progress recorded | Ignored for the session (locked) and raised as a conflict item |
| R6 | Both sides changed the same session before sync (detected by ETag mismatch) | **The app's version wins** and is pushed; Google's version is saved in the conflict item so Mohammed can apply it with one click. *Alternative: most recent edit wins.* |
| R7 | New event created by hand in the "Classes" calendar | Not imported automatically; listed under "Unlinked events" for Mohammed to link to a student, group or assessment, or to ignore |
| R8 | Event moved to another calendar or the dedicated calendar deleted | Treated as deletion (R3/R4) and the connection shows a warning |
| R9 | Google connection lost (token revoked or expired) | App keeps working; changes queue in the outbox; banner asks Mohammed to reconnect; queued changes push after reconnection |
| R10 | Recurring schedule changed in the app | Future unmodified sessions are regenerated; future sessions already edited individually are left alone and listed for review; past sessions never change |
| R11 | Session cancelled or rescheduled in the app | Cancel deletes the Google event; reschedule moves it. If the event was already deleted in Google, the delete is treated as done (no error) |

### Security

- OAuth authorization code flow handled entirely on the server; `state` parameter checked; offline access for a refresh token.
- Refresh token encrypted with a key held in an environment variable (or Supabase Vault); access tokens kept in memory only.
- Minimum scopes: calendar events read/write and calendar list read (for creating the dedicated calendar and reading busy times). Exact scopes finalized in Phase 4 after checking Google's current scope list.
- Webhook endpoint rejects any request whose channel ID and token do not match a stored connection.
- Google app verification required before production (question 31).

### Definition of done for calendar sync (Phase 4)

Not "done" until all of these pass in automated tests against a mocked Google API and manually against a real test calendar: create, edit, reschedule, cancel from app; move and delete from Google; duplicate notifications; out-of-order notifications; network failure and retry; expired sync token (410); expired channel; revoked token; echo suppression; DST transition week.

## 1.9 Main technical risks

| Risk | Impact | Mitigation |
|---|---|---|
| Google OAuth app unverified: refresh tokens expire after 7 days in Testing mode | Sync silently stops weekly | Start verification early in Phase 4; reconnect banner; outbox keeps changes |
| Missed push notifications | Drift between app and calendar | Periodic incremental pull + nightly reconciliation |
| Sync loops and duplicates | Event spam, data corruption | Deterministic event IDs, content-hash echo suppression, ETag conditional writes, single queued job per session |
| Time zone / DST (Asia/Hebron vs Asia/Jerusalem) | Lessons off by an hour around DST | Local time + IANA zone for rules, explicit zone on events, DST tests |
| Billing rules still undefined (questions 1 to 7) | Rework of Phase 5 | Answers before Phase 5; model supports manual adjustments meanwhile |
| Hosting limits on scheduled jobs | Delayed sync | Supabase pg_cron rather than Vercel Hobby cron |
| RTL edge cases in third-party components (calendar, tables, charts) | Broken layouts in Arabic | Pick RTL-capable libraries, test Arabic early in Phase 2 |
| Scope growth | Delays | Phase gates with approval at each step |

## 1.10 Development roadmap (Phases 2 to 8)

Each phase ends with a demo and Mohammed's approval before the next starts.

| Phase | Delivers | Exit criteria |
|---|---|---|
| **2. Foundation** | Repo, Next.js + TypeScript + Tailwind + shadcn setup, design tokens, sidebar/header layout, Arabic/English with RTL/LTR switching, Supabase project, Auth (login, protected routes, no signup), all base migrations with RLS, audit triggers, settings table, CI (lint, type check, tests), dev seed data | Mohammed can log in, switch language, and navigate empty pages; migrations apply cleanly from zero |
| **3. Core business** | Students and contacts, assessments with history and comparison, learning plans, categories, enrollments, groups with memberships and suggestions, optional CSV import | Full W1 workflow up to enrollment works with real data |
| **4. Sessions and calendar** | Recurring schedules, session generation, one-off sessions, conflict checks, calendar/list/day/week views, attendance, Google OAuth, push, pull, reconciliation, conflict inbox | All sync tests in 1.8 pass; one week of real use with no drift |
| **5. Financial** | Subscriptions with price terms, billing period generation, adjustments, payments with void, computed balances and statuses, student statements | Statement totals match hand calculations for test scenarios; no editable balances |
| **6. Learning progress** | Per-student session progress, homework lifecycle, progress timeline, assessment comparison on profile | Group session allows distinct notes per member |
| **7. Dashboard and reports** | Dashboard sections from live data, reminders, reports with date filters, CSV/Excel export | Every number traceable to a query; no demo values |
| **8. Production readiness** | Unit, integration and end-to-end tests of critical flows, accessibility and RTL pass, security review, backups, Google verification, deployment guide, environment variable documentation, go-live checklist | All Section 16 Phase 8 checks pass on production |

## 1.11 Assumptions made in this plan

These are my choices where the brief is silent. Each is reversible and listed so Mohammed can object:

1. Money stored in agorot (integer), currency ILS.
2. Current CEFR level = latest assessment.
3. Group membership is tied to an enrollment, not directly to the student.
4. Each group member has an individual subscription and price.
5. Sessions are generated 8 weeks ahead.
6. One Google event per session (no Google recurrence).
7. Dedicated "Classes" Google calendar.
8. Cancelled sessions are removed from Google Calendar but kept in the app.
9. No invitations sent to students.
10. Business time zone `Asia/Hebron`.
11. Supabase Auth with signups disabled; Mohammed is the owner role.
12. Supabase pg_cron drives background jobs.

---

**Status: ready for review. Awaiting answers to the open questions in 0.4, approval of the conflict rules in 1.8, and approval to proceed to Phase 2. No application code has been written.**
