# ADR 0001: Foundation choices (Phase 2)

Date: 2026-12-21. Status: accepted.

1. **Next.js 16 with Cache Components off.** Every page is private and per-request (behind login), so a prerendered static shell gives no benefit and would force every session read behind `<Suspense>`. Can be revisited later.
2. **Language from a cookie, not the URL.** The plan sketched `/[locale]/` routes. For a private back-office, URLs do not need to be shareable per language, so the locale lives in the `NEXT_LOCALE` cookie and on the staff profile. `<html lang dir>` switches between `ar`/`rtl` and `en`/`ltr`. Western digits are forced in Arabic (`ar-u-nu-latn`, decision D3).
3. **Proxy (formerly middleware) only refreshes the session and redirects signed-out visitors.** Authorization (is this user active staff?) is checked again on the server in every protected layout, page and action (`requireStaff()`), and enforced by Row Level Security in the database.
4. **`private.is_staff()`** lives outside the API-exposed schema so it cannot be called through `/rest/v1/rpc`.
5. **shadcn/ui components copied from the upstream registry** (Radix base) and converted to logical CSS properties (`ms-`, `pe-`, `start-`) so they mirror in RTL. The sidebar opens on the right in Arabic.
6. **Sign-up is disabled.** Accounts are created by invitation from the Supabase dashboard; a `staff_profiles` row is what grants access.
7. **Free-tier backups** via a weekly GitHub Actions `pg_dump` (needs the `SUPABASE_DB_URL` secret).
