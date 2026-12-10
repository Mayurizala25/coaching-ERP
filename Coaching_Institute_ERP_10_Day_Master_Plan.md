# Coaching Institute ERP --- A--Z 10-Day Master Execution Plan

**Document purpose:** This is the single working roadmap for planning,
building, testing and staging the complete Coaching Institute ERP. Work
through it in order, one day at a time. Do not skip approval gates.

**Project delivery approach:** An aggressive 10-day implementation
sprint for a working end-to-end MVP and staging demonstration. It is not
a promise that every advanced feature will be production-hardened in ten
calendar days. The full agreed scope is substantial; if testing or
integration gates fail, extend the schedule rather than ship broken
software.

------------------------------------------------------------------------

## 1. Project vision and delivery target

Build one Coaching Institute ERP product consisting of:

1.  **Public website** --- institute-facing information pages, course
    information and contact/inquiry entry points.
2.  **Responsive web application** --- role-based portals for Admin,
    Teacher, Student and Parent.
3.  **Mobile application** --- React Native + Expo, using the same
    Supabase project and shared business rules.
4.  **One backend and database** --- Supabase PostgreSQL, Auth, Storage,
    Row Level Security (RLS), and Edge Functions where server-side logic
    is required.

The web and mobile applications must not create separate databases or
duplicate business logic. Supabase is the shared backend.

### Ten-day MVP outcome

By the end of the sprint, the target is:

-   A working public website and responsive web application.
-   Admin, Teacher, Student and Parent login/role routing.
-   The agreed portal page inventory represented in navigation and
    implemented to the agreed MVP depth.
-   Core institute workflows connected to Supabase.
-   Expo mobile app running in Expo Go for development preview and
    testing.
-   Basic automated tests, security/RLS checks, staging deployment and
    handover documentation.

**Scope control:** "Page exists" is not the same as "feature is
complete." Each page must have a defined workflow, permissions,
validation, loading/error/empty states and acceptance tests. The MVP
includes fee records, payment status tracking and receipt generation;
approved fee defaults are recorded in D0-05, with remaining production
details OPEN. Online payment gateway integration and automatic settlement
are deferred to a later phase. MVP Live Classes
include scheduling, session details and external joining links; built-in
video calling and live streaming are deferred to a later phase. Other
advanced features such as complex analytics, bulk messaging, certificates
and multi-institute billing may require a later release unless separately
approved.

------------------------------------------------------------------------

## 2. Technology decisions

  -----------------------------------------------------------------------
  Layer                   Selected technology     Purpose
  ----------------------- ----------------------- -----------------------
  Main language           TypeScript              Shared language across
                                                  web, API logic and
                                                  mobile

  Public website          Next.js + React         SEO-friendly institute
                                                  website

  Web app                 Next.js + React         Responsive Admin,
                                                  Teacher, Student and
                                                  Parent portals

  Styling                 Tailwind CSS            Consistent responsive
                                                  styling

  UI components           Accessible reusable     Shared buttons, forms,
                          component system        tables, dialogs,
                                                  navigation

  Mobile app              React Native + Expo +   iOS/Android application
                          TypeScript              

  Mobile navigation       Expo Router             File-based mobile
                                                  navigation

  Backend platform        Supabase                Managed backend
                                                  platform

  Database                Supabase PostgreSQL     Shared relational
                                                  database

  Authentication          Supabase Auth           Login, sessions and
                                                  supported OTP flows

  Authorization           PostgreSQL RLS +        Enforce access at the
                          application role checks data layer and UI

  File storage            Supabase Storage        Private study
                                                  materials, documents
                                                  and uploads

  Server-side operations  Supabase Edge Functions Trusted operations,
                          when needed             webhooks and privileged
                                                  workflows

  Database client         Supabase JavaScript     Web and mobile
                          client                  database/auth access

  Validation              Zod or an agreed shared Validate inputs and
                          validation library      data contracts

  Forms                   React Hook Form + Zod   Reliable form handling
                          (web, where             
                          appropriate)            

  Testing                 Vitest/Jest +           Unit, integration and
                          Playwright              browser tests

  Mobile testing          Expo development        Mobile preview and
                          build/Expo Go where     functional checks
                          supported               

  Version control         Git + GitHub            History, branches,
                                                  reviews and rollback

  Package manager         pnpm for web workspace; Dependency management
                          Expo-compatible setup   

  Hosting                 Next.js-compatible      Staging web deployment
                          cloud host + Supabase   and backend
  -----------------------------------------------------------------------

### Important platform notes

-   **Supabase is the backend** for this plan. Do not add a separate
    NestJS backend unless a documented requirement cannot safely be
    handled by Supabase and the team explicitly approves the additional
    service.
-   Supabase client keys intended for browser/mobile use are not
    secrets. Never expose the Supabase `service_role` key in web or
    mobile code.
-   RLS policies must be designed and tested before real institute data
    is used.
-   Expo Go is a development preview environment, not the final
    production distribution method. Some native integrations require an
    Expo development build. Production distribution will use suitable
    Android/iOS builds and store processes.
-   The public website and authenticated web app can live in one Next.js
    application with clearly separated route groups, layouts and access
    rules.

------------------------------------------------------------------------

## 3. Design and project references

Use these as the visual and functional references. Treat the approved
Figma design as the primary design source when available. For the Admin
Dashboard layout specifically, use the user-provided Edusyn dashboard
screenshot (2026-12-03) as the primary visual reference.

-   **Figma prototype:** https://glue-tech-57689301.figma.site/
-   **Admin visual reference:**
    https://demo.coaching.edusyn.online/dashboard

Do not assume that every page or interaction is present in these
references. During Day 0, map each approved screen to a route and record
any missing screen, field or workflow as an open decision. Do not copy
assets or code from a reference unless permitted.

### Day 0 reference review

- The user provided an authenticated Admin dashboard screenshot on
  2026-12-03 and approved it as the primary visual reference for the
  Admin dashboard layout. It is not a complete portal specification.
- The Figma prototype did not render in the Day 0 review environment.
  Its accessibility and any design details available only there remain
  OPEN. Request an accessible link or export before implementing
  Figma-dependent layouts. Do not infer unseen content or copy assets.
- Follow-up, 2026-12-04: the Figma Make site now renders. Teacher Workflow 1
  audited its 17 Teacher destinations and recorded the visual system,
  observed screens, permission boundaries, data gaps, and prototype-only
  interactions in `docs/TEACHER_WORKFLOW_1_AUDIT.md`. The conservative Teacher
  permission matrix resolves D6-01; broader field access and workflows remain
  approval-gated under D6-02. The site and ZIP
  contain fictional, simulated prototype behavior, not production rules.

------------------------------------------------------------------------

## 4. Agreed portal inventory

### Admin --- 9 main destinations

1.  Dashboard
2.  Inquiries
3.  Students
4.  Teachers
5.  Batches
6.  Courses
7.  Academic section / Attendance
8.  Exams
9.  Exam Types

### Teacher --- 17 main destinations

1.  Dashboard
2.  My Batches
3.  My Students
4.  My Timetable
5.  My Courses
6.  Course Content
7.  Attendance
8.  Study Materials
9.  Live Classes
10. Assignments
11. Project Evaluation
12. Tests & Exams
13. Results & Performance
14. Doubt Management
15. Announcements
16. Notifications
17. My Profile

### Student --- 17 main destinations

1.  Dashboard
2.  My Courses
3.  My Batches
4.  My Timetable
5.  My Attendance
6.  Homework & Assignments
7.  Study Materials
8.  Live Classes
9.  Tests & Exams
10. My Results
11. Fees & Receipts
12. Ask a Doubt
13. My Projects
14. Certificates
15. Announcements
16. Notifications
17. My Profile

### Parent --- 7 main destinations

1.  Dashboard
2.  My Children
3.  Academic Progress
4.  Attendance
5.  Exams & Results
6.  Fees & Payments
7.  Communication

Parent Academic Progress includes tabs/sections for courses, batches,
timetable, homework/assignments, projects and study materials. Parent
Communication includes announcements, teacher communication and
notifications.

### Supporting capabilities

The Admin inventory remains exactly nine main destinations; do not add
destinations. Approved placement and release approach:

- Keep MVP fee records within the existing Students management
  destination; follow the approved defaults and remaining OPEN items in
  D0-05.
- Defer Admin announcement and certificate management tooling until
  ownership and placement are approved. Preserve all agreed portal
  destinations.
- Keep audit records backend-only initially, with no Admin UI. Detailed
  audit access, retention and implementation remain OPEN.

------------------------------------------------------------------------

# 5. Day-by-day execution plan

## DAY 0 --- Scope lock, repository and documentation

**Goal:** Make the project unambiguous before coding.

### Substeps

1.  Defer GitHub repository creation and local linkage until the final
    project stage. When created, it must be private under an
    institute-controlled account; verify ownership and do not connect
    to similarly named repositories without confirmation.
2.  Create the initial workspace structure for `apps/web`,
    `apps/mobile`, `packages/shared` and `docs`.
3.  Create the root `README.md`, `.github/copilot-instructions.md` and
    `CLAUDE.md`.
4.  Maintain this root master plan as the single detailed project
    specification, including scope, requirements, portal inventory,
    architecture, routes, test/deployment plans, and the roadmap.
    Maintain `docs/DECISIONS_LOG.md` only as the required open-decision
    tracker; do not create duplicate specification documents.
5.  Verify both design/reference links from Section 3. If the Figma
    reference is inaccessible, request an accessible reference. Do not
    copy assets or code.
6.  Preserve all 50 agreed portal destinations and the nine Admin
    destinations; map each to a proposed route and keep unconfirmed
    screen details OPEN.
7.  Define MVP versus later-release features.
8.  The confirmed scope is one institute, one brand, and one admin
    organization. Multi-institute support is optional future scope only;
    if separately approved, include institute ownership in the data
    model before implementing that expansion.
9.  Define account creation and linking rules:
    -   Admin creates and manages Teacher and Student accounts, sends
        secure invitations, and users set their own passwords.
    -   Admin may activate or suspend Teacher and Student accounts and
        initiate account recovery.
    -   The project owner manually provisions the first Admin through
        trusted Supabase project administration; disable public signup.
        Exact bootstrap setup remains OPEN.
    -   Parents verify through email or phone OTP using Supabase Auth if
        its supported flow meets requirements. OTP provider/configuration,
        expiry, rate limits and recovery details remain OPEN.
    -   Admin or authorized staff verify the parent-child relationship
        before linking; parents may access only verified linked children.
10. Create a prioritized task board and acceptance criteria for each
    module.

### AI prompt --- Claude

> Act as the solution architect for a professional coaching institute
> ERP. Read the project brief and the supplied Figma and Admin reference
> URLs as references only; do not claim to have inspected any screen you
> cannot access. Produce a requirements-gap report, route inventory,
> role-permission questions, workflow list, data-domain list,
> MVP/later-release split and architecture decision list. Preserve the
> agreed portal page inventory. Do not write application code. Do not
> invent unresolved business rules; mark them as questions.

### AI prompt --- Copilot

> Inspect the repository. Create only the approved documentation and
> folder structure from the project brief. Do not generate application
> code, dependencies or speculative features. Keep documents consistent
> with one another. Add open decisions to `docs/DECISIONS_LOG.md` rather
> than guessing.

### End-of-day gate

-   GitHub repository creation and local linkage are recorded as
    deferred until the final project stage; private ownership
    requirements are documented.
-   This master plan contains the project scope, requirements, portal
    inventory, route proposals, architecture, test/deployment approach,
    and acceptance gates.
-   Portal inventory and proposed routes are preserved. Reference
    accessibility and screen approval remain open.
-   Scope and open questions are visible.
-   No feature coding begins until the architecture and critical
    business rules are approved.

------------------------------------------------------------------------

## DAY 1 --- UI/UX system, workspace and environment setup

**Goal:** Establish the design system and a clean, runnable development
environment.

### Substeps

1.  Review the approved Figma pages and record desktop, tablet and
    mobile layouts.
2.  Create a screen-to-route mapping for public website and all four
    portals.
3.  Define colors, typography, spacing, breakpoints, icons, borders,
    shadows and interaction states.
4.  Define shared components: buttons, inputs, selects, tables,
    pagination, cards, dialogs, tabs, badges, alerts and file upload.
5.  Create the pnpm workspace and TypeScript configuration.
6.  Set up the Next.js application.
7.  Set up the Expo application using TypeScript and Expo Router.
8.  Install and configure Tailwind and the chosen component conventions.
9.  Add ESLint, Prettier, environment validation and Git ignore rules.
10. Create `.env.example` files without real secrets.
11. Confirm web and mobile apps start locally.
12. Record exact setup commands in the README.

### AI prompt --- Claude

> Review the design references and our route inventory. Create a UI
> implementation specification: design tokens, responsive rules, shared
> component inventory, page layouts and interaction states. Identify
> visual details that need confirmation. Do not invent unseen Figma
> content and do not write code.

### AI prompt --- Copilot

> Set up the approved Next.js TypeScript web app, Expo TypeScript mobile
> app and shared workspace configuration. Follow the existing project
> structure. Configure linting, formatting, strict TypeScript and
> environment-variable validation. Do not implement business features.
> Verify that both applications start and document the commands.

### End-of-day gate

-   Web app starts.
-   Expo app starts in the intended development environment.
-   Lint and type-check commands work.
-   Design tokens and shared component rules are documented.
-   No secrets are committed.

------------------------------------------------------------------------

## DAY 2 --- Supabase project, database schema, Auth and RLS

**Goal:** Build the secure shared backend foundation.

### Substeps

1.  Create separate Supabase projects/environments for development and
    staging if available.
2.  Configure environment variables for web and mobile.
3.  Design relational entities and foreign-key relationships.
4.  Define core entities, subject to final schema review:
    -   Institute (single organization in the confirmed scope)
    -   User profile
    -   Institute membership (optional; do not assume multi-institute
        membership without explicit future-scope approval)
    -   Role/permission mapping
    -   Inquiry
    -   Student
    -   Teacher
    -   Course
    -   Batch
    -   Enrollment
    -   Attendance session
    -   Attendance record
    -   Exam type
    -   Exam
    -   Assignment and submission
    -   Study material
    -   Parent-child link
    -   Announcement
    -   Notification
    -   Fee record/payment reference
    -   Certificate
    -   Audit event
5.  Define created/updated timestamps, status fields, unique constraints
    and indexes.
6.  Create version-controlled SQL migrations (or the selected Supabase
    migration workflow).
7.  Configure Supabase Auth and user-profile linkage.
8.  Define the role model for the single institute. Treat
    multi-institute membership as optional future scope requiring
    explicit approval.
9.  Write RLS policies for each table.
10. Test allowed and denied reads/writes for each role using separate
    test identities.
11. Configure private Storage buckets and access policies for protected
    files.
12. Create safe seed data for development.

### AI prompt --- Claude

