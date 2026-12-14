# Teacher Workflow 1: Reference Audit

Date: 2026-12-04

## Scope and evidence

This is an audit and implementation plan only. No Teacher code, Student or
Parent portal, or Workflow 2 implementation was started.

Inspected:

- The live Figma Make prototype at
  https://glue-tech-57689301.figma.site/
- `Coaching Institute ERP.zip`, which contains the prototype's React source
  and CSS, including `src/App.tsx` and `src/index.css`.
- `Coaching_Institute_ERP_10_Day_Master_Plan.md` and
  `docs/DECISIONS_LOG.md`.
- The existing Next.js Admin shell and routes, Expo Router shell, mobile
  SQLite adapter, browser localStorage adapter, and shared Admin data types.

The Teacher portal selector exposes the 17 destinations listed in the master
plan. Prototype data is fictional; the page footer states that interactions
are simulated. The source confirms that the common page action opens a generic
modal and its save action only displays a success toast. The prototype is useful
as a visual inventory, not as an approved data contract, permission grant, or
production workflow specification.

## Visual system and responsive layout

- Brand: Skillora Institute ERP. Dark fixed sidebar with brand, portal identity,
  "MAIN MENU", active navigation state, notification count, and review-scope
  footer.
- Top bar: mobile menu control, Admin/Teacher/Student/Parent role tabs, global
  search, theme toggle, notifications, and account profile.
- Page header: role-to-destination breadcrumb, title, descriptive subtitle, and
  a prominent purple action button.
- Content: white/neutral panels with rounded borders, soft shadows, colored
  icon tiles, KPI cards, tables or card grids, filters, status badges,
  pagination, and contextual detail panels. Dense pages use two-column desktop
  layouts and collapse for smaller screens.
- Typography: DM Sans (400-700), with system sans-serif fallback.
- Light tokens: background `#f5f7fb`, surface `#ffffff`, secondary surface
  `#f8fafc`, text `#172033`, muted text `#697386`, border `#e6eaf0`, primary
  `#5b5bd6`, primary-soft `#eeeeff`.
- Dark tokens: background `#0b1220`, surface `#111827`, secondary surface
  `#182132`, text `#f8fafc`, muted text `#9aa7ba`, border `#273449`, primary
  `#818cf8`, primary-soft `#262957`. The sidebar remains dark in both themes.
- Desktop sidebar is 252px; the sticky top bar is 72px and content is capped at
  1600px. At 1100px the sidebar becomes 220px and KPI grids become two columns.
  At 780px the 270px sidebar becomes off-canvas, the top bar becomes 62px,
  filters scroll horizontally, and secondary grids stack. At 520px KPI cards
  remain two columns and some secondary labels are hidden.
- Dark and light modes were both observed. The prototype toggles theme in
  memory; persistence is not demonstrated.

## Teacher destination audit

The paths below are the master plan's proposed paths; this audit does not
confirm or rename them.

1. **Dashboard** — `/teacher/dashboard`. Four KPI cards: assigned courses,
   total students, today's classes, and pending reviews. Learning-progress
   chart with period selector; today's schedule; recent performance; priority
   activity. Data needed: authorized aggregate counts, assigned-course
   progress, dated sessions, review queue, and permitted activity summaries.
   The "Customize" action and chart-period selection are simulated.

2. **My Batches** — `/teacher/my-batches`. KPI cards, search, course/status
   selects, More filters, table/grid toggle, pagination. Table fields: batch
   code/name, course, schedule, owner, student count, status. Data needed:
   only batches linked to the signed-in teacher, with approved schedule and
   enrollment aggregates. Prototype pagination and filtering use demo records.

3. **My Students** — `/teacher/my-students`. Search and course/status filters;
   paginated table with student ID/name, course, batch, attendance, fee status,
   and account status. For the local Riya demo, D6-08 narrowly approves
   anonymized learner labels plus assigned course and batch only. Do not expose
   real student IDs/names, contact, attendance, fee, or account details based
   on prototype fields; any broader student-field access remains approval-gated.

