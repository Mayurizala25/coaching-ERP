# Coaching Institute ERP

Single-institute ERP with a public website, responsive role-based web portals, and a React Native + Expo mobile app, using Supabase as the shared backend.

## Source of truth

The [master plan](Coaching_Institute_ERP_10_Day_Master_Plan.md) contains the complete approved scope, architecture, requirements, route proposals, roadmap, and acceptance criteria. Record unresolved decisions in [docs/DECISIONS_LOG.md](docs/DECISIONS_LOG.md); do not silently change scope.

## Current status

The Day 0 gate was approved; D0-14 was explicitly deferred. Day 2 local Supabase configuration is linked to the existing `coaching-ERP` project. Day 2 is a PARTIAL PASS for local drafts, not full Supabase integration or production readiness: all five migrations and synthetic role, account-state, and Storage denial checks passed on disposable PostgreSQL 16. Public signup remains disabled. Nothing has been applied remotely.

Do not use the drafts with real data yet. Invitation delivery and app session handling are not implemented; Parent OTP/provisioning remains open. RLS blocks protected data for invited or suspended accounts, but suspension does not revoke the Auth session itself. The receipts bucket is private and client-inaccessible until the receipt generation and path/ownership workflows are approved. Learner course/batch and Live Classes access and anonymous inquiry submission remain default-deny pending approved workflows. Enrollment lifecycle and attendance-at-session membership are not modeled; teacher assignments lack a revocation lifecycle. Supabase-project integration tests, remote Auth settings, and staging remain open. The environment examples contain placeholders, and `.gitignore` excludes local environment files; this workspace has no Git repository, so committed-secret history was not verified. See [`.env.example`](.env.example) for client-safe placeholders.

## Local frontend setup

Run commands from the workspace root with Node.js and pnpm 12.25.1 installed:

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
```

The Expo app has native Admin, Teacher, and Student demo portals. It reuses
shared domain rules and stores demo data locally on the device using Expo
SQLite; the Teacher timetable is read-only and shows existing assigned-batch
sessions. Website browser `localStorage` and Expo device SQLite do not sync.
Website authentication can use Supabase Auth or development-only local demo
accounts. Expo Go uses the same development-only local demo email/password
pairs and routes each account to its matching role. It does not authenticate
Supabase accounts. Expo stores only the local role and email session in
SecureStore, never the password.

Copy [apps/web/.env.example](apps/web/.env.example) to
`apps/web/.env.local` when configuring the website. For Expo Go, copy the
three development demo email/password values from `apps/web/.env.local` into
`apps/mobile/.env`, renaming each `NEXT_PUBLIC_DEMO_` prefix to
`EXPO_PUBLIC_DEMO_`. Expo embeds these development credentials in its bundle,
so use demo-only passwords, never real account credentials. Expo does not need
Supabase URL or key settings for sign-in. Never put a `service_role` key in
source or environment examples.

The login-only database setup is defined in
[20261206190331_login_only_supabase_auth.sql](supabase/migrations/20261206190331_login_only_supabase_auth.sql).
It creates the Auth profile/role foundation, RLS read policies, and trusted
account-provisioning functions; it does not create accounts or ERP tables.
For a fresh project, create the initial Auth user through trusted project
administration, verify its user UUID, then call
`public.bootstrap_first_admin('<auth-user-uuid>'::uuid)` in the SQL Editor as
`postgres`. The function requires a confirmed Auth user with an invited
profile, activates only that profile, can succeed once, and is not executable
by client roles. Thereafter an active Admin can provision Teacher and Student
roles. Review the SQL before applying it.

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