> Review the proposed Supabase PostgreSQL schema, relationships,
> indexes, constraints and RLS policy matrix for the coaching ERP. Look
> for unauthorized access within the single institute, insecure role
> checks, parent-child access mistakes and privilege escalation. Treat
> cross-institute leakage as a future-scope concern only if that
> expansion is explicitly approved. Return specific risks and recommended
> policy tests. Do not write migrations until the schema and access rules
> are approved.

### AI prompt --- Copilot

> Implement only the approved Supabase migrations, schema types, Auth
> integration and RLS policies. Never put the service_role key in client
> code. Use database-enforced constraints and RLS, not UI-only
> permission checks. Add tests for both permitted and forbidden access.
> Do not disable RLS to make a feature work.

### End-of-day gate

-   Migrations apply cleanly.
-   Auth works in development.
-   RLS is enabled for protected tables.
-   Cross-role and within-institute access tests pass. Add
    cross-institute tests only if that future scope is explicitly
    approved.
-   Storage is private by default.
-   No production service-role secret is exposed.

### Day 2 final verification and handoff (2026-12-02)

**Status: PARTIAL PASS for local drafts; the Day 2 exit gate is BLOCKED.**

**Passed locally**

- All five ordered migrations applied to a disposable PostgreSQL 16
  database with minimal Auth and Storage schema stubs. Catalog, key
  constraints, account provisioning/state, role-access and default-deny
  tests passed for Admin, Teacher, Student and Parent, including invited
  and suspended users, unassigned teachers, pending/revoked links and
  cross-user requests.
- The receipts bucket is private. Restrictive object RLS denies client
  read, upload, replacement and deletion, even when a permissive policy
  is present; receipt paths and ownership rules remain unapproved.
- Static checks passed for migration order, Supabase TOML settings,
  environment placeholders and ignore rules. No `service_role`
  references were found in web or mobile client files. Public signup
  and anonymous sign-in remain disabled in local configuration.
- No migration was pushed and no remote project configuration was
  changed.

**Limitations and blockers**

- Docker is unavailable, so the Supabase local stack could not be
  started. Disposable tests used PostgreSQL 16 and stubbed `auth` and
  `storage` schemas, while the local Supabase config targets PostgreSQL
  17. These are not Supabase Auth, Data API, Storage API or project
  integration tests. The CLI database linter could not run because
  `plpgsql_check` is unavailable in the disposable database. App
  type-check/build/tests were not run: dependencies are not installed
  and no test/spec files were found.
- Auth application sessions, secure invitation delivery, Parent
  provisioning/OTP and development seed data are not complete. The
  linked `coaching-ERP` project's environment role and separate
  development/staging setup remain unverified. Do not use these drafts
  with real data.
- A versioned browser-local demo store was added on 2026-12-03 for
  fictional Admin workflow records. Its display-name/email fields and
  inquiry-to-student link are local demo fields only; mapping them to
  approved Supabase columns remains OPEN. This does not change the
  blocked Day 2 gate or authorize real-data use.
- Inquiry submission, learner course/batch access, Live Classes reads,
  enrollment lifecycle, teacher-assignment revocation, and receipt
  generation/path/ownership/file restrictions remain unresolved and
  default-deny. Existing Auth sessions are not revoked when an account
  is suspended.

**Next safe Day 3 action:** confirm an isolated non-production
environment and the existing project's role; obtain a local
Supabase/PostgreSQL 17 runtime and rerun integration checks there. Until
the unresolved workflows are approved, limit Day 3 work to UI-only
scaffolding and do not connect it to real data or enable those workflows.

------------------------------------------------------------------------

## DAY 3 --- Public website, authentication and portal foundations

**Goal:** Build the website and the shared role-based application shell.

### Substeps

1.  Build public website layout and navigation.
2.  Build agreed public pages: Home, About, Courses, Contact/Inquiry and
    any approved pages.
3.  Add responsive layouts and SEO metadata.
4.  Connect contact/inquiry form to a protected server-side workflow or
    safe Supabase insert policy.
5.  Build login and logout experiences.
6.  Implement role-aware route resolution.
7.  Create protected route groups and shared portal layouts.
8.  Create Admin, Teacher, Student and Parent navigation shells.
9.  Add profile/session loading, unauthorized, not-found and error
    states.
10. Confirm direct URL access is protected by backend authorization, not
    merely hidden navigation.

### AI prompt --- Claude

> Review the website and portal route plan. Check route consistency,
> authentication states, redirects, responsive behavior and
> access-control assumptions. List missing states and tests. Do not
> invent pages beyond the approved public and portal inventories.

### AI prompt --- Copilot

> Implement the public Next.js website and shared authenticated
> application foundation. Create the role-based layouts and navigation
> shells for Admin, Teacher, Student and Parent. Connect Supabase Auth
> using secure session handling. Enforce authorization through RLS and
> trusted server-side checks. Do not implement detailed module business
> logic yet.

### End-of-day gate

-   Public website is navigable and responsive.
-   Login/logout works.
-   Users are directed to the correct portal.
-   Protected routes cannot be accessed by unauthorized users.
-   All portal shells use the approved design system.

------------------------------------------------------------------------

## DAY 4 --- Admin management workflows

**Goal:** Implement the Admin foundation and core management modules.

### Substeps

1.  Build Admin dashboard cards and agreed summary widgets; approved
    local summary, quick-action, and admissions-trend details are
    recorded in D0-40 and D0-41.
2.  Build Inquiries list, create, view, edit, status and follow-up
    workflow.
3.  Build Students list and profile management.
4.  Build inquiry-to-student conversion with duplicate protection.
5.  Build Teachers management.
6.  Build Courses management.
7.  Build Batches management.
8.  Implement course/teacher/batch relationships.
9.  Implement student enrollment in a batch.
10. Add search, filters, pagination and form validation.
11. Add loading, empty, error and success states.
12. Add audit events for important administrative actions where defined.

### AI prompt --- Claude

> Review the Admin workflows against the approved requirements and
> database. Pay special attention to inquiry conversion, student
> enrollment, course/batch/teacher relationships and duplicate
> prevention. Focus authorization review on the confirmed
> single-institute scope; treat institute ownership for multiple
> institutes as future scope requiring explicit approval. Provide edge
> cases and acceptance tests. Do not expand the agreed Admin destinations.

### AI prompt --- Copilot

> Implement the Admin dashboard, Inquiries, Students, Teachers, Courses
> and Batches modules one module at a time. Use the shared components
> and approved Supabase schema. Implement validated CRUD workflows,
> authorization, pagination and tests. Make inquiry conversion safe
> against duplicate execution. Do not edit unrelated modules.

### End-of-day gate

-   Core Admin data can be created, viewed, updated and archived where
    appropriate.
-   Relationships are validated by the database and application.
-   Inquiry conversion and enrollment tests pass.
-   Within-institute authorization boundaries pass; users cannot access
    records outside their approved role and relationships.

------------------------------------------------------------------------

## DAY 5 --- Admin academic workflows and Admin acceptance

**Goal:** Complete the agreed nine Admin destinations to MVP depth.

### Substeps

1.  Build Academic/Attendance navigation and views.
2.  Create attendance sessions by batch/date.
3.  Mark attendance only for valid enrolled students.
4.  Prevent duplicate attendance records for a session/student.
5.  Add permitted correction workflow and record who made changes.
6.  Build Exam Types management.
7.  Build Exams management and batch/type relationships.
8.  Add exam scheduling and status validation as approved.
9.  Complete the Admin dashboard data queries, including the approved
    existing-record-only summaries and admissions trend in D0-40 and
    D0-41.
10. Test all nine Admin destinations.
11. Run the Admin acceptance checklist.
12. Fix critical and high-priority Admin defects before moving on.

### AI prompt --- Claude

> Conduct an Admin MVP acceptance review. Verify all nine agreed Admin
> destinations and workflows. Review attendance integrity, exam
> relationships, authorization, data validation, error handling and
> auditability. Produce a severity-ranked defect report with
> reproducible steps and acceptance-test gaps. Do not rewrite the
> application.

### AI prompt --- Copilot

> Implement Attendance, Exam Types and Exams using the approved schema
> and business rules. Prevent duplicate attendance records and invalid
> exam relationships. Then address only the approved Admin defects. Run
> the complete Admin regression suite and report the exact results.

### End-of-day gate

-   All nine Admin destinations are functional to the approved MVP
    scope.
-   Admin acceptance tests pass.
-   Critical/high defects are resolved or explicitly block release.
-   Admin is not declared complete based only on screenshots or static
    pages.

------------------------------------------------------------------------

## DAY 6 --- Teacher portal

**Goal:** Deliver permission-gated Teacher workflows using the same
eventual shared backend and approved business rules. The currently
authorized Workflow 2 implementation is website-only and uses fictional
browser-local demo data; it does not connect Supabase or include Expo work.

Workflow 1 was audit-only. Its 2026-12-04 reference findings and
implementation plan are in `docs/TEACHER_WORKFLOW_1_AUDIT.md`. Workflow 2
implements all 17 website destinations against the conservative D6-01
baseline. It remains a local demo, not production authorization. D6-02 is
OPEN; do not enable broader Teacher access or workflows without owner
approval. Workflow 3 has verified the D6-01 local-demo writes: creating and
correcting Present/Absent marks for existing assigned-Batch sessions, and
creating/editing Live Class details for assigned Batches. Unassigned session
data is excluded from Teacher views. No permission was expanded. There is no
Supabase integration. Workflow 4 adds the 17-module Teacher portal to the
existing Expo app, reuses shared Teacher rules and the device-local SQLite
demo store, and keeps the Admin portal available. Workflow 4 verification:
workspace lint/typecheck, website production build, Expo dependency check,
and Android bundle export passed. An Android device/emulator was unavailable,
so an interactive Expo Go device run remains unverified.

Workflow 5 parity checks verified all 17 Teacher web routes at mobile, tablet,
and desktop widths (51 route/viewport checks), persisted both theme modes
across reloads, and confirmed mobile web navigation closes after routing.
Temporary Live Class create/edit/validation/persistence checks passed and
browser-local demo data was restored. Limited modules stayed blocked and
submission/evaluation actions remained disabled. Mobile UI gaps found in
dashboard shortcuts/upcoming sessions, assigned-scope search/filter controls,
course content restrictions, and disabled assessment actions were aligned to
the web reference. The current demo has no existing attendance sessions, so
an interactive Attendance mark/save was not re-exercised in this pass; prior
Workflow 3 validation remains the available evidence. Lint, typecheck, web
production build, and Android export passed. Expo Go on a physical/emulated
device remains unverified because no Android device/emulator is available.
Workflow 5 is not fully accepted until device-level Expo Go checks are run.
Phase 4 final verification (2026-12-07): the existing shared suite (10 tests)
and two focused temporary checks for Teacher navigation, blocked Fees/Results,
and Riya/Arjun assigned-Batch isolation passed. Lint, workspace typecheck,
Website production build, and Android Expo export passed; export emitted the
existing non-blocking `@noble/hashes/crypto.js` package-exports warning. No
confirmed code defect was found, no application code or Supabase migration was
changed, and this verification is recorded in
`docs/TEACHER_WORKFLOW_1_AUDIT.md`. Phase 4 remains OPEN, not accepted: an
authenticated Website Teacher walkthrough and interactive Expo Go device run
are still required to verify navigation and permission behavior end to end.
The Student foundation, Dashboard, My Profile, My Courses & Course Content,
My Timetable, and Notes & Downloads were completed under D0-24 through D0-30.
The Notes & Downloads view has no accessible Student-published file catalog,
so it shows an honest empty state with no file actions; the resource source
and video-specific reference remain OPEN. Other Student pages and workflows
remain out of scope.
Implementation, content-data limits, and validation are recorded in
`docs/STUDENT_LOGIN_FOUNDATION_AUDIT.md`.

An authorized local-demo identity-isolation follow-up uses the user-selected
passwordless Teacher identity chooser. The browser stores only the selected
Teacher ID in localStorage; Expo stores only that ID in the existing SQLite
demo key-value table. Shared Teacher rules validate active IDs and scope data
to assigned Batches. Direct Teacher routes require a selected identity. Two
separate identities were checked for distinct course, Batch, and anonymized
roster visibility. This selector is not production authentication; users can
change local demo storage. No plaintext passwords or Supabase integration were
added. Lint, typecheck, web production build, and Android export passed; device-
level Expo Go identity selection remains unverified because `adb` and an
Android device/emulator are unavailable. D6-02 remains OPEN. This follow-up
did not expand Teacher workflows or begin Student Portal work.

Workflow 2 — Core Academic Modules update (2026-12-04): Dashboard, My Batches,
My Students, My Timetable, and My Courses now provide matching Website and
Expo interfaces for assigned-scope summaries, search/filter, safe detail views,
and cross-module navigation. Shared Teacher workspace data remains scoped to
the selected active Teacher's assigned Batches. Student details stay
anonymized; no contact, fee, attendance-status, account, curriculum, or
performance records were added to these views. Timetable details use existing
session records only; no recurrence or timezone behavior was inferred. The
locked performance panel no longer displays sample chart values. No Admin
behavior or data was changed, no Supabase was introduced, and no additional
Workflow 3 work was undertaken.

Admin-managed Teacher sign-in was later approved for the local prototype only;
see Step 1 and D0-23. Production login and authorization remain governed by
D0-03 and Supabase Auth.

Workflow 3 — Academic Content and Class Operations update (2026-12-04):
Course Content and Study Materials now use shared, fictional metadata generated
only for the selected Teacher's assigned Batches. Course Content exposes
published module/lesson title, duration, resource count, and publication state;
Study Materials exposes name, type, course, and Batch. Lesson text and files
are absent; assignment/activity views, authoring, edit/delete/publish, uploads,
and downloads remain unavailable. Search, filters, module selection, and
metadata detail views are consistent on Website and Expo. Attendance remains
limited to Present/Absent marks for an existing assigned-Batch session; no
session-creation action was added. Live Class create/edit remains limited to
assigned Batches and external links. Browser checks for Riya and Arjun verified
assigned-scope isolation, disabled restricted tabs/downloads, and no horizontal
overflow for all four routes at 390px. Their demo data contains no existing
Attendance sessions, so interactive mark/save could not be exercised. Lint,
typecheck, Website production build, and Android Expo export passed. Physical
Expo Go interaction remains unverified because no Android device/emulator or
`adb` is available. See D6-05; no Supabase or password login was added.

Workflow 3 — final Attendance verification (2026-12-04): temporary UUID
sessions were seeded for Riya Teacher and Arjun Teacher in their assigned
Batches. Website checks passed for Present/Absent-only choices, saving,
reload persistence, corrections, assigned-session visibility, and
cross-Teacher isolation; session creation remained unavailable. The exact
browser localStorage snapshot was restored after testing. The mobile UI uses
the shared `saveTeacherAttendance` authorization path and reloads its workspace
after a successful save; code review and Android Expo export passed. No Android
device/emulator or `adb` was available, so interactive Expo Go use remains
unverified. No permissions were expanded and no Supabase or password login was
added.