4. **My Timetable** — `/teacher/my-timetable`. The observed screen renders the
   generic batch list (same batch rows, filters, and columns), not a calendar
   or date-specific timetable. No reliable schedule workflow or timetable data
   contract was observed. Confirm session recurrence, timezone, cancellation,
   and teacher visibility before implementation.

5. **My Courses** — `/teacher/my-courses`. Featured course card plus course
   filters and a table of code, name, category, duration, curriculum,
   enrollment, and status. Data needed: courses reachable through assigned
   batches and approved curriculum/progress aggregates. The screen's broader
   "manage curriculum" wording does not establish write permission.

6. **Course Content** — `/teacher/course-content`. Curriculum tree beside a
   selected module cover, lesson/resource counts, and Lessons/Resources/
   Assignments/Activity tabs. Lesson rows show title, duration, resource count,
   and publication state; locked modules display a completion gate. "Add
   lesson" opens the generic prototype form. Module locking, content authoring,
   publishing, and validation rules remain unapproved.

7. **Attendance** — `/teacher/attendance`. Summary cards, month/course
   filters, monthly calendar, selected-date session detail, attendance-history
   table, and Export action. The prototype shows Present, Absent, Leave, Late,
   and Half day and displays the formula
   `(Present + Late + 0.5 x Half-day) / included sessions`. For the local
   Teacher demo, the owner explicitly approved only Present/Absent marking and
   same-scope corrections for existing assigned-Batch sessions. Additional
   statuses, calculation rules, and export remain unapproved. The implemented
   Website and Expo views filter existing authorized sessions by course,
   Batch, month, and search, and show session details, an anonymized roster,
   and filtered session history. No session creation or export is available.

8. **Study Materials** — `/teacher/study-materials`. Observed screen reuses the
   Course Content curriculum/module layout and its tabs; no distinct material
   library, download, upload, or access-control flow was demonstrated. D6-05
   approves only fictional, read-only material name/type/course/Batch metadata.
   The Website and Expo implementation provides a searchable assigned-material
   list, course/Batch filters, type-based categories from existing metadata,
   and selectable read-only details. Private file access, file contents,
   upload, edit, and download remain unavailable; real Storage access rules
   remain OPEN.

9. **Live Classes** — `/teacher/live-classes`. The observed screen renders the
   generic batch table rather than a live-session list. The master plan permits
   assigned teachers to manage session details and external joining links;
   provider choice is open and built-in video/live streaming are deferred. The
   local Website and Expo views now show assigned-Batch sessions with search,
   assigned course/Batch and month filters, selectable details, and the current
   validated create/edit flow. Details and external HTTPS links remain scoped
   to assigned Batches; delete, publish, and built-in video actions are absent.
   Provider choice and broader lifecycle/link rules remain OPEN.

10. **Assignments** — `/teacher/assignments`. Four summary cards, tabs for
    All/Pending/Submitted/Under evaluation/Evaluated, and assignment cards
    with title, course/module, due date, submission count, progress, and
    Review submissions. The review action opens a generic modal, not a
    submission or rubric workflow. The local Website and Expo views now show
    the existing fictional assignment titles, assigned course/Batch, and due
    dates with search, course/Batch/due-month filters, and selectable
    read-only details. Status tabs are omitted because lifecycle/submission
    states remain approval-gated; the existing demo metadata contains no
    submission counts. Review submissions is disabled, and submission content,
    grading, upload, and edit actions are unavailable. Broader submission and
    grading workflows remain OPEN under D6-02.

11. **Project Evaluation** — `/teacher/project-evaluation`. Observed screen is
    the same assignment cards and status tabs as Assignments. No distinct
    project rubric, criteria, evidence, scoring, or moderation screen was
    observed. The local Website and Expo views now show the existing fictional
    project title, assigned course/Batch, and due date with search,
    course/Batch/due-month filters, and selectable read-only details. Status
    tabs remain omitted because project/submission lifecycle states are
    approval-gated. Open evaluation is disabled; submissions, evidence,
    grading, rubrics, uploads, edits, and moderation remain unavailable under
    D6-02.

