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

The Expo app includes the Admin and Teacher local demo portals. It reuses
shared domain rules and stores demo data locally on the device using Expo
SQLite; the Teacher timetable is read-only and shows existing assigned-batch
sessions. Authentication is shared through the configured Supabase project;
ERP demo data remains local in browser localStorage and device SQLite and does
not synchronize. Website and Expo use Supabase Auth with role routing from the
authenticated user's active `profiles` and `user_roles` rows. The role is
verified from those rows under RLS, not user-editable metadata. Expo persists
its Supabase session in SecureStore.

Copy [apps/web/.env.example](apps/web/.env.example) to
`apps/web/.env.local` and [apps/mobile/.env.example](apps/mobile/.env.example)
to `apps/mobile/.env`. Set the project publishable/anon key. The three
provisioned demo account emails are shared by Website and Expo in
`packages/shared/src/demo-account-emails.ts`. Never put passwords or a `service_role` key in source or
environment examples. Demo account passwords are managed in Supabase Auth;
the login cards only prefill account emails. The accounts and their active
role rows must already be provisioned by a trusted administrator; the apps
do not create accounts or connect ERP records to Supabase.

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
and Expo uses on-device SQLite. These stores are separate and do not sync.
Ordinary record workflows use the local stores, but sign-in still requires an
authorized account in the configured Supabase Auth project; offline login or
local account provisioning is not implemented.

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