Teacher Dashboard completion (2026-12-04): Website and Expo now render the same
assigned-scope Dashboard summary from shared Teacher logic: linked course and
anonymized roster KPIs, today's and upcoming assigned sessions, aggregate
Present/Absent attendance, overdue attendance only for ended sessions, read-only
schedule/attendance reminders, deterministic local insights, and navigation to
approved workflows. An additive, versioned local demo seed adds five fictional
Math learners to Riya Teacher's Mathematics / Morning batch, plus three
assigned-batch demo sessions and aggregate historical attendance marks; existing
records are preserved. No individual attendance status, student performance,
fees, or external AI data/service is exposed. Insights are deterministic
summaries, not an external AI model. Riya's dashboard showed six assigned
learners including the existing demo learner; Arjun showed only his own one
learner, no Riya sessions or marks, and no Dashboard horizontal overflow at
390px. Reload persistence, lint, typecheck, Website production build, and
Android Expo export passed. Interactive Expo Go device testing remains
unverified because no Android device/emulator or `adb` is available. No
Supabase or production login was added; My Batches and subsequent work were not
started at the time of this Dashboard completion.

Teacher My Batches completion (2026-12-04): Website and Expo now show Riya's
assigned Mathematics / Morning batch with search, course and schedule filters,
table/grid and card/compact-list layouts, read-only details, existing session
times, five anonymized demo learner labels, and links to the already-approved
Timetable and Attendance modules. The six-learner assigned total preserves one
existing demo enrollment; student names and identifiers remain hidden. Batch
status, owner, start/end dates, and recurring schedule were not invented. The
view is read-only and remains within D6-01; My Students is documented below.
Website browser checks passed Riya's assigned-only direct route, the no-identity
route guard, filters, details/actions, reload persistence, and no horizontal
overflow at 390px, 768px, and 1440px. Lint, typecheck, Website production build,
and Android Expo export passed. Interactive Expo Go testing on a device remains
unverified because no Android device/emulator or `adb` is available.

Teacher My Students completion (2026-12-04): Website and Expo use the same
shared roster filter to show only Riya's five temporary Mathematics / Morning
learners, omitting the preserved pre-existing enrollment from this module.
Search, assigned-batch/course filters, clear filters, table/grid selection on
Website, mobile learner cards, and read-only safe profiles are implemented.
Profiles show anonymized learner labels plus assigned course and batch only;
student names/IDs, contact, attendance, fees, and account details remain hidden.
The existing localStorage/Expo SQLite demo stores are reused without adding
records or changing Admin, Dashboard, or My Batches. Website browser checks
passed five-row scope, filters, profile open/close, privacy-field absence,
reload persistence, and no horizontal overflow at 390px, 768px, and 1440px.
An Arjun isolation check showed only his own one assigned learner and none of
Riya's temporary records; Dashboard and My Batches still loaded with their
existing six-learner aggregate and assigned-batch total.
Lint, typecheck, Website production build, and Android Expo export passed.
Interactive Expo Go device testing remains unverified because no Android
device/emulator or `adb` is available. D6-01 remains in force; no My Students
write actions or Supabase integration were added.

Cross-platform filter hardening: Website and Expo now use the same My Batches
filter for search, assigned course, existing-session state, and recorded date
ranges. Invalid mobile date filters return no batches and show validation
feedback. Shared tests verify Riya/Arjun assigned-Batch isolation, D6-08 roster
privacy, and composed batch filters; all 10 shared tests and lint, typecheck,
Website build, and Android export pass. No stored records or permissions changed.

Teacher My Timetable completion (2026-12-04): Website and Expo use the shared
assigned-session filter for day/week views, Monday-based week navigation, date
selection, search, assigned Batch/course filters, and read-only session details.
Riya Teacher sees only sessions from her assigned Mathematics / Morning batch;
the existing stored sessions are reused without creating, editing, or reseeding
records. The timetable follows the audited Teacher visual system; the
prototype's observed timetable itself rendered a generic batch list, so no
unseen calendar-specific Figma behavior was inferred. The local Riya Teacher
record has no stored employee ID; the user-designated TCH-001 schedule is
scoped via Riya's existing local identity and assignments without changing
persistent Teacher data. Website browser checks passed day/week switching,
previous/next/today/date navigation, search and Batch/course filters, session
details, Riya/Arjun isolation, reload persistence, read-only controls, and no
horizontal overflow at 390px, 768px, or 1440px.
Dashboard, My Batches, and My Students routes remained available; the Admin
route retained its unauthenticated login guard. Lint, typecheck, Website
production build, and Android Expo export passed. Interactive Expo Go device
testing remains unverified because no Android device/emulator or `adb` is
available. No Supabase connection or timetable write action was added.

Teacher My Courses completion (2026-12-04): Website and Expo use the shared
assigned-course filter, with search, category and assigned-Batch filters, clear
filters, selectable course cards, and read-only course metadata details. Riya
Teacher sees only the Mathematics course linked to her assigned Morning batch.
The existing local fixture has no course code, category, or duration, so those
fields remain unset rather than being inferred. Details show only approved
course metadata and assigned Batch names; curriculum, lesson content, learner
counts, and course write actions remain unavailable. Website browser checks
passed Riya scope, assigned-Batch filtering, search empty state, details,
read-only controls, and no horizontal overflow at 390px, 768px, and 1440px.
Dashboard, My Batches, and My Students remained available, and the Admin
unauthenticated login guard remained in place. Lint, typecheck, Website
production build, and Android Expo export passed. Interactive Expo Go device
testing remains unverified because no Android device/emulator or `adb` is
available. No Supabase connection was added; Course Content followed next.

Teacher Course Content completion (2026-12-04): Website and Expo now use shared
assigned-Batch-scoped helpers for published module, lesson, and resource
metadata. Riya sees only her Mathematics / Morning batch content. Module/topic
navigation, lesson selection, module/lesson/resource search, and the assigned
Batch filter work on both interfaces; selected lessons show only title,
duration, resource count, and Published state. Resources show name/type/course/
Batch metadata only, with file access unavailable. Lesson text, unpublished
content, upload, edit, and download actions remain unavailable. Website browser
checks passed Riya scope, module/lesson navigation and search, the lesson-search
empty state, read-only resources, no horizontal overflow at 390px, 768px, and
1440px, and preservation of Dashboard, My Batches, My Students, My Courses, My
Timetable, and the Admin unauthenticated login guard. Lint, typecheck, Website
production build, and Android Expo export passed. Interactive Expo Go device testing
remains unverified because no Android device/emulator or `adb` is available.
No Supabase connection was added; Attendance was not started.

Teacher Attendance completion (2026-12-04): Website and Expo use the shared
assigned-session filter for course, Batch, month, and session search; session
selection, anonymized assigned-roster marking, and session history stay within
Riya's assigned batches. Both apps allow only Present/Absent and support
corrections to marks for an existing assigned session; no session creation,
export, or additional statuses were added. Website checks passed filters,
session selection, Present/Absent correction, reload persistence, restored
local demo data, Riya scope, empty state, and no horizontal overflow at 390px,
768px, and 1440px. Dashboard, My Batches, and My Students remained available,
and unauthenticated `/admin` redirected to the Admin login. Lint, typecheck,
Website production build, and Android Expo export passed. Interactive Expo Go
device testing remains unverified because `adb` and an Android device/emulator
are unavailable. No Supabase connection was added. Study Materials was not
started.

Teacher Study Materials completion (2026-12-04): Website and Expo now use the
shared assigned-material filter for search, material category/type, course, and
Batch. Riya sees only four materials linked to her Mathematics / Morning batch;
selecting a list item shows read-only name, type/category, course, and Batch
details. The existing PDF and Worksheet types are used as categories; no new
material fields or records were invented. Private file access, upload, edit,
and download remain disabled. Website checks passed filtering, empty state,
material selection/details, read-only controls, Riya scope, and no horizontal
overflow at 390px, 768px, and 1440px. Dashboard, My Batches, My Students, My
Timetable, My Courses, Course Content, and Attendance routes remained
available; `/admin` retained its login redirect. Lint, typecheck, Website
production build, and Android Expo export passed. Interactive Expo Go device
testing remains unverified because `adb` and an Android device/emulator are
unavailable. No Supabase connection was added. Live Classes was not started.

Teacher Live Classes completion: Website and Expo now list only assigned-Batch
sessions, with shared search plus assigned course, Batch, and month filters,
selectable session details, and external joining links. The existing scoped
create/edit and shared validation remain in place; delete, publish, and
built-in video actions are unavailable. Website checks passed filters, empty
state, detail selection, create/edit, invalid-time rejection, link presentation,
reload persistence, assigned-Batch scope, and 390px overflow checks; the exact
browser-local storage snapshot was restored. Lint, typecheck, Website
production build, and Android Expo export passed. Interactive Expo Go device
testing remains unverified because no Android device/emulator or `adb` is
available. Admin behavior was not changed, no Supabase was introduced, and
Assignments was not started.

Teacher Assignments completion: Website and Expo now show the existing
fictional assigned-Batch assignment titles, course/Batch, and due dates with
shared search, course/Batch/due-month filters, and read-only details. Submission
review is disabled; submission content, grading, uploads, and edits remain
unavailable. The local metadata has no submission counts, and lifecycle tabs
remain omitted because those states are approval-gated. Lint, typecheck,
Website production build, and Android Expo export passed. Interactive Expo Go
device testing remains unverified because no Android device/emulator or `adb`
is available. Admin behavior was preserved, no Supabase was introduced, and
Project Evaluation was not started.

Teacher Project Evaluation completion: Website and Expo now show the existing
fictional assigned-Batch project title, course/Batch, and due date with shared
search, course/Batch/due-month filters, and read-only details. Open evaluation
is disabled; submitted evidence, grading, rubrics, uploads, edits, and
moderation remain unavailable pending approval. Status tabs are omitted
because project and submission lifecycle states are not approved. Lint,
typecheck, Website production build, and Android Expo export passed.
Interactive Expo Go device testing remains unverified because no Android
device/emulator or `adb` is available. Admin behavior was preserved, no
Supabase was introduced, and Tests & Exams was not started.

Teacher Tests & Exams completion (2026-12-04): Website and Expo now use shared
assigned-Batch-scoped exam metadata with search, course/Batch/month filters,
and read-only details. The Website uses a selectable table and Expo adapts it
to mobile cards. Scope also requires the exam course to match the assigned
Batch. Status/lifecycle controls are omitted, and creation, editing,
publishing, attempts, mark entry, and results remain unavailable. No scheduled
exam records exist in the current local demo, so the empty state is shown and
no sample exams were seeded. Search, assigned-only filtering, month/course/
Batch filters, read-only details, and disabled writes were also checked using
temporary assigned and unassigned test fixtures; browser storage was restored
unchanged. Website checks passed for the empty state, responsive widths, prior
route links, and Admin guard. Lint, typecheck, Website production build, and
Android Expo export passed. Interactive Expo Go device testing remains
unverified because `adb` and an Android device/emulator are unavailable. Admin
and prior pages were preserved; no Supabase was introduced, and Results &
Performance was not started.

Teacher Results & Performance completion (2026-12-04): Website and Expo retain
the D6-01 blocked route and display only a clear restricted-access message.
Neither platform loads result/performance records or offers module actions.
Website browser checks passed for the restricted state, absence of data/forms/
actions, preserved Teacher routes, Admin guard, responsive widths, and
unchanged browser storage. Lint, typecheck, Website production build, and
Android Expo export passed. Interactive Expo Go device testing remains
unverified because `adb` and an Android device/emulator are unavailable. Admin
and prior pages were preserved, no Supabase was introduced, and Doubt
Management was not started.

Teacher Doubt Management completion (2026-12-04): Website and Expo display
only the D6-01 restricted-access state, explicitly denying doubt records,
student messages, replies, and actions. No doubt module records are loaded.
Website browser checks passed for the restricted state, absence of data/actions,
preserved Teacher routes, Admin guard, responsive widths, and unchanged
browser storage. Lint, typecheck, Website production build, and Android Expo
export passed. Interactive Expo Go device testing remains unverified because
`adb` and an Android device/emulator are unavailable. Admin and prior pages
were preserved, no Supabase was introduced, and Announcements was not started.

Teacher Announcements completion (2026-12-04): Website and Expo display only
the D6-01 restricted-access state, explicitly denying announcement records,
audiences, content, publishing, and actions. No announcement records are
loaded. Website checks passed for the restricted state, absence of data/actions,
preserved Teacher routes, Admin guard, responsive widths, and unchanged
browser storage. Lint, typecheck, Website production build, and Android Expo
export passed. Interactive Expo Go device testing remains unverified because
`adb` and an Android device/emulator are unavailable. Admin and prior pages
were preserved, no Supabase was introduced, and Notifications was not started.

Teacher Notifications completion (2026-12-04): Website and Expo display only
the Teacher's own safe-envelope scope. Since the local demo has no authorized
notification envelopes, the page shows a safe empty state; restricted payloads,
other users' data, read-state, mark-read, and other actions are unavailable.
Website checks passed for the empty state, no data/actions, responsive width,
unchanged browser storage, preserved Teacher routes, and the Admin login guard.
Lint, typecheck, Website production build, and Android Expo export passed.
Interactive Expo Go device testing remains unverified because `adb` and an
Android device/emulator are unavailable. No Supabase was introduced; My Profile
was not started.

Teacher My Profile completion (2026-12-04): Website and Expo display only the
active Teacher's own shared display name. Role, account state, sensitive fields,
credentials, sessions, and profile self-editing remain unavailable; Edit
profile is visibly disabled. Additional profile fields and self-edit scope
remain approval-gated under D6-02. Website checks passed for Riya/Arjun
identity isolation, identity persistence after reload, private-field omission,
disabled edit state, responsive widths (390px, 768px, 1440px), restoration of
the original identity after testing, and the 17 preserved Teacher routes. Lint,
typecheck, Website production build, and Android Expo export passed. Interactive
Expo Go device testing remains unverified because `adb` is unavailable. Admin
and prior pages were preserved; no Supabase was introduced.

Step 1 — unified local Admin/Teacher authentication: Website and Expo use one
Email + Password sign-in with no role selector or demo credential cards. The
account role is detected from the verified credentials: Admin accounts go to
the Admin Dashboard and active Teacher accounts use their Admin-assigned email
and go to that Teacher's Dashboard. New Admin setup requires an email; existing
Admin accounts created with a non-email User ID remain usable with that ID.
Passwords are processed with PBKDF2-SHA256 (600,000 iterations, random 16-byte
salt); only salted verifiers are stored. Website verifiers are in IndexedDB (not
localStorage) and tab-scoped session tokens are in sessionStorage. Expo
verifiers use its device-local SQLite store and session tokens use SecureStore.
These local stores are separate and do not synchronize. Sessions have no
automatic timeout: Website sessions end when the tab closes; Expo sessions
persist until logout. Admin/Teacher role guards and logout preserve existing
portal data and workflows; portal switching is removed. Student authentication
and the Student Portal remain deferred to the next phase. This is a fictional
local prototype, not production authentication or a trusted authorization
boundary; local data can be modified by a device user. D0-03's production
Supabase Auth and trusted authorization requirements are unchanged. Admin
password recovery, production session expiry/revocation, and server-side
authorization remain open. Step 2 has not started.