12. **Tests & Exams** — `/teacher/tests-exams`. The Website and Expo now show
    existing exam records only when linked to an assigned Batch and its course.
    Search, assigned-course/Batch/month filters, and selectable read-only
    details expose scheduled metadata; the Website uses the reference table and
    Expo adapts it to mobile cards. Total marks remain metadata only. Status
    filters are omitted because the existing Teacher exam view has no approved
    lifecycle field. The local demo currently has no exam records, so the
    assigned list displays its empty state. Creation, editing, publishing,
    attempts, mark entry, and results remain unavailable under D6-01/D6-02.

13. **Results & Performance** — `/teacher/results-performance`. The Website and
    Expo show only the D6-01 restricted-access state; no result/performance
    records or module actions are loaded. Results-read, mark entry, and
    publishing remain denied pending explicit owner approval. D0-17's Admin
    restriction does not grant equivalent Teacher permissions.

14. **Doubt Management** — `/teacher/doubt-management`. The Website and Expo
    show only the D6-01 restricted-access state. Doubt records, student
    messages, replies, and module actions are not loaded or displayed; access
    remains denied until thread visibility and response permissions are
    approved.

15. **Announcements** — `/teacher/announcements`. The Website and Expo show
    only the D6-01 restricted-access state. Announcement records, audiences,
    content, publishing, and module actions are not loaded or displayed;
    access remains denied until Teacher/Batch audience and authoring rules are
    approved.

16. **Notifications** — `/teacher/notifications`. Website and Expo show only
    the Teacher's own safe notification-envelope scope. The current local demo
    has no authorized envelope records, so the page shows an empty state and
    does not invent notifications. Payload details, other users' data, read/
    unread tabs, mark-read, delivery, and other actions remain unavailable
    under D6-01/D6-02.

17. **My Profile** — `/teacher/my-profile`. Profile card with account state,
    employee ID/title, and Edit profile. Personal information shown: full name,
    email, mobile, date of birth, address, and join date. Account options:
    Password & security, Notification preferences, Theme preference, Active
    sessions. Edit profile opens the generic record modal, not a field-specific
    profile form. Define self-editable fields; role, account state, and
    authorization must remain trusted/admin-controlled.
    Implementation follows D6-01 conservatively: Website and Expo display only
    the active Teacher's own shared display name. Other personal/account fields,
    role, account state, credentials, and session details are not exposed; Edit
    profile is disabled. Additional profile fields and self-edit scope remain
    approval-gated.

    Update (2026-12-10, D6-10): Website `/teacher/my-profile` may additionally
    display existing name, email, phone, employee ID, employment type, joining
    date, specialization, biography, and account state. No demo values are
    seeded; compensation, personal attendance history, batches/timetable,
    additional personal fields, and new writes remain out of scope. Expo is
    unchanged.

## Permissions and data boundaries

- **D6-01 is resolved conservatively:** the matrix below is the complete
  current Teacher grant. `Deny` means the UI and backend must both refuse the
  operation. `Approval-gated` also means deny until the owner approves and the
  decision log is updated. No prototype button grants a permission.
- Every scoped read/write is limited by the authenticated Teacher's assignment
  to the relevant Batch. A course-only or global record is not accessible
  unless it is demonstrably linked to an assigned Batch and its field scope is
  approved.
- D6-09 separately approves one Website self-attendance mark (Present/Absent)
  per local calendar date, saved to the existing Admin-visible Teacher
  attendance record with a timestamp. An existing same-day record is read-only
  to the Teacher; this does not create or mark student/session attendance.

