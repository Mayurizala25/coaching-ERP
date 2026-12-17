# Coaching Institute ERP

Single-institute ERP with a public website, responsive role-based web portals, and a React Native + Expo mobile app, using Supabase as the shared backend.

## Source of truth

The [master plan](Coaching_Institute_ERP_10_Day_Master_Plan.md) contains the complete approved scope, architecture, requirements, route proposals, roadmap, and acceptance criteria. Record unresolved decisions in [docs/DECISIONS_LOG.md](docs/DECISIONS_LOG.md); do not silently change scope.

## Current status

The Day 0 gate was approved; D0-14 was explicitly deferred. Supabase work in this checkout is local preparation only; nothing has been applied remotely. Earlier documentation described five migrations and disposable-database checks, but those migration files are absent here. The login/role foundation migration has been restored and validated against a disposable local PostgreSQL database with stubbed Supabase Auth objects; it has not been applied to a Supabase project.

Do not use this preparation with real data yet. Supabase Auth and role checks are available for institute accounts, but business records remain local on each platform and Supabase-authenticated sessions are blocked from local demo records. Invitation delivery, additional role provisioning, Parent OTP/provisioning, operational ERP tables, business-data RLS, and remote configuration remain open. The `.env` examples contain placeholders; committed-secret history has not been audited. See [`.env.example`](.env.example) for client-safe placeholders.

## Local frontend setup

Run commands from the workspace root with Node.js 24 and pnpm 11.29.0 installed:

```powershell
pnpm install --frozen-lockfile
pnpm dev:web
pnpm dev:mobile
```

Run web and mobile in separate terminals. The web app is available at `http://localhost:3000`; Expo prints a QR code for Expo Go or a configured emulator.

```powershell
pnpm lint
pnpm typecheck
pnpm build:web
pnpm test:shared
pnpm test:e2e
pnpm test:e2e:report
```

The Expo app has native Admin, Teacher, and Student demo portals. It reuses
shared domain rules and stores demo data locally on the device using Expo
SQLite; the Teacher timetable is read-only and shows existing assigned-batch
sessions. Website browser `localStorage` and Expo device SQLite do not sync.
Website authentication can use Supabase Auth or development-only local demo
accounts. Expo Go keeps demo sign-in local-only and supports Supabase Auth for
institute accounts when configured. Supabase sessions use SecureStore and
roles/account state are verified from the database. Because operational ERP
tables and approved data mappings are not implemented, Supabase-authenticated
sessions cannot open local demo records. Do not use this build with real
institute records.

Copy [apps/web/.env.example](apps/web/.env.example) to
`apps/web/.env.local` when configuring the website. For Expo Go, copy the
three development demo email/password values from `apps/web/.env.local` into
`apps/mobile/.env`, renaming each `NEXT_PUBLIC_DEMO_` prefix to
`EXPO_PUBLIC_DEMO_`. Expo embeds these development credentials in its bundle,
so use demo-only passwords, never real account credentials. To enable
institute-account sign-in, set `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_ANON_KEY` from the same isolated non-production
Supabase project used by the Website. These are client settings; never put a
`service_role` key in source or environment examples.

The local login/role foundation migration is defined in
[20261206190331_login_only_supabase_auth.sql](supabase/migrations/20261206190331_login_only_supabase_auth.sql).
It creates `profiles` and `user_roles`, enables default-deny RLS with
self/active-Admin read policies, and adds a one-time trusted first-Admin
bootstrap function. The migration was applied to disposable local PostgreSQL
with stubbed Auth objects and checked for self/active-Admin RLS scope,
suspended-Admin restrictions, and default-deny grants. This is not Supabase
integration validation: it has not been applied to a Supabase project. For a
fresh isolated project, create and confirm the initial Auth user through trusted
project administration, allow its invited profile to be created, review the SQL, then call
`public.bootstrap_first_admin('<auth-user-uuid>'::uuid)` in the SQL Editor as
`postgres`. The function is not executable by client roles. Additional role
provisioning, invitation delivery, operational ERP tables, and business-data
RLS policies are not implemented; until approved, those records remain local
and default-deny.

The previous repository documentation described five migrations, but none
were present in this checkout. Only the login/role foundation is now present;
do not infer that the other domain migrations or their earlier test results
are available.

Run `pnpm dev:mobile` and scan the Expo QR code with Expo Go on a device on
the same network; keep the terminal running while testing. This is a local
preview, not production ERP data integration.

## Local demo data and notifications

Business records remain device-local: the Website uses browser `localStorage`
and Expo uses on-device SQLite. These stores are separate and do not sync. Expo
local demo sign-in works without a network connection; it does not provision
accounts or authenticate real Supabase users.

Admin notification tools create and preview DEMO-only local drafts. Fee
reminder candidates are limited to existing `unpaid` fee records; no due-date
or partial-balance rule is inferred. Attendance drafts are manual previews of
existing linked marks, not automatic triggers. Student in-app result updates
are based on published results. Parent eligibility/consent, approved wording,
fee rules, and WhatsApp provider configuration remain open; no external
message is sent and no genuine provider delivery status is tracked.

There is no approved backup/restore/reset workflow for local data. Do not clear
browser storage or the Expo SQLite database as a reset; data recovery and
disposable test-data procedures require an explicit approved workflow.

The shared-domain unit suite is run with `pnpm test:shared`. The browser
workflow suite is run with `pnpm test:e2e`; its HTML report is generated at
`playwright-report/index.html` and can be reopened with
`pnpm test:e2e:report`. Playwright tests must use fresh isolated browser
contexts and fictional demo records only.