### Substeps

1.  Dashboard and basic, read-only profile information.
2.  Assigned-batch summaries and anonymized My Students roster.
3.  Assigned-batch timetable and linked course metadata.
4.  Course Content and Study Materials metadata only; no private-file
    access or downloads.
5.  Attendance marking only for existing authorized sessions, using the
    approved Present/Absent values.
6.  Live Class session details and external links; no delete, publish, or
    built-in video actions.
7.  Assignment and Project metadata only; no creation, submission review,
    grading, or rubric access.
8.  Tests & Exams metadata only; Results & Performance remains blocked.
9.  Doubt Management and Announcements remain blocked; Notifications show
    no payload or read-state actions.
10. Keep profile edits, sensitive account fields, and all other unapproved
    fields/actions unavailable.
11. Verify all 17 routes, responsive layouts, and teacher-to-batch and
    teacher-to-student access boundaries.

### AI prompt --- Claude

> Review the Teacher portal permission matrix and workflows. Verify that
> teachers can access only their assigned batches and permitted student
> data. Identify missing states, data leakage risks and acceptance
> tests. Built-in video calling and live streaming are deferred; keep
> external joining-link provider selection open and do not add a video
> integration.

### AI prompt --- Copilot

> Implement the Teacher portal destinations using the existing shared
> portal shell, Supabase schema and RLS policies. Do not create a
> separate teacher database or bypass RLS. Implement each workflow in
> small tasks with tests for assigned and unassigned batches.

### End-of-day gate

-   Teacher workflows are connected to real data.
-   Teachers cannot access unassigned batches or unauthorized student
    information.
-   Core tests pass.

------------------------------------------------------------------------

## DAY 7 --- Student portal

**Goal:** Deliver the student learning and progress experience.

### Substeps

1.  Student dashboard.
2.  My Courses and My Batches.
3.  My Timetable and My Attendance.
4.  Homework & Assignments.
5.  Study Materials with private file access.
6.  Live Classes schedule, session details and external joining links.
7.  Tests & Exams.
8.  My Results.
9.  Fees & Receipts (MVP includes Admin-created manual one-time fees in
    INR, Admin payment confirmation, and read-only Student access to own
    records and post-payment receipts; see D0-05).
10. Ask a Doubt.
11. My Projects.
12. Certificates.
13. Announcements and Notifications.
14. My Profile.
15. Test student access boundaries and file access.

### AI prompt --- Claude

> Review the Student portal against the requirements. Check
> enrollment-based access, private study-material access, attendance
> visibility, assessment visibility, fee-data privacy and profile
> permissions. Identify unimplemented dependencies and acceptance-test
> gaps.

### AI prompt --- Copilot

> Implement the Student portal using existing Supabase tables, shared
> components and RLS. Students must only access their own profile and
> records, plus content available to their enrolled courses/batches. Do
> not expose private storage files publicly. Add tests for allowed and
> denied access.

### End-of-day gate

-   Students can access their permitted learning and progress
    information.
-   Student records and files are isolated.
-   Core Student workflows pass tests.

------------------------------------------------------------------------

## DAY 8 --- Parent portal and Expo mobile integration

**Goal:** Deliver the Parent access model and get the mobile app
connected.

### Substeps

1.  Implement verified parent-child relationship management.
2.  Build Parent Dashboard and My Children.
3.  Build Academic Progress sections/tabs.
4.  Build Attendance and Exams & Results.
5.  Build Fees & Payments views within approved scope.
6.  Build Communication, announcements and notifications.
7.  Implement parent mobile/OTP authentication if supported and fully
    configured.
8.  Ensure parents can only access officially linked children.
9.  Create Expo mobile login and session handling.
10. Connect Expo app to the same Supabase project.
11. Build role-aware mobile navigation and initial screens.
12. Run on a real device or supported Expo Go environment.
13. Document any feature that requires an Expo development build rather
    than Expo Go.

### AI prompt --- Claude

> Audit the Parent portal and mobile authentication design. Focus on
> parent-child verification, OTP security, child switching, session
> handling and preventing access to unlinked children. Treat
> multi-institute membership as future scope only if explicitly
> approved. Review Expo Go compatibility and list native features that
> need a development build.

### AI prompt --- Copilot

> Implement the Parent portal with strict verified parent-child access.
> Then connect the Expo mobile app to the same Supabase project using
> public client configuration and RLS-protected data access. Do not
> expose privileged keys. Implement only the mobile features supported
> by the agreed Expo environment and document development-build
> requirements.

### End-of-day gate

-   Parent access is restricted to verified linked children.
-   Parent workflows use real permitted data.
-   Expo app launches and authenticates in the target development
    environment.
-   Web and mobile use the same backend and access policies.

------------------------------------------------------------------------

## DAY 9 --- Cross-platform integration, QA, security and bug fixing

**Goal:** Test the whole product end to end, not just individual pages.

### Substeps

1.  Test the public website inquiry workflow.
2.  Test Admin inquiry-to-student-to-enrollment workflow.
3.  Test course, batch and teacher assignment.
4.  Test attendance and exam workflows.
5.  Test Teacher access to assigned batches.
6.  Test Student access to own records and enrolled content.
7.  Test Parent access to verified linked children.
8.  Test all roles against RLS using separate test accounts.
9.  Test web responsive layouts and supported browsers.
10. Test mobile on supported devices and Expo Go limitations.
11. Test private file upload/download access.
12. Test form validation, network failures, empty states and loading
    states.
13. Run unit, integration and end-to-end tests.
14. Run lint, TypeScript checks, dependency/security checks and
    production builds.
15. Fix critical/high defects and rerun regression tests.
16. Create a known-issues list for non-blocking defects.

### AI prompt --- Claude

> Act as an independent QA and security reviewer. Review the complete
> repository and test evidence. Prioritize authorization/RLS and
> within-institute access boundaries, parent-child access, data integrity,
> duplicate operations, private storage, broken workflows, mobile/web
> parity and regression risks. Assess cross-institute isolation only if
> multi-institute scope is explicitly approved. Report findings with
> severity, affected files/tables, reproduction steps and suggested
> tests. Do not make broad rewrites.

### AI prompt --- Copilot

> Fix only the individually approved defects from the QA report. Add
> regression tests for each fix. Do not suppress failing tests, weaken
> RLS or disable validation to make the build pass. Run all checks again
> and provide exact command outputs and remaining known issues.

### End-of-day gate

-   No known critical security or data-loss issue remains.
-   Critical end-to-end workflows pass.
-   Production builds succeed.
-   Remaining issues are documented and explicitly accepted or
    scheduled.

------------------------------------------------------------------------

## DAY 10 --- Staging deployment, verification and handover

**Goal:** Deploy the working MVP to staging and hand over a reproducible
project.

### Substeps

1.  Create/confirm separate staging Supabase project and credentials.
2.  Apply reviewed migrations to staging.
3.  Configure staging Auth URLs, redirect URLs and OTP settings as
    required.
4.  Configure private Storage buckets and policies.
5.  Configure web hosting and staging environment variables.
6.  Deploy the Next.js public website and web app.
7.  Configure allowed origins and security settings.
8.  Build and test the Expo app against staging configuration without
    committing secrets.
9.  Run smoke tests on staging for all roles.
10. Verify database backups and recovery approach.
11. Verify logging, error monitoring and operational ownership.
12. Update README with setup, environment, migration, seed, test and
    deployment commands.
13. Update API/data model sections, project status/changelog and known
    issues in this master plan.
14. Tag the release and create a GitHub release note.
15. Record deferred features and the next milestone backlog.

### AI prompt --- Claude

> Perform a staging release-readiness review. Check environment
> separation, secrets handling, Supabase Auth redirects, RLS, storage
> policies, migration safety, backup/recovery plan, smoke-test coverage,
> monitoring and documentation. Return a release checklist and
> unresolved blockers. Do not claim deployment succeeded without
> deployment evidence.

### AI prompt --- Copilot

> Prepare the approved staging configuration and deployment
> documentation. Do not place secrets in source control or client
> bundles. Verify the production build, migration process and smoke-test
> commands. Make only approved deployment changes and report what still
> requires manual dashboard configuration.

### End-of-day gate

-   Public website and web portals are deployed to staging.
-   Staging uses its own Supabase environment.
-   Smoke tests pass for the supported roles and workflows.
-   Expo mobile app can connect to the intended staging backend in the
    supported development setup.
-   Release notes, known issues and setup documentation are complete.

------------------------------------------------------------------------

# 6. Daily working routine

Use this routine every day:

1.  **Plan:** Read the day's scope and acceptance gate.
2.  **Claude review:** Ask Claude to inspect requirements, dependencies
    and risks before coding.
3.  **Approve:** Resolve questions before implementation.
4.  **Copilot implementation:** Give Copilot one small task at a time.
5.  **Test:** Run the task's tests immediately.
6.  **Review:** Inspect the code diff and ask Claude to review the
    implementation.
7.  **Commit:** Commit only a working, reviewed change.
8.  **Document:** Update this master plan and the open-decision tracker
    as needed.
9.  **Close:** Record completed work, failed tests, blockers and the
    next day's starting point.

### Mandatory rules

-   Never ask Copilot to build the entire ERP in one prompt.
-   Never let two AI tools make overlapping edits to the same files at
    the same time.
-   Never change the database schema without a migration and
    documentation update.
-   Never rely on hidden navigation as security; enforce RLS and
    server-side authorization.
-   Never put Supabase service-role credentials in browser or mobile
    code.
-   Never use production data in development.
-   Never merge code with failing required tests.
-   Never silently add features or alter the agreed page inventory.
-   Never mark a module complete until its acceptance criteria pass.
-   Keep a Git commit at each stable milestone.

------------------------------------------------------------------------

# 7. Definition of "complete"

A feature is complete only when all applicable items are true:

-   [ ] Requirement and user workflow are documented.
-   [ ] UI matches the approved design and responsive rules.
-   [ ] Data model and migration are reviewed.
-   [ ] Authentication and authorization are enforced.
-   [ ] RLS and private storage rules are tested.
-   [ ] Forms and API inputs are validated.
-   [ ] Loading, empty, success and error states exist.
-   [ ] Unit/integration tests pass.
-   [ ] Relevant end-to-end test passes.
-   [ ] No unrelated regression is introduced.
-   [ ] This master plan and the open-decision tracker are updated.
-   [ ] Code is reviewed and committed.

------------------------------------------------------------------------

# 8. Realistic schedule and scope warning

This 10-day schedule is an **aggressive MVP sprint**, not a guarantee of
a fully production-ready ERP. It assumes requirements and design are
already substantially available, integrations are limited, the developer
can work full-time, and no major scope changes occur.

A complete 50-destination ERP with four portals, public website, mobile
application, OTP, file storage, payment workflows, live classes,
notifications, security, accessibility, browser/device testing and
production operations will usually need more than ten working days for
one developer.

If a day's acceptance gate is not met, carry the unfinished work
forward. Do not skip testing or weaken security just to preserve the
calendar date. A stable later release is better than a rushed broken
release.

------------------------------------------------------------------------

# 9. Day 0 sign-off checklist

Before beginning Day 1, confirm:

-   [x] The Admin demo is accessible and reviewed as a secondary visual
    reference only.
-   [ ] The Figma prototype did not render in the Day 0 review
    environment; its accessibility and Figma-dependent design details
    remain OPEN.
-   [x] All 50 portal destinations are recorded and mapped to proposed
    routes, including exactly nine Admin destinations. Final screen and
    mobile route mapping remain OPEN.
-   [x] Baseline public pages are Home, About, Courses and
    Contact/Inquiry only for MVP; additional pages require approval.
-   [x] Teacher and Student account management is confirmed: Admin
    creates/manages accounts, users receive secure invitations and set
    their own passwords, and Admin may activate, suspend, or initiate
    account recovery. The project owner manually provisions the first
    Admin through trusted Supabase project administration; public signup
    is disabled. Exact bootstrap setup remains OPEN.
-   [x] Parents verify using email or phone OTP, and Admin or authorized
    staff verify the parent-child relationship before linking. OTP
    uses Supabase Auth if its supported flow meets requirements; provider
    configuration, expiry, rate limits, and recovery details remain OPEN.
-   [x] Single-institute behavior is confirmed: one institute, one
    brand, one admin organization. Multi-institute support is outside
    the confirmed scope.
-   [x] MVP fee records, payment status tracking and receipt generation
    are confirmed; online payment gateway integration and automatic
    settlement are deferred to a later phase. No provider is needed for
    MVP; select one only if a later gateway is approved. Detailed fee
    rules remain OPEN.
-   [x] MVP Live Classes include scheduling, session details and external
    joining links. Built-in video calling and live streaming are deferred
    to a later phase; provider selection remains OPEN.
-   [x] No Admin destinations are added: MVP fee records are placed
    within Students management; Admin announcement/certificate tooling
    is deferred pending ownership/placement approval; audit records are
    backend-only initially. Detailed implementation remains OPEN.
-   [x] Separate Supabase development and staging projects are planned;
    project provisioning and configuration remain OPEN.
-   [x] The proposed minimal schema, role/access defaults, RLS policy
    plan, and security test checklist in Section 10.5 are approved.
    Field-level rules and implementation evidence remain OPEN until
    before migrations and use of real data.
-   [x] D0-10 MVP acceptance gates in Section 10.10 are finalized and
    approved. Day 1 remains gated on the unresolved Figma reference and
    explicit Day 0 sign-off.

**Working principle:** This document is the sole detailed source of
truth. If a requirement changes, record the decision in
`docs/DECISIONS_LOG.md`, update the relevant section here, and only then
change implementation. Do not begin Day 1 until the Day 0 sign-off gate
is explicitly approved.

------------------------------------------------------------------------

# 10. Consolidated project specification

This section consolidates the approved scope, requirements, route
proposals, architecture, and working documentation guidance formerly
captured in separate project documents. It supplements the original
vision, technology decisions, portal inventory, and Day 0–10 roadmap
above; it does not authorize unresolved features or business rules.

## 10.1 Current confirmed decisions and project status

- **Product:** one institute, one brand, and one admin organization.
  Multi-institute support and multi-institute billing are outside the
  confirmed scope unless explicitly reconsidered and approved.
- **Web:** Next.js, React, TypeScript.
- **Mobile:** React Native, Expo, TypeScript, with Expo Router as the
  planned mobile navigation technology.
- **Backend:** Supabase is the shared backend for web and mobile:
  PostgreSQL, Auth, Storage, RLS, and Edge Functions when required.