| Teacher module | View | Create | Edit | Delete | Publish |
| --- | --- | --- | --- | --- | --- |
| Dashboard | Assigned-scope aggregates only; no fee totals or unrelated student details. | D6-09: mark own staff attendance Present/Absent once per local date. | Deny; same-day self-attendance cannot be changed. | Deny | Deny |
| My Batches | Assigned Batch metadata only. | Deny | Deny | Deny | Deny |
| My Students | Assigned roster only. D6-08 narrowly approves anonymized label, assigned course, and batch for Riya's local demo; other student fields remain approval-gated. | Deny | Deny | Deny | Deny |
| My Timetable | Schedule/session metadata for assigned Batches only. | Deny | Deny | Deny | Deny |
| My Courses | Course metadata linked to assigned Batches only. | Deny | Deny | Deny | Deny |
| Course Content | Fictional, published-only metadata linked to assigned Batches: module/lesson title, duration, resource count, and Published state. No lesson text or files. See D6-05. | Deny | Deny | Deny | Deny |
| Attendance | Assigned-Batch sessions and marks only. | Create Present/Absent marks for an existing authorized session only; no session creation. | Correct Present/Absent marks within the same scope for an existing authorized session. | Deny | Deny |
| Study Materials | Fictional assigned-Batch metadata only: material name/type/course/batch. No file contents or downloads. See D6-05. | Deny | Deny | Deny | Deny |
| Live Classes | Session details and external links for assigned Batches only. | Create session details/link within an assigned Batch. | Edit session details/link within an assigned Batch. | Deny | Deny |
| Assignments | Assigned-Batch assignment metadata/counts only. Student submission content and grading details are approval-gated. | Deny | Deny | Deny | Deny |
| Project Evaluation | Assigned-Batch project metadata only. Submitted evidence and scores are approval-gated. | Deny | Deny | Deny | Deny |
| Tests & Exams | Scheduled exam metadata for assigned Batches only; no result data. | Deny | Deny | Deny | Deny |
| Results & Performance | Deny until Teacher result-read access is explicitly approved. | Deny | Deny | Deny | Deny |
| Doubt Management | Deny until thread visibility and student-field scope are approved. | Deny | Deny | Deny | Deny |
| Announcements | Deny until Teacher/Batch audience rules are approved. | Deny | Deny | Deny | Deny |
| Notifications | Own notification envelope only; payload must not reveal records the Teacher cannot otherwise read. | Deny | Deny, including mark-read until approved | Deny | Deny |
| My Profile | Website: own existing identity/employment fields approved under D6-10. Expo: own basic profile only. Credentials and active-session data remain unavailable; other profile fields remain approval-gated. | Deny | Deny pending self-edit field approval | Deny | Deny |

- No Teacher delete or publish permission is currently approved. Scheduling a
  Live Class is not a publish permission. Attendance mark creation/editing and
  Live Class session detail creation/editing are the only approved Teacher
  writes, and both are assignment-scoped.
- The master plan's Attendance rule sets `present`/`absent` for Admin marking;
  the owner has separately approved these two values for the local Teacher
  demo, including same-scope corrections on existing assigned-Batch sessions.
  Do not add `leave`, `late`, or `half-day`, create sessions, or infer
  calculation rules from the prototype.
- D6-05 approves only the fictional local-demo metadata fields listed above.
  Lesson text, drafts/unpublished content, real files, downloads, uploads, and
  content authoring remain denied pending separate approval.
- Decisions requiring owner approval (D6-02) before enabling broader access:
  student field allowlist (especially PII/fees); Attendance session creation,
  statuses beyond Present/Absent, broader correction limits, calculation and
  export; lesson text, draft/unpublished
  content, private material file access/download/upload; assignment creation/review/grading; Project
  Evaluation entity/rubric/moderation; Teacher exam/result access and
  publishing; doubt visibility/replies/retention; announcement audiences and
  authoring; notification payload/delivery/read-state/preferences; profile
  self-edit/password/session fields; timetable recurrence/timezone and Live
  Class lifecycle/link rules.
- Enforce teacher identity and assignment checks in Supabase RLS and trusted
  server-side authorization, not only in navigation or UI filters. Test direct
  reads/writes against both assigned and unassigned batch IDs.
- Field-level access to student contact, birth/address, fee, and account data
  is unresolved. The prototype's "current, authorized records" label is not an
  authorization mechanism.
- Candidate shared records to reuse after schema review: Teacher/Person,
  Course, Batch, teacher-batch assignment, enrollment, attendance session/
  marks, and exam metadata. New, currently unspecified contracts are needed
  for timetable sessions, course modules/lessons, materials/files, live
  sessions, assignment/submission/evaluation, project rubrics, results and
  publication, doubts/replies, announcement audiences, notifications/read
  state, and profile preferences.