- **Portals:** Admin, Teacher, Student, Parent. The 50 agreed portal
  destinations in Section 4 apply to the responsive web portals.
  For the approved mobile Admin demo (D0-21), all nine Admin destinations
  are in scope with mobile navigation and core workflows backed by the
  shared business logic. The demo uses persistent device-local storage
  only; Supabase integration is not part of this task and the demo is not
  production-ready. D0-22 extends this scope to Admin website UI/workflow
  parity, adapted for mobile. Web and device-local demo records remain
  separate; cross-platform synchronization is deferred until an approved
  shared backend is connected. Teacher Portal and other mobile portals
  remain out of scope.
- **Public website baseline:** Home, About, Courses, Contact/Inquiry.
  Keep these as the only MVP public pages; additional pages require
  approval. Detailed page content and inquiry workflow remain OPEN.
- **Account and Parent access:** Admin manages Teacher and Student
  accounts through secure invitations and user-set passwords. The
  project owner manually provisions the first Admin through trusted
  Supabase project administration; public signup is disabled. Parents
  verify through email or phone OTP, and authorized staff verify the
  parent-child relationship before linking. Exact setup details remain
  OPEN as listed in Section 10.8.
- **MVP supporting workflows:** Fee records, payment status tracking and
  receipt generation; Live Classes scheduling, session details and
  external joining links. Online payment gateway integration, automatic
  settlement, built-in video calling and live streaming are deferred.
- **Current repository state:** Initial folder skeleton and project
  documentation only. No application features, business logic,
  installed dependencies, configured backend, or credentials have been
  added. Day 1 remains gated on explicit Day 0 sign-off.

## 10.2 Project scope and functional requirements

### In scope

- Public institute information, course information, and contact/inquiry
  entry points.
- Responsive web application with role-aware navigation for all 50
  agreed destinations, implemented to approved MVP depth.
- Expo mobile development preview. For D0-21, the current Admin demo
  covers the nine Admin destinations with persistent device-local demo
  storage and no Supabase connection; later approved integration must use
  the same Supabase project as web.
- Core institute workflows, authentication and authorization, private
  study materials, automated tests, security/RLS checks, staging
  deployment, and handover.
- MVP fee records, payment status tracking and receipt generation follow
  the approved defaults in D0-05. Online payment gateway integration and
  automatic settlement are deferred; no payment provider is needed for
  MVP. Select a provider only if a later gateway is approved.

### Functional requirements

1. Provide login/logout and route users to the portal appropriate to
   their authenticated role.
2. Preserve the portal inventory in Section 4 without adding or
   removing destinations. A page is not complete until workflow,
   permissions, validation, UI states, and acceptance tests are agreed.
3. Connect approved core workflows to the shared Supabase project.
4. Support inquiry handling and inquiry-to-student conversion with
   duplicate protection.
5. Support approved course, batch, teacher-assignment, and student
   enrollment workflows.
6. Support attendance sessions by batch/date, attendance only for valid
   enrolled students, duplicate prevention, and the approved correction
   and audit process.
7. Support Exam Types and Exams, including approved batch/type
   relationships and scheduling/status validation.
8. Provide the public baseline pages and a safe contact/inquiry
   submission path.
9. Support Parent access only to officially verified linked children.
10. Provide the approved mobile login/session flow, shared Supabase
    connectivity, role-aware navigation, and initial screens.
11. Support fee records, payment status tracking and receipt generation
    in the MVP under the approved defaults in D0-05. Online payment
    gateway integration and automatic settlement are deferred to a later
    phase.
12. Support Live Classes scheduling, session details and external joining
    links in the MVP. Built-in video calling and live streaming are
    deferred to a later phase; provider selection remains OPEN.

Workflow details not established by the roadmap remain OPEN; do not
infer field definitions, status transitions, payment rules, or other
business policies.

### Non-functional requirements

- Responsive web experience and accessible reusable UI conventions.
- Strictly shared business rules and one Supabase backend/database for
  web and mobile; no separate backend.
- RLS and trusted server-side checks for authorization; hiding
  navigation is not security.
- Never expose the Supabase `service_role` key in browser or mobile
  code. Use private Storage for protected materials.
- Input validation and applicable loading, empty, success, and error
  states.
- Version-controlled migrations, reviewed schema changes, and tests for
  permitted and denied data access.
- Do not use production data in development. Keep staging separate
  where available.
- Do not skip required tests or weaken security to meet the schedule.

## 10.3 Public website and web route proposals

Paths are proposed web routes, not implementation commitments. The
baseline pages are confirmed; their detailed content and workflows are
OPEN. Additional public pages require approval.

| Page | Proposed route |
| --- | --- |
| Home | `/` |
| About | `/about` |
| Courses | `/courses` |
| Contact/Inquiry | `/contact` |

### Admin — 9 proposed routes

| Destination | Proposed route |
| --- | --- |
| Dashboard | `/admin` |
| Inquiries | `/admin/inquiries` |
| Students | `/admin/students` |
| Teachers | `/admin/teachers` |
| Batches | `/admin/batches` |
| Courses | `/admin/courses` |
| Academic section / Attendance | `/admin/attendance` |
| Exams | `/admin/exams` |
| Exam Types | `/admin/exam-types` |

These are the nine primary Admin destinations. Reference-verified supporting CRUD routes (including nested `/new` routes where the reference provides them) may be added beneath these destinations; they do not add portal destinations.

### Teacher — 17 proposed routes

| Destination | Proposed route |
| --- | --- |
| Dashboard | `/teacher/dashboard` |
| My Batches | `/teacher/my-batches` |
| My Students | `/teacher/my-students` |
| My Timetable | `/teacher/my-timetable` |
| My Courses | `/teacher/my-courses` |
| Course Content | `/teacher/course-content` |
| Attendance | `/teacher/attendance` |
| Study Materials | `/teacher/study-materials` |
| Live Classes | `/teacher/live-classes` |
| Assignments | `/teacher/assignments` |
| Project Evaluation | `/teacher/project-evaluation` |
| Tests & Exams | `/teacher/tests-exams` |
| Results & Performance | `/teacher/results-performance` |
| Doubt Management | `/teacher/doubt-management` |
| Announcements | `/teacher/announcements` |
| Notifications | `/teacher/notifications` |
| My Profile | `/teacher/my-profile` |

### Student — 17 proposed routes

The Dashboard, My Profile, My Courses, My Batches, My Timetable, My Attendance,
Homework & Assignments, Notes & Downloads, Live Classes, Tests & Exams, and My
Results have guarded local Website/Expo views under D0-25 through D0-38. Other
routes and their detailed workflows remain OPEN.

| Destination | Proposed route |
| --- | --- |
| Dashboard | `/student/dashboard` |
| My Courses | `/student/my-courses` |
| My Batches | `/student/my-batches` — implemented under D0-37 |
| My Timetable | `/student/my-timetable` — implemented under D0-28/D0-37; only recorded non-demo schedules are shown |
| My Attendance | `/student/my-attendance` — implemented under D0-32 |
| Homework & Assignments | `/student/homework-assignments` — implemented under D0-38; read-only, with an honest empty state until a Student assignment source is approved |
| Notes & Downloads | `/student/study-materials` |
| Live Classes | `/student/live-classes` — implemented under D0-38; read-only enrolled-Batch sessions and exact recorded external HTTPS links only |
| Tests & Exams | `/student/tests-exams` — implemented under D0-37 |
| My Results | `/student/my-results` |
| Fees & Receipts | `/student/fees-receipts` |
| Ask a Doubt | `/student/ask-a-doubt` |
| My Projects | `/student/my-projects` |
| Certificates | `/student/certificates` |
| Announcements | `/student/announcements` |
| Notifications | Dashboard/header bell popover; no standalone Student route after the 2026-12-10 navigation audit |
| My Profile | `/student/my-profile` |

### Parent — 7 proposed routes

| Destination | Proposed route |
| --- | --- |
| Dashboard | `/parent/dashboard` |
| My Children | `/parent/my-children` |
| Academic Progress | `/parent/academic-progress` |
| Attendance | `/parent/attendance` |
| Exams & Results | `/parent/exams-results` |
| Fees & Payments | `/parent/fees-payments` |
| Communication | `/parent/communication` |

Parent Academic Progress includes courses, batches, timetable,
homework/assignments, projects, and study materials. Parent
Communication includes announcements, teacher communication, and
notifications. Whether these are sections, tabs, or nested routes is
OPEN. Login/callback, error, unauthorized, detail/edit, and route
parameter behavior is OPEN. Proposed route names require review against
approved designs.

Navigation must show only the authenticated role's destinations, but
authorization must be enforced independently by RLS and trusted
server-side checks. Mobile route mapping remains OPEN and is not assumed
to mirror the web route inventory.

## 10.4 Frontend architecture and UI guidelines

### Web

- Next.js + React + TypeScript for the public website and responsive
  authenticated portals. These may share one application with distinct
  route groups, layouts, and access rules.
- Use Tailwind CSS and an accessible reusable component system as
  selected in the master plan.
- Keep public routes separate from protected role-based portal layouts.
- Use Supabase Auth/session handling and the Supabase JavaScript client
  with public client configuration; protect data with RLS and trusted
  server checks.

### Mobile

- React Native + Expo + TypeScript; Expo Router is the planned
  file-based navigation.
- Use the same Supabase project and shared business rules as web.
- The approved Admin mobile demo (D0-21) may use a persistent Expo Go
  compatible local-storage adapter for the existing shared Admin data
  service. This is demo-only, does not add a backend, and must not be
  represented as Supabase integration.
- Expo Go is for development preview, not production distribution.
  Document features that require a development build.

### Shared code and UI

- `packages/shared` is the intended home for approved shared contracts
  and business rules; exact package boundaries are OPEN.
- Apply responsive desktop/tablet/mobile layouts and accessible
  reusable controls.
- Planned component categories include buttons, inputs, selects,
  tables, pagination, cards, dialogs, tabs, badges, alerts, navigation,
  and file upload.
- Planned design work includes colors, typography, spacing, breakpoints,
  icons, borders, shadows, and interaction states. Use the approved
  Admin screenshot for its visible dashboard shell and widgets; other
  exact design tokens, page layouts, and interaction details require
  Figma review and approval. Do not infer unseen content.
- Figma prototype: <https://glue-tech-57689301.figma.site/> (primary
  visual reference when available). Admin dashboard screenshot provided
  by the user on 2026-12-03:
  <https://demo.coaching.edusyn.online/dashboard>. Do not copy
  assets/code without permission.

### Proposed workspace structure

```text
.
|-- .github/
|   `-- copilot-instructions.md
|-- apps/
|   |-- mobile/                 # Expo application
|   `-- web/                    # Next.js public site and portals
|-- docs/
|   `-- DECISIONS_LOG.md        # Required open-decision tracker
|-- packages/
|   `-- shared/                 # Approved shared contracts/rules
|-- supabase/
|   `-- migrations/             # Version-controlled SQL migrations
|-- CLAUDE.md
|-- Coaching_Institute_ERP_10_Day_Master_Plan.md
|-- COPILOT.md
`-- README.md
```

The directories exist as an initial skeleton; the application and
configuration files shown as future intent are not yet implemented.
Day 1 may add only approved workspace configuration, environment
validation, lint/format/type-check configuration, and `.env.example`
files without real secrets. Do not install unnecessary dependencies.

## 10.5 Supabase backend, data, API, and security

### Backend and API strategy

- Supabase is the sole planned backend: PostgreSQL, Auth, Storage, RLS,
  and Edge Functions only when required. NestJS or another standalone
  backend is not approved.
- Web and mobile use the Supabase JavaScript client and the same
  Supabase project. Client access must remain subject to RLS.
- Use Supabase Edge Functions for trusted server-side operations,
  webhooks, or privileged workflows when needed. Never ship
  `service_role` credentials to client applications.
- The public inquiry submission must use a protected server-side
  workflow or a safe Supabase insert policy. The exact approach is
  OPEN.
- No additional REST/GraphQL service, API gateway, or provider is
  selected. Specific function boundaries, request/response contracts,
  rate limits, and error contracts are OPEN and must be approved before
  implementation.

### Approved D0-09 schema defaults

The following is the approved minimal design baseline, not migration
SQL or approval of unspecified fields and workflows. Model one
institute directly: do not add an institute table or `institute_id`.
Use Supabase Auth as the identity source; do not duplicate Teacher or
Student accounts into separate identity tables.

| Table | Approved relationship and constraints |
| --- | --- |
| `profiles` | One profile per `auth.users.id`; account states are `invited`, `active`, and `suspended`. |
| `user_roles` | One role per user, keyed by the profile/Auth user ID; values are Admin, Teacher, Student, or Parent. Users cannot change their own role. |
| `inquiries` | Public submissions are insert-only; Admin may review/manage them. Do not make contact details unique. Converting an inquiry into a Student must be idempotent. Exact fields and retention remain OPEN. |
| `courses`, `batches` | One Course may have many Batches; each Batch references one Course. |
| `teacher_batch_assignments` | Many-to-many Teacher/Batch assignment; unique Teacher/Batch pair. |
| `enrollments` | Many-to-many Student/Batch history; permit at most one active enrollment per pair and retain ended enrollment history. Exact lifecycle remains OPEN. |
| `parent_child_links` | Many-to-many Parent/Student links; unique active pair. Store verifier and verification time together; pending or revoked links grant no access. |
| `attendance_sessions`, `attendance_records` | A session belongs to one Batch and has a date; allow one session per Batch/date. Records reference a session and Student, with one record per session/Student pair. Student must belong to the session's Batch. Attendance statuses are `present` and `absent`. |
| `exam_types`, `exams`, `exam_results` | An Exam Type stores a name only. An Exam stores one Exam Type reference and one Batch reference, plus generated system metadata; no other Exam fields are approved. Do not delete an Exam Type while referenced or an Exam while results reference it. There is one result per Exam/Student pair. Result visibility requires an explicit published state. Other lifecycle values remain OPEN. |
| `fee_records` | Student-linked manual one-time fees use INR, a nonnegative exact-decimal amount, and `unpaid` or `paid` status. Admin alone creates fees and confirms payment; Students may read only their own fees and confirmed receipts; Teachers have no fee access. Generate one receipt only for a confirmed payment, using the existing fee UUID as its unique reference; sequential numbering is not used in the local demo. Production receipt storage/ownership, legal format, and retention remain OPEN. |
| `live_class_sessions` | Session belongs to a Batch and stores schedule/details plus an external joining URL restricted to HTTPS. Allowed hostnames remain OPEN. |
| `audit_events` | Backend-only audit records; no direct client insert, update, or delete. Access and retention remain OPEN. |

Use foreign keys. Deletion/archival behavior remains OPEN except that an
Exam Type may be deleted only when no Exam references it, and an Exam
may be deleted only when no result references it. Protect historical
records from accidental cascading deletion and do not implement other
irreversible deletes until the behavior is approved. Exact
column sets, indexes, and field validation beyond the constraints above
remain OPEN for the relevant workflow review. The
following domains remain candidates, not approved MVP tables or removed
requirements: assignments/submissions, study materials, announcements,
notifications, certificates, and doubt/project workflows. Confirm their
portal workflow and ownership before implementation.

### Approved role/access matrix and RLS policy plan

RLS is enabled on every exposed table and Storage object, with
default-deny behavior. Policies use authenticated identity and trusted
role/assignment/link records, not user-editable metadata or UI
visibility. Trusted server-side checks complement RLS; they do not
replace it.

| Actor | Allowed access |
| --- | --- |
| Public/unauthenticated | Submit an inquiry through a constrained insert path only; no access to portal data. |
| Admin | Manage approved operational records and Teacher/Student accounts. Admin is the initial parent-child verifier; adding other verifier staff requires explicit authorization. Role/account-state changes use a trusted path, not self-service client updates. |
| Teacher | Read only permitted data linked to assigned Batches. Current writes are assignment-scoped Attendance marks on existing sessions, Live Classes session details/links, and the narrowly approved Website self-attendance mark in D6-09. No Teacher delete or publish permission is granted; all other writes and unapproved fields default-deny. See the 17-module matrix in `docs/TEACHER_WORKFLOW_1_AUDIT.md`; broader permissions require D6-02 approval. |
| Student | Read own profile, enrollments, attendance, fees, and permitted course/batch content. Read own exam results only when published. No access to another Student's records. |
| Parent | Read only verified, active linked children's permitted records and published results. Parent cannot create, verify, alter, or revoke a link or write a child's records. |

### D6-09 — Teacher self-attendance (local Website only)

The signed-in Teacher may mark their own staff attendance Present or Absent
once per local calendar date from `/teacher/dashboard`. Save the date and ISO
timestamp to the existing Admin-visible Teacher attendance record. Show the
saved status/time and prevent the Teacher from changing an existing same-day
record. This does not mark students or sessions, create Attendance sessions,
or extend to Expo, Supabase, or other Teacher permissions. Admin's existing
attendance management remains unchanged.

Apply those boundaries at table and row level: inquiry access is
Admin-only after public submission; enrollment writes and parent-link
verification are Admin-only; teachers are constrained by their
assignment rows; Student access is constrained to their own user ID and
enrollments; Parent access requires a verified, unrevoked
`parent_child_links` row. Fee records are writable by Admin only.
Attendance and Live Classes writes are limited to Admin or the assigned
Teacher. Results are readable by Students/Parents only after
publication; any non-Admin result-writing permission remains OPEN.
Audit events are server-written only. Keep receipts and other protected
files private and apply matching ownership checks to Storage.

### Approved security test checklist

- Verify RLS is enabled and default-deny applies to every exposed table
  and Storage bucket; anonymous access is limited to inquiry submission.
- For each role, test allowed and denied reads/writes, including direct
  requests that bypass the UI.
- Verify Teachers cannot access unassigned Batches or their Students;
  Students cannot access other Students' data; Parents cannot access
  unverified, revoked, or unrelated children.
- Verify pending Parent-child links grant no access and only the
  authorized verifier can verify or revoke links.
- Verify unpublished results are hidden from Students and Parents;
  published results remain limited to the relevant Student/verified
  Parent.
- Verify only Admin can manage fee records and only recorded payments
  produce receipts; verify receipts and other protected files cannot be
  fetched across ownership boundaries.
- Verify role/account-state escalation, self-assignment, public signup,
  unauthorized inquiry reads, and client-side audit writes are denied.
- Verify duplicate Teacher/Batch assignment pairs, active
  enrollment/link pairs, attendance records, and exam results are
  rejected by database constraints.
- Verify no `service_role` credential is present in web/mobile bundles
  or client configuration. Implement and pass these tests before
  migrations are used with real data.

### Authentication, authorization, and RLS

- Supabase Auth handles login, sessions, and supported OTP flows.
- Admin creates and manages Teacher and Student accounts through secure
  invitations; each user sets their own password. Admin may activate or
  suspend these accounts and initiate account recovery.
- The project owner manually provisions the first Admin through trusted
  Supabase project administration; public signup is disabled. Exact
  bootstrap setup remains OPEN. Admin account provisioning beyond the
  confirmed Teacher and Student account management, Parent account
  provisioning, and additional authentication methods remain OPEN.
- The four roles are Admin, Teacher, Student, Parent, with one role per
  user. The approved role/access matrix above defines the default
  boundaries; additional permissions remain OPEN.
- Teachers may access only assigned batches and permitted student data.
- Students may access their own permitted records and content available
  to their enrolled courses/batches.
- Parents must verify using email or phone OTP. Admin or authorized
  staff must verify the parent-child relationship before linking.
- Parents may access only officially verified linked children.
- Enforce this parent-child access boundary through RLS and trusted
  server-side authorization.
- Prefer Supabase Auth for email/phone OTP if its supported flow meets
  requirements. Provider configuration, expiry, rate limits, and
  account recovery details remain OPEN.
- Enforce role-based authorization through PostgreSQL RLS and trusted
  server-side checks, not only in the UI. The policy plan and security
  test checklist above are approved; implementation and passing test
  evidence are required before real data is used.
- Keep protected Storage private and test upload/download policies.
- Never use production data in development; never expose
  `service_role` in web/mobile code.
- Cross-institute isolation checks mentioned in the original roadmap are
  conditional on multi-institute scope being explicitly approved later;
  they do not authorize multi-tenant features in the confirmed
  single-institute product.

## 10.6 Integrations and external services

| Service/integration | Status |
| --- | --- |
| Supabase project | Shared backend; separate development and staging projects confirmed. Provisioning/configuration OPEN; do not use production data in development. |
| Git/GitHub | Private repository under an institute-controlled account is required; creation and local linkage DEFERRED until the final project stage. Verify ownership before connecting. |
| Next.js-compatible web host | Use one provider; provider and deployment configuration OPEN until deployment constraints are reviewed. |
| Figma design reference | Did not render during Day 0 review; accessibility and Figma-dependent details remain OPEN. Request an accessible reference. |
| Admin dashboard reference | User-provided authenticated Edusyn dashboard screenshot (2026-12-03) is the primary visual reference for the Admin dashboard shell and visible widgets; not a complete specification. |
| Payment provider | No provider for MVP; select only if a later gateway is approved. |
| Online payment gateway integration and automatic settlement | Deferred to a later phase |
| Live-class provider | No integrated provider for MVP; external joining links are provider-neutral. Provider selection OPEN; built-in video calling and live streaming deferred. |
| Parent OTP delivery/configuration | Prefer Supabase Auth if its supported email/phone OTP flow meets requirements; provider configuration, expiry, rate limits and recovery OPEN. |
| Email/SMS/notification delivery providers | OPEN |
| Error monitoring/logging provider and operational owner | Use host-native logging initially where suitable; provider and operational owner OPEN. |
| Backup/recovery process and responsibility | OPEN; verify before staging release |

Do not add an external service or assume it is configured without
approval. Provider selection must include security, environment, cost,
and operational requirements as applicable.

## 10.7 Testing, deployment, and maintenance

### Testing

- Planned tools: Vitest/Jest and Playwright; final selection is OPEN.
- Add unit, integration, and end-to-end coverage appropriate to each
  approved workflow.
- Test RLS allowed/denied access, cross-role boundaries, verified
  parent-child access, private file access, and duplicate/integrity
  protections.
- Test responsive web layouts, supported browsers/devices, mobile
  behavior and Expo Go limitations.
- Test form validation, network failures, loading/empty/error states.
- Run lint, TypeScript checks, dependency/security checks, required
  tests, and production builds; do not suppress failures.

### Environments and release

- Use separate development and staging Supabase projects; provisioning
  and configuration remain OPEN. Never use production data in
  development.
- Apply reviewed version-controlled migrations; configure Auth URLs,
  redirect URLs, OTP and private Storage policies as required.
- Configure web hosting, allowed origins, and environment variables
  without committing secrets. Expo staging configuration must use
  client-safe credentials.
- Run role-based staging smoke tests. Do not claim deployment without
  evidence.

### Maintenance and operations

- Document setup, environment, migration, seed, test, and deployment
  commands in the README after Day 1 setup is approved.
- Track known issues, deferred features, API/data-model changes, and
  release notes in this master plan; keep unresolved decision status in
  `docs/DECISIONS_LOG.md`.
- Define monitoring, logging, operational ownership, backup, and
  recovery before release; owners/providers remain OPEN.
- Preserve migrations and stable Git milestones. Never change schema
  without a migration and documentation update.

## 10.8 Open decisions register

Items remain OPEN until explicitly decided or deferred. The companion
`docs/DECISIONS_LOG.md` tracks their status; this table is the project
scope reference.