- Keep any uploaded teaching materials or submissions in private Supabase
  Storage with matching ownership/assignment checks. No client `service_role`
  key; use the approved shared project and role-bound Auth/RLS.

## Existing Website + Expo architecture and recommended plan

- Web: Next.js App Router with an Admin-specific shell and nine Admin route
  families. Admin demo data uses browser localStorage through
  `apps/web/lib/admin-data.ts`; its current session check is local demo state,
  not Teacher authorization.
- Mobile: Expo Router currently has a single Admin entry screen and an
  Admin-specific portal. Admin demo data uses device-local SQLite through
  `apps/mobile/lib/admin-data.ts`.
- Shared: `packages/shared` currently contains Admin schemas, validation,
  domain operations, and a storage-backed Admin data service. No Teacher
  routes, screens, or Teacher-specific domain model exists in either app.
- Implement Teacher domain types, validation, and shared business rules once
  in `packages/shared`; keep web and mobile UI platform-specific but consume
  the same domain/service APIs.
- For cross-platform Teacher data, use the same Supabase project from both
  clients with Supabase Auth, RLS, and trusted server-side checks. Do not use
  separate Teacher localStorage/SQLite databases as competing sources of
  truth. Keep private file access in Storage with RLS/signed access.
- Use the master plan's proposed `/teacher/...` web paths and a matching Expo
  Teacher route group. Add only the 17 listed Teacher destinations; do not
  change Student/Parent portals or the Admin portal.
- Before Workflow 2: obtain owner approval for D6-02, then implement the D6-01
  matrix in small vertical slices, beginning with assigned-Batch read
  boundaries and tests. Add parity tests for shared rules, Supabase/RLS tests
  for assigned versus unassigned records, and responsive/light-dark checks on
  both platforms. Keep undocumented prototype-only actions disabled.

## Prototype-only behavior to exclude unless explicitly approved

- All records and counts are fictional static arrays; there is no production
  persistence, Supabase query, or proven tenant/assignment filter.
- Generic page actions open the same modal with Record name, Course, Batch,
  Status, Description, Date, and Responsible person, regardless of module.
  "Save prototype record" closes the modal and displays a toast; it does not
  save a domain record or validate module rules.
- Generic table-row actions open generic detail modals. Some search/filter
  controls only show toasts, and pagination changes a local page number over
  static rows.
- Theme, notification-read state, tabs, and selected dates are in-memory demo
  state. The dashboard chart, quick links, and review-scope count are not
  connected to real records or authorization.
- The prototype's generic Add buttons must not be interpreted as permission
  for Teacher to create batches, students, courses, exams, announcements, or
  any other record.

## Phase 4 — Final Teacher Portal verification (2026-12-07)

- Scope reviewed: Dashboard, My Batches, My Students, Attendance, My Timetable,
  Notes & Course Content, Study Materials, Assignments, and Tests & Exams on
  Website and Expo. Shared selectors and the common Teacher module registry
  retain assigned-Batch scope. Fees & Receipts and Results & Performance remain
  blocked; submission review/grading, material file access/download, and
  exam authoring/results actions remain unavailable under D6-01/D6-02.
- Verification: all 10 checked-in shared tests passed. Two temporary checks
  also passed for the requested module registry and blocked permissions, and
  assigned-Batch isolation across Riya and Arjun for Dashboard, roster,
  Attendance, Timetable, Notes/Course Content, Materials, Assignments, and
  Tests. Temporary test files were removed after execution.
- Build checks passed: `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and
  `pnpm --filter @coaching-erp/mobile exec expo export --platform android`.
  Expo reported the existing non-blocking `@noble/hashes/crypto.js`
  package-exports warning. No Supabase migration or application-code change
  was made during this verification; no confirmed defect was found.
- **Phase 4 remains OPEN.** The automated checks and export passed, but an
  authenticated Website Teacher walkthrough and interactive Expo Go device
  run were not available in this environment. Run both before final acceptance:
  navigate through every in-scope module, compare Riya/Arjun assigned-Batch
  visibility, confirm Fees/Results are blocked, and confirm grading and private
  downloads stay disabled. Android `adb`/device availability was not detected.