| ID | Topic | Current status |
| --- | --- | --- |
| D0-01 | Public site | Confirmed MVP: Home, About, Courses, Contact/Inquiry only; no additional pages without approval. Detailed content and inquiry workflow OPEN. |
| D0-02 | Institute boundaries | Confirmed: single institute, one brand, one admin organization. |
| D0-03 | Teacher/Student accounts | Production decision remains: Admin creates/manages Teacher and Student accounts via secure invitations and user-set passwords; first Admin is manually provisioned through trusted Supabase project administration; public signup disabled. Production invitations, session handling, recovery, extra Admins and revocation remain OPEN. The separate local-only prototype is recorded in D0-23 and does not replace these requirements. |
| D0-04 | Parent access | Confirmed: parent verifies by email or phone OTP; Admin or authorized staff verify the parent-child relationship before linking; parents access only verified linked children, enforced through RLS and trusted server-side authorization. Prefer Supabase Auth if supported flow meets requirements; provider configuration, expiry, rate limits, and recovery OPEN. |
| D0-05 | Fees/payments | Approved MVP defaults: INR; manual one-time fee records; Admin-only fee creation and payment confirmation; Students have read-only access to their own fees and confirmed receipts; Teachers have no fee access. No due dates, recurring fee records, payment gateway, automatic settlement, or persisted receipt files in this local demo. Each confirmed fee has one receipt identified by its existing unique fee UUID; no sequential receipt number is used. Website localStorage and Expo SQLite remain independent. D0-47 separately approves monthly/yearly Course catalog rates as display-only metadata; they never create FeeRecords or change Dashboard revenue. Production receipt storage/ownership, legal receipt format, retention period, and any sequential-number requirement remain OPEN. |
| D0-06 | Live classes | Confirmed MVP: scheduling, session details, and external joining links. Built-in video calling and live streaming deferred to a later phase. Provider selection OPEN. |
| D0-07 | Admin supporting capabilities | No additional Admin destinations. MVP fee records placed within Students management. Admin announcement/certificate tooling deferred pending ownership/placement approval. Audit records backend-only initially; access, retention and implementation OPEN. |
| D0-08 | Supabase environments | Separate development and staging projects confirmed; provisioning and configuration OPEN. Never use production data in development. |
| D0-09 | Database/security | Approved minimal schema defaults, relationships/constraints, role/access matrix, RLS policy plan and security test checklist are in Section 10.5. Day 2 local drafts and disposable PostgreSQL 16 tests passed as summarized above; this is a PARTIAL PASS, not full Supabase integration or production readiness. Field-level rules and project-specific evidence remain OPEN; never expose `service_role` in client apps. |
| D0-10 | Day 0 gate | MVP acceptance gates in Section 10.10 are finalized and approved. Day 1 requires explicit Day 0 sign-off; that sign-off was recorded on 2026-12-02. The Admin dashboard screenshot was provided on 2026-12-03; Figma-dependent design details remain OPEN. |
| D0-11 | Routes | Preserve the 50 proposed portal routes and four public routes; Admin Dashboard route `/admin` and Attendance route `/admin/attendance` confirmed by user. Other final names, screen mapping and mobile route mapping OPEN. |
| D0-12 | External services | Use Supabase Auth where suitable; defer payment/video integrations. Select one Next.js-compatible host, use host-native logging initially where suitable, and assign an operational owner before deployment. Host, OTP configuration, payment/live-class provider details, monitoring and owner OPEN. |
| D0-13 | Repository | GitHub repository creation and local linkage DEFERRED until the final project stage. When created, it must be private under an institute-controlled GitHub account; verify ownership and do not connect to similarly named repositories without confirmation. |
| D0-14 | Design references | User-provided authenticated Edusyn dashboard screenshot (2026-12-03) remains the primary Admin dashboard reference. The Figma Make site became accessible on 2026-12-04; the 17 Teacher destinations were audited in `docs/TEACHER_WORKFLOW_1_AUDIT.md`. Other reference details and all unapproved workflows remain OPEN. Treat prototype data/actions as fictional/simulated; do not copy source/assets or infer permissions. |
| D0-15 | Attendance workflow | Attendance sessions use Batch + date, with one session per Batch/date. Admin marking statuses are `present` and `absent`. The Admin route is `/admin/attendance`. Confirmed by user on 2026-12-03. |
| D0-16 | Exam Types | Exam Types store a name only. Admin may delete an Exam Type only when no Exam references it. Admin route is `/admin/exam-types`. Confirmed by user on 2026-12-03. |
| D0-17 | Exams | Implement reference-verified Exam form and list metadata in the browser-local demo model, preserving existing Exam Type and Batch references. Batch may be optional where the reference marks it optional. Admin may delete an Exam only when no results reference it. Do not build result entry, publishing, or other result workflows in this module. Admin route is `/admin/exams`. |
| D0-18 | Authenticated Admin reference parity | User approved matching the authenticated Edusyn demo's visible Admin forms, tables, dialogs, filters, and workflows across the existing nine primary destinations, including supporting nested CRUD routes such as `/new` where verified. Extend only the versioned browser-local demo model for verified fields and preserve existing localStorage records. This does not alter the approved Supabase schema or authorize new dependencies or portal destinations. Never store account passwords in localStorage. | Approved by user on 2026-12-03; nested CRUD routes explicitly approved on 2026-12-03. |
| D0-19 | Remaining reference verification | OPEN: Workflow 4 rechecked the local Admin navigation and all nine primary pages at mobile (390×844), tablet (768×1024), and desktop (1440×900) in Dark and Light themes; no document-level horizontal overflow was observed. The Enquiries mobile summary retained its verified two-column layout. Create screens for Enquiry, Student, Teacher, Batch, Course, and Attendance plus the Exam Type dialog were opened without submitting; the Exam create action was disabled until prerequisite records exist. No records were changed, and the preview was restored to 1440×900 and its original Dark theme. The authenticated Edusyn Enquiries page rendered, but tenant/resource requests returned HTTP 429 and a CSP-blocked worker prevented further reliable reference verification. Edit/detail workflows and reference parity outside directly visible content remain OPEN. D0-47 separately approves Course subject, duration, and rate metadata; Course status and Batch status remain absent from the approved local schema. Exam lifecycle classification rules and additional Attendance tabs remain unverified. Keep these OPEN; do not infer missing behavior or implement exam results entry/publishing. The local Inquiry schema is v8 with backward-compatible v7 migration for verified Gender/Guardian relation fields and optional email. |
| D0-20 | Browser-local training demo seed | Workflow 2 authorizes additive fictional local demo data only: 10 AI/IT courses, 8 students, 3 teachers, 10 related batches, teacher assignments, and student enrollments. Preserve existing records and use a separate one-time seed marker; this does not authorize Supabase seed data or expand exam-result scope. | Approved for local demo use; implemented additively and idempotently |
| D0-21 | Expo Go Admin demo scope | The user approved implementing all nine existing Admin destinations in the mobile Expo app with mobile-friendly navigation and core workflows. Reuse `packages/shared` Admin business logic and demo data; persist the demo locally with an Expo Go-compatible storage adapter. No Supabase connection or new business rules are approved for this task. Preserve the web portal and do not start Teacher Portal. This local demo is not production-ready and does not change Supabase as the eventual shared backend. | Approved by user on 2026-12-04. |
| D0-22 | Admin web/mobile parity | Match the current Admin website's visual identity and all nine modules in the Expo app, adapting layout for mobile while keeping the same user-visible features, actions, validation, and shared Admin business rules. No Supabase integration or Teacher Portal is included. Web localStorage and device-local SQLite remain separate demo stores; cross-platform synchronization remains deferred. Preserve current web behavior. | Approved by user on 2026-12-04. |
| D0-23 | Unified local Admin/Teacher authentication | Historical local-prototype decision: one Email + Password form with no role selector; PBKDF2 verifiers in local stores and local session routing. This was not a trusted security boundary or the production authentication design. | Superseded for Website and Expo Go login by D0-35. Local password-verifier administration remains disconnected from Supabase Auth and is OPEN for a separately approved account-management workflow. |
| D0-24 | Student Login & Foundation Audit — Step 1 | Add exactly one fictional, additive local demo Student (`STU-DEMO-001`) in each independent local demo store, linked to the existing Mathematics course and a dedicated Student demo Batch with no Teacher assignment. Provide a clearly labelled, development-only Demo Student Login that creates a Student-role session using the existing Website `sessionStorage` / Expo SecureStore session mechanism; session restoration validates the active Student record and its dedicated enrollment. Preserve all pre-existing data and do not change Admin/Teacher credentials, password hashing, or role checks. Only if this demo Student has a legacy Teacher-assigned enrollment from a prior Step 1 run, has no related inquiry/attendance/fee/result records, and lacks the dedicated enrollment, move that single demo enrollment to the Student-only Batch; never alter other records. The additive Student-only Batch avoids changing Teacher assignments or roster data. Implement only a minimal guarded `/student/dashboard` landing in Website and Expo to confirm identity, enrollment, and isolation; no dashboard widgets or Student workflows. This passwordless demo shortcut is not production authentication; D0-03 remains authoritative. | Approved for Step 1 by the user; implementation details and remaining workflows are documented in `docs/STUDENT_LOGIN_FOUNDATION_AUDIT.md`. |
| D0-25 | Student Dashboard — Step 2 | Implement a responsive Website + Expo Student Dashboard using only the signed-in Student's local profile, enrollments, enrolled batches/courses, own attendance marks, and scheduled exams attached to enrolled courses/batches. Include profile summary, attendance, enrolled courses, upcoming classes/exams, assignments, announcements, and functional quick links. Show honest empty states when no Student-scoped records exist, except for the narrowly approved, visibly labelled `STU-DEMO-001` Dashboard-only demo records in D0-29. Do not fabricate Figma prototype metrics, performance, grades, or result publication. Keep the existing guarded Student login/session and Admin/Teacher modules unchanged. Use shared local data rules; no Supabase, new backend, or dependency. Update the Student audit. Stop before implementing any other Student route or workflow. | Approved for Step 2 by the user; source, data boundaries, and open items are documented in `docs/STUDENT_LOGIN_FOUNDATION_AUDIT.md`. The demo-data exception is narrowly approved in D0-29. |
| D0-26 | Student My Profile — Step 3 | Add the guarded `/student/my-profile` Website view and reachable Expo profile view for the signed-in active Student. Use shared local selectors to show only that Student's profile, contact/admission information, own course/batch enrollments, and safe account details; preserve Website and Expo local data, and omit credentials, sessions, guardian data, internal IDs, and other Students. Include responsive layouts and honest empty values. Student self-editing is permitted only for an explicitly approved field allowlist, with validation and save confirmation; since no allowlist is approved, keep this step read-only and record the edit scope OPEN. No Supabase, dependencies, new backend, or next Student page. | Approved for Step 3 by the user; Website and Expo read-only profile views implemented. Editable-field allowlist and save workflow remain OPEN pending explicit approval. |
| D0-27 | Student My Courses & Course Content — Step 4 | Add a guarded `/student/my-courses` Website page and reachable Expo view using only the signed-in Student's existing enrollment-linked course/batch records. Support course search/category filtering, course/batch details, and course-content navigation with honest loading, error, and empty states. Show progress only if real completion records exist; do not generate or reuse synthetic Teacher demo modules/resources. No such Student content or lesson-completion records currently exist, so show no modules/resources and no progress figures until approved real records are available. No Supabase, dependencies, fake data, additional Student routes, or next workflow. | Approved for Step 4 by the user; Website and Expo course views implemented with scoped local data. Student course-content and completion models remain absent, so content/progress show explicit empty/unavailable states. |
| D0-28 | Student My Timetable — Step 5 | Add a guarded `/student/my-timetable` Website page and reachable Expo view for the signed-in Student. Show day/week schedules with date navigation and read-only class details, using only existing sessions linked to enrolled Batches; include Teacher, classroom/online link, and status only where recorded or safely derived. Add a minimal, separately persisted fictional schedule for `STU-DEMO-001` only when its dedicated Batch has no sessions and no timetable seed exists. Do not edit core records or Teacher rosters; no create/edit/delete controls, Supabase, dependencies, or Step 6. Preserve the existing Student portal visual system. | Approved for Step 5 by the user; implementation uses the existing Student visual system and scoped selectors. No video file was attached; the accessible Figma timetable page is a simulated management-style table, so video-specific details remain OPEN. Validation is recorded in [Student login foundation audit](./docs/STUDENT_LOGIN_FOUNDATION_AUDIT.md). |
| D0-29 | Student Dashboard correction | Correct the existing Website + Expo Student Dashboard only, preserving its visual structure and quick links. Use the authenticated Student's own profile, Grade/Class, enrollments, recorded attendance, enrolled-batch timetable, and scheduled exams. For active `STU-DEMO-001` only, add clearly labelled records in a separate versioned local store only where actual dashboard data is missing: scheduled exam metadata without results, one assignment, and one announcement. The earlier demo attendance exception is superseded by D0-32; show actual recorded attendance only. Existing Attendance/Exam data takes precedence; never alter Admin/Teacher data or show demo records to other Students. Do not invent grades/results, add pages/workflows, use Supabase, or add dependencies. Website localStorage and Expo SQLite remain separate local stores. | Approved by the user for this correction; exact seed rules and validation are recorded in [Student login foundation audit](./docs/STUDENT_LOGIN_FOUNDATION_AUDIT.md). D0-32 supersedes only the synthetic attendance portion; the other narrowly labelled `STU-DEMO-001` dashboard records remain. |
| D0-30 | Student Notes & Downloads — Step 6 | Add the existing planned `/student/study-materials` Website route and reachable Expo screen using the authenticated Student's enrolled courses/batches only. Support search and category/course filtering, and organize actual published resources by Course, Subject, Chapter, and Topic. Show name, format, size, and upload date only when present; preview/download only from verified real Student-accessible files. Preserve the Student portal UI system; no fake files/URLs, Teacher-private metadata/files, Supabase, dependencies, other Student workflows, or Step 7. The current model has no Student-published file catalog or accessible files, and the accessible Figma materials are simulated; until a real authorized source exists, show an honest empty state and no file actions, record the source and video-reference gaps OPEN. | Approved by the user for Step 6; Website/Expo page implementation and current data/reference limitations are documented in [Student login foundation audit](./docs/STUDENT_LOGIN_FOUNDATION_AUDIT.md). Step 7 was separately approved and recorded under D0-31. |
| D0-31 | Student Test Results — Step 7 | Add guarded Website `/student/my-results` and reachable Expo Student view. Use the authenticated Student identity and enrolled courses only; show only published results. The existing local model contains result references but no marks or published state, so do not treat references as scores. Add clearly labelled read-only demo assessments for `STU-DEMO-001` only, tied to the existing Mathematics demo enrollment; calculate totals/percentages from subject marks and show history/performance charts. Other Students receive an honest no-published-results state. Preserve the Student portal UI, Admin/Teacher data, and local stores; no result-entry/publishing workflow, Supabase, new dependency, or next module. | Approved by the user on 2026-12-05; implemented using shared enrollment-scoped demo result data and read-only Website/Expo views. |
| D0-32 | Student Attendance + Navigation Enhancement | Add the planned `/student/my-attendance` Website page and reachable Expo view with daily and monthly-calendar modes, date/month navigation, course/Batch filters, date-wise marked statuses, session details, monthly percentage, and day totals. Read only existing `attendanceRecords` for the authenticated Student and sessions in that Student's enrolled Batches. Never infer absence from an unmarked session, generate demo attendance, or alter existing data. Percentage uses recorded session marks; working/present/absent day counts use unique marked dates, with dates containing both statuses identified separately as mixed. Add a responsive Student hamburger/sidebar/drawer with active-page indication and navigation to existing Student views, keeping Website and Expo local stores and business rules separate. Preserve Admin/Teacher data and behavior; no Supabase, dependencies, or other modules. | Approved and implemented on 2026-12-05. D0-32 supersedes D0-29's narrowly authorized synthetic Student attendance display/seed; legacy demo attendance values are preserved in local storage but are no longer created or shown. |
| D6-01 | Teacher permission baseline | RESOLVED conservatively after audit-only Workflow 1. The 17-module View/Create/Edit/Delete/Publish matrix is in `docs/TEACHER_WORKFLOW_1_AUDIT.md`: assigned-Batch-scoped permitted reads; Attendance marks for an existing authorized session and Live Class session details/links are the only scoped write grants; no Teacher delete/publish grant; all other unapproved fields and writes default-deny. Website and Expo Live Classes use assigned-Batch list/detail views and the existing shared create/edit validation; no lifecycle, publish, delete, or video permissions were added. Assignments display only existing fictional assigned-Batch title/course/due-date metadata with read-only detail views; submission, grading, upload, and edit actions remain unavailable. Lifecycle tabs remain approval-gated; the existing local sample data has no submission counts. Project Evaluation displays only existing assigned-Batch title/course/due-date metadata with read-only details; submission, evidence, grading, rubric, upload, edit, and moderation actions remain unavailable. Tests & Exams reads only existing scheduled metadata linked to an assigned Batch and its course, using shared search, course/Batch/month filters, and read-only details; lifecycle filters are omitted and no exam records currently exist in the local demo. Creation, editing, publishing, attempts, mark entry, and results remain unavailable. For the local Teacher Attendance demo, the owner explicitly approved Present/Absent marking and same-scope corrections only. No Attendance session creation or export. |
| D6-02 | Teacher permission extensions | OPEN except for the narrow local Attendance approval recorded in D6-01: no session creation, statuses beyond Present/Absent, or calculation/export rules are approved; broader correction rules remain open. Other approval-gated scope includes student-field allowlist (including PII/fees); lesson text, draft/unpublished content, private material file access/download/upload; assignment/submission/review/grading and project rubrics; Teacher exam/result viewing, entry, correction, or publishing; doubt visibility/actions/retention; announcement audiences/authoring; notification payload/delivery/read-state/preferences; profile self-edit/password/session fields; timetable recurrence/timezone and Live Class lifecycle/link rules. The read-only Website Teacher Profile field allowlist (identity/employment fields only, using existing records) is approved under D6-10; all other profile fields and workflows remain open. Keep unapproved capabilities denied. The separate Admin-only grant in D0-36 does not grant Teachers result access or change this default-deny rule. D0-23 approves sign-in/logout only and does not expand Teacher Profile self-edit. D6-05 approves only fictional published metadata for the local demo. See the D6-01 matrix in `docs/TEACHER_WORKFLOW_1_AUDIT.md`. |
| D6-03 | Local Teacher demo identity | Replaced by the unified local login in D0-23. The passwordless chooser and switching are removed; the authenticated Teacher session resolves one active Teacher ID and retains assigned-Batch scoping. |
| D6-04 | Local Admin-managed Teacher sign-in | The historical local credential editor writes only a local PBKDF2 verifier; it cannot change a Supabase Auth password. | OPEN — do not present local verifier changes as Supabase password changes; any trusted account-management workflow requires separate approval and server-side authorization. |
| D6-05 | Teacher course content and material demo metadata | Approve fictional, read-only local-demo metadata for assigned Batches only: published module/lesson title, duration, resource count, and Published state; material name, type, course, and Batch. No lesson text, files, downloads, uploads, edits, deletes, or publishing. This does not authorize real content/storage access or change D6-01's default-deny rules. | APPROVED by owner on 2026-12-04; implemented across Course Content and Study Materials on Website and Expo. |
| D0-34 | Expo Go PBKDF2 login performance | The local PBKDF2 verifier is no longer used for Website or Expo Go login. Supabase Auth verifies login passwords; PBKDF2 is not reduced or used as a fallback authentication path. | Superseded for login by D0-35. Physical Expo Go login testing remains unverified; local Admin credential editing still writes a local verifier only. |
| D0-35 | Website + Expo Go Supabase demo login | Use the same configured Supabase project for the three already-provisioned Admin, Teacher, and Student demo accounts. Authenticate with Supabase Auth; derive the portal role from the authenticated user's own `user_roles` and active `profiles` rows under RLS. Keep ERP data local, keep secrets out of source, and do not create accounts from either client. Local demo identity mapping is limited to the existing Teacher and `STU-DEMO-001` records. | APPROVED by the user for this narrow login change. Account/password/role status was not independently verified. Admin-managed local Teacher password changes do not update Supabase Auth and remain OPEN under D6-04. |
| D0-36 | Admin-only Result Management | Add a separate Admin-only workflow for entering, reviewing, and explicitly publishing total marks for existing Exams; do not add result entry or publishing to the `/admin/exams` module, whose D0-17 scope remains Exam metadata and references only. Admins may create/edit drafts, then explicitly publish. Students may read only their own published results for enrolled courses; drafts and other Students' results are not visible. Link each result to its existing Exam and Student; use the Exam's existing title/date/course/Batch/maximum marks, store marks obtained, and derive percentage to one decimal place. MVP eligibility requires an existing Batch, positive total marks, matching Exam/Batch course where set, and an active Student enrolled in that Batch. Exams without an eligible Batch/maximum are not result-entry eligible. No subject marks, grades, ranks, pass/fail, or post-publication edits. Preserve existing records and demo results. Teacher access to result reads, entry, correction, and publishing remains disabled under D6-02. Implemented on Website (`/admin/results`) and Expo as a separate Admin Results module, using an additive versioned local key in each existing local store; no existing-store migration, Supabase, or database/schema change. | Approved and implemented on 2026-12-07. OPEN for any later expansion: subject-level marks, absent/withheld/invalidated attempts, post-publication correction/withdrawal and audit history, bulk import, Student notification, and production data model/RLS/trusted authorization/Supabase synchronization. |
| D0-37 | Student My Batches, Timetable & Tests — Phase 3 Step 2 | Add guarded Website `/student/my-batches` and `/student/tests-exams` pages and reachable Expo screens. My Batches is read-only and uses only the signed-in Student's enrollment-linked Course/Batch names, codes, and recorded dates; it exposes no roster, Teacher, or other Student information. Tests & Exams is read-only and lists only recorded upcoming exams for the Student's enrolled Courses/Batches, with search/course filters; test attempts, marks entry, grades, ranks, pass/fail, and result publishing are outside scope, and published results remain under D0-36. Refine both `/student/my-timetable` views with day/week navigation, date, search, Course and Batch filters, and read-only details. Display recorded non-demo local timetable entries and existing enrolled-Batch sessions only; do not seed/show D0-28 demo timetable rows from this route, but preserve all stored rows and leave other Dashboard behavior unchanged. Add Website and Expo navigation. Preserve D0-17 Exams boundaries, D6-02 Teacher restrictions, existing local data and role guards. Use current Website localStorage and Expo SQLite architecture; no Supabase, migration, new backend, or database change. | Approved and implemented on 2026-12-07. OPEN: test-taking/attempt rules, result/notification expansion, and Batch lifecycle/status details absent from the current Student-safe selector. |
| D0-38 | Student Assignments & Live Classes — Phase 3 Step 3 | Add guarded Website `/student/homework-assignments` and Expo Student views. Assignments are read-only and use actual Student records only; call the existing dashboard selector without its demo-storage argument and exclude demo entries so D0-29's narrowly authorized Dashboard-only assignment remains Dashboard-only. The current model has no Student assignment source, so show an honest empty state; search, Course/Batch, and exact due-date filters operate only on verified records if a source is later approved. Do not add assignment creation, uploads, submissions, status, grading, or feedback. Live Classes reads existing local session metadata and returns only sessions for the authenticated active Student's enrolled Batches; include search, Course/Batch/date/start-time filters and read-only details. Expose only an exact already-recorded HTTPS external link; do not generate URLs, embed meetings, infer availability, or add schedule/edit actions. Preserve local data and Student role checks; do not change Teacher workflows or D6-02, D0-17 Exams, D0-29 demo boundaries, or D0-06's deferred built-in video. Keep unresolved assignment source/content/submission/grading rules and Live Class provider/host, visibility, availability, cancellation, recurrence/timezone, and link-launch policies OPEN. Reuse Website localStorage and Expo SQLite; no Supabase, migration, database, or new backend. | Approved and implemented on 2026-12-07. OPEN: Student assignment source and fields, content/files, submission and grading/feedback rules; Live Class provider/host allowlist, link-launch/visibility rules, lifecycle, recurrence/timezone, and cancellation behavior. |
| D0-39 | Student Portal Cross-Platform Verification — Phase 3 Step 4 | Verify the existing Student Fees & Receipts, Dashboard, My Batches, Timetable, Tests, Assignments, Live Classes, and navigation on Website and Expo. Preserve active-Student data scoping, existing demo data, role permissions, and approved workflows; do not add features, alter data, or change Supabase configuration/schema. Apply only audit fixes: correct the Expo paid-receipt-unavailable message, route the Expo Dashboard Assignments shortcut to its dedicated page, and make Student assignment/live-class filter styles responsive at desktop, tablet, and mobile widths. Add focused shared-selector tests. | Approved and completed on 2026-12-07. Lint, typecheck, Website build, Expo Android export, and focused shared tests passed. Signed-in browser UI and physical Expo Go interaction remain unverified without an authorized Student session/device. OPEN decisions from D0-05, D0-37, and D0-38 remain unchanged. |
| D0-40 | Admin Dashboard Enhancement | On Website and Expo Go, summarize Paid/Unpaid fee counts and exact amounts from existing local fee records and Present/Absent counts from existing attendance marks only. Never infer absence from unmarked sessions, calculate overdue status, or add demo records. Add a shortcut that opens the existing D0-33 Batch Report. Quick Actions go directly to approved workflows; fee collection prompts for a Student because fees are Student-scoped. Preserve Website localStorage and Expo SQLite records; no new destination, Supabase change, schema, or migration. | Approved by the user on 2026-12-08 and implemented with shared local summary logic. |
| D0-41 | Admin Admissions Trend | Website and Expo Go show a monthly admissions chart for the latest 12 calendar months using only Students' explicit, valid `joinDate` values. Exclude missing, invalid, and future dates; never substitute `createdAt` or Inquiry status. Group recorded counts by the Student's current account state (`active`, `invited`, `suspended`), not historical admission status. Label the chart accordingly and show an honest empty state when no matching records exist. Preserve local storage and existing records; no new model, dependency, destination, Supabase change, schema, or migration. | Approved by the user on 2026-12-08; status and range clarification received before implementation. |
| D0-42 | Notifications & Communication | Implement notifications only from approved existing events, for authorized recipients, through configured providers. Preserve the Website localStorage and Expo SQLite architecture; no migration, permission change, fabricated delivery, or unapproved provider. | PHASE 6 PARTIAL: Website and Expo Admin provide local DEMO template CRUD/preview, Pending Fee Reminder previews/drafts from existing `unpaid` fees, and Attendance Alert previews/drafts for existing marks linked to stored sessions, Batches and Students. Drafts reference local records/templates and repeated saves upsert. No trigger rule is inferred; attendance marks are available for Admin review only. Student in-app result updates use published results; no Parent result notification is sent. Drafts do not include Parent recipients or consent claims and nothing is sent externally. OPEN: approved wording for operational use; fee partial-payment/balance source and due-date rules; Parent link, consent and opt-out source; Parent result-notification events, eligibility, consent, wording and language; approved WhatsApp provider/configuration and genuine delivery-status callbacks. No migrations or permission changes. Phase 6 remains incomplete. |
| D0-43 | Final verification, Phase 7 and local data recovery | Phase 7 E2E scope approved by the user on 2026-12-08: audit role protection, navigation, consistency/persistence, and Fees, Attendance, Exams, Results, and Notifications across Admin, Teacher, and Student Website/Expo workflows. Use only authorized isolated test accounts and fictional data; make no writes without isolation. Preserve existing records and Supabase Auth; no account creation, role change, migration, or local-storage reset is authorized. Define a safe local backup/restore/reset workflow before implementing destructive recovery actions; any reset must be limited to an isolated disposable test store and must not delete real or shared demo records. | APPROVED SCOPE; VERIFICATION PARTIAL/BLOCKED: Student-role redirects from `/admin` and `/teacher`, Student My Courses navigation, and Student data display after refresh passed in the existing authenticated demo session. Fresh login/logout, post-logout protection, and a separate browser-profile session remain blocked because no authorized password or separate profile was supplied; the existing shared session was left intact. An earlier browser event showed an aborted Supabase logout request and HTTP 400, but it was not triggered or reproduced in this verification. Isolated Admin/Teacher fixtures, post-write persistence, Expo device checks, and cross-platform sync are unavailable; Website localStorage and Expo SQLite remain separate. Step 6 read-only audit found no general backup/export/import/reset workflow: Website stores local business data in localStorage, Expo in `coaching-erp-admin-demo.db` (`admin_demo_storage`), and adapters expose per-key reads/writes only. No isolated disposable browser or Expo store is available, so no recovery operation was performed. OPEN: fresh authorized Student login/logout session, archive scope/key allowlist, restore replace/merge and failure semantics, isolated reset boundary/cleanup, and provision of disposable test stores. |

| D0-44 | Admin academic course metadata | On the Website Admin Courses workflow, optionally record academic class (Class 1–12), education board, and teaching language. Provide common suggestions but allow free-text board/language values; preserve existing Course records and non-school courses. Keep data in the existing browser-local store; do not add Supabase/schema changes. | Approved by the user request on 2026-12-09; implemented locally with five fictional demo courses. The Website catalog was superseded by D0-48. |
| D0-45 | Admin student attendance register | On Website `/admin/attendance`, provide a default read-only Student records view listing each recorded Present/Absent status with date and Batch, searchable and filterable by Batch/date. Keep session creation and marking available in a separate Sessions view. Show only recorded marks; do not treat unmarked students as absent. Preserve the Admin route and existing browser-local data; no Supabase, schema, or cross-platform changes. | Approved by the user request on 2026-12-09; implemented. OPEN: whether a calendar-month grouping or monthly summary is also required. |
| D0-46 | Remove Delete actions from Admin lists | Remove Delete actions and delete-confirmation UI from Website and Expo Go Admin lists for Batches, Courses, Exam Types, Exams, Inquiries, Students, Teachers, and local notification templates. Keep Details/Edit and existing non-delete workflows such as Inquiry conversion and assignment/enrollment management. Preserve shared data-service relationship safeguards; do not delete records or change storage, backend, or schema. | Approved by the user on 2026-12-09; implemented in Website and Expo Go Admin lists. |
| D0-47 | Academic Courses & Fee Structure | Extend the existing Website and Expo Go Admin Courses workflows for Standards 1–12, optional board and medium, stream/category, subjects, free-text duration (do not infer units), optional JEE/NEET preparation, and separately editable INR monthly/yearly catalog rates. Keep existing courses and local stores; do not add a backend, Supabase schema, migration, or synchronization. Student Admission saves one optional primary Course link; Batch continues linking to Course through its existing field. Admission and Batch show the selected Course's current details and rate schedule only; they do not create or change Student FeeRecords. Billing remains manual, one-time FeeRecords under D0-05. | Approved by the user on 2026-12-10. The Website catalog is superseded by D0-48; display-only fee metadata remains in scope. Expo remains an independent store and is unchanged. |
| D0-48 | Website Academic Classes catalog | Replace the Website Admin Courses catalog at `/admin/courses` with Academic Classes while preserving the route and responsive local-only architecture. Provide 44 defaults: Classes 1–6 × Gujarati/English medium; Classes 7–10 × GSEB/CBSE × Gujarati/English medium; Classes 11–12 × Science A Group/Science B Group/Commerce/Arts × Gujarati/English medium. Support custom classes/categories, editable subjects, duration, and separate monthly/yearly INR catalog fees. Use the catalog in Student Admission and Batch forms; rates are informational and never create or change Student FeeRecords. Replace the exact existing Website catalog of 18 courses and detach its 12 Batch links while preserving Students, Batches, enrollments, teacher assignments, fees, and other local records. No Supabase/backend/schema changes; do not change the separate Expo local store. | Approved by the user after review of aggregate Website-local counts. Replaced only when the legacy v4 store has the confirmed 18-course/12-linked-batch shape and no Student or Exam references. |
| D0-49 | Expo Go local demo sign-in | For the Expo Go development preview only, authenticate Admin, Teacher, and Student demo accounts using the configured development-only email/password pairs and store only the local role/email session in SecureStore. This supersedes only D0-35's Expo Supabase Auth requirement; Website authentication and the eventual shared Supabase backend remain unchanged. Expo credentials are bundled in the development client and must be disposable demo credentials, never real account secrets. This is not a trusted security boundary, production authentication, or permission to create accounts or connect Expo ERP demo records to Supabase. Expo and Website business data remain in their separate local demo stores. | Approved by the user on 2026-12-10 for Expo Go sign-in. |

## 10.9 Folder/documentation policy

- This root file is the single detailed source of truth for scope,
  requirements, architecture, data/API/security strategy, route
  proposals, UI guidance, testing, deployment, roadmap, prompts, and
  acceptance criteria.
- `README.md` is a short project overview and, after approved setup, a
  concise setup guide linking to this file.
- `COPILOT.md`, `CLAUDE.md`, and `.github/copilot-instructions.md`
  contain concise behavior rules and link to this file; they do not
  duplicate the specification.
- `docs/DECISIONS_LOG.md` is retained as the required open-decision
  tracker, not a second specification. Keep its statuses consistent
  with Section 10.8.
- Remove redundant copies of the master plan, scope, requirements,
  portal inventory, route inventory, and changelog only after their
  useful contents have been merged here and this replacement has been
  verified. Do not remove the required decision tracker or application
  scaffold.

## 10.10 Consolidated acceptance checklist

Before Day 1, obtain explicit approval of the Day 0 gate; verify the
confirmed decisions and resolve or explicitly defer critical OPEN items.

### Approved MVP acceptance gates (D0-10)

- Preserve all 50 web portal destinations, including exactly nine Admin
  destinations, plus the four baseline public pages. Add no unapproved
  destinations. Implement each portal destination to its approved MVP
  workflow depth; document any incomplete work rather than claiming it
  is complete.
- Match the Admin website across all nine Admin destinations as approved
  by D0-22, adapting the layout for mobile. Do not start Teacher Portal or
  connect Supabase for this local demo. Device-local data is not synced
  with browser-local web data.
- Verify approved account workflows and role boundaries, including
  Admin-managed Teacher/Student accounts, Parent OTP verification, and
  staff-verified Parent-child links.
- Verify the approved core workflows: inquiry conversion; course/batch,
  teacher assignment and enrollment; attendance and exams/results;
  manual fee records with unpaid/paid status and receipt generation;
  Live Classes schedules, session details and external joining links.
- Exclude online payment gateway/automatic settlement, built-in video
  calling and live streaming from the MVP.
- Require RLS and trusted server-side authorization on exposed data;
  pass allowed/denied tests for all four roles and the public inquiry
  path. Keep Storage private and never expose `service_role` in clients.
- Web and approved Expo mobile scope must run against the same
  environment-specific Supabase project. Development and staging remain
  separate; setup and deployment must not use production data.
- Required lint, type-check, tests and builds pass; no critical/high
  security or data-loss issue remains. Document setup, known open items
  and deferred features for handover.

For each destination/workflow before marking it complete, verify:

- Requirement and user workflow are documented and approved.
- UI and responsive behavior match approved references.
- Data model and migration are reviewed.
- Authentication, role boundaries, RLS, and private Storage rules are
  enforced and tested.
- Inputs are validated; loading, empty, success, and error states are
  present as applicable.
- Unit/integration and relevant end-to-end tests pass.
- No unrelated regression or critical/high security/data-loss issue
  remains.
- Documentation, known issues, and approved release status are updated.
- Review is complete and the stable change is committed.

The 10-day sprint remains an aggressive MVP target, not a promise of
production-hardening. Carry unfinished work forward rather than
weakening scope controls, authorization, or testing.
