# Student Login & Portal Audit — Steps 1–6

## Scope and guardrails

This audit began with the approved Student demo identity, development-only
login, and role isolation in Step 1. It now also records the Student Dashboard
scope approved separately in D0-25. Production account provisioning remains
governed by D0-03; no Supabase, payment provider, new dependency, or real
Student data is used.

## Existing flow and storage

- Website Admin/Teacher credentials remain in IndexedDB and its local demo
  records remain in `localStorage`; the login session is tab-scoped in
  `sessionStorage`.
- Expo Admin demo records and credentials remain in device-local SQLite;
  sessions remain in SecureStore. Website and Expo stores do not synchronize.
- Admin and Teacher authentication continues to use the existing
  PBKDF2-SHA256 verifier with 600,000 iterations and existing role checks.
- The Student demo shortcut is a clearly labelled, passwordless,
  development-only action. It creates a Student-role session in the existing
  session store; restoration validates the active Student record and its
  enrollment. This is only a local demo and is not production authentication
  or a trusted authorization boundary.

## Demo Student record

The additive record uses admission number `STU-DEMO-001`, display name
`Avery Demo`, and the fictional address `student.demo@example.test`. It uses
the existing Mathematics course and a dedicated `Student demo batch` with no
Teacher assignment. This additive Batch keeps the demo enrollment out of
Teacher rosters. The seed is idempotent and refuses conflicting identities or
inactive records rather than overwriting them. If a prior Step 1 demo run
linked this same temporary Student to a Teacher-assigned Batch, the seed moves
only that demo enrollment to the dedicated Batch when it has no related
inquiry, attendance, fee, or exam-result records. The Website and Expo each
hold their own local copy.

## Figma inspection

The supplied Figma Make site was switched to the Student portal. The
accessible Student Dashboard view showed 92% overall attendance, 68% course
progress, three pending assignments, two upcoming exams, a learning-progress
chart, Today’s Schedule, Recent Performance, and Priority Activity. These are
fictional prototype values, not approved business rules. The Student sidebar
provided the destination labels listed below. Step 4 also inspected the
Student-labeled My Courses and Study Materials views. Those screens showed
fictional course/progress rows, simulated curriculum, and management controls;
they did not establish a safe Student enrollment/content data source or
approve those values/actions. Other page layouts, Figma responsive states, and
Student workflows remain OPEN.

## Student destinations and remaining workflows

The master plan’s 17 proposed routes remain the inventory. The Dashboard,
My Profile, My Courses, My Timetable, My Attendance, Notes & Downloads, and
My Results have guarded Website/Expo views under D0-25 through D0-32. Fees &
Receipts is implemented under D0-05. The other routes remain unimplemented
and their workflows are OPEN.

| Destination | Proposed route | Current status |
| --- | --- | --- |
| Dashboard | `/student/dashboard` | Implemented in Step 2: profile summary, enrolled courses, attendance, upcoming enrolled-batch classes and exams, honest empty states for unavailable assignments/announcements, and functional in-page quick links |
| My Courses | `/student/my-courses` | Implemented under D0-27: enrollment-scoped course/batch list, search/category filter, course details, and course-content tabs with honest unavailable states |
| My Batches | `/student/my-batches` | Implemented under D0-37: read-only enrollment-linked batch list/details with search and course filter; no roster or other Student data |
| My Timetable | `/student/my-timetable` | Implemented under D0-28/D0-37: enrollment-scoped day/week schedule, date navigation, search, Course/Batch filters and read-only details; synthetic demo rows are not displayed or reseeded on this route |
| My Attendance | `/student/my-attendance` | Implemented under D0-32: actual marked attendance only, with daily and monthly views, enrollment filters, and shared Website/Expo data rules |
| Homework & Assignments | `/student/homework-assignments` | Implemented under D0-38: guarded, read-only Website/Expo route; excludes D0-29 Dashboard samples and honestly reports that no Student assignment source exists |
| Notes & Downloads | `/student/study-materials` | Implemented under D0-30: enrollment-scoped Website/Expo views, resource-type/search controls, preview, and working downloads for three bundled demo PDFs shown only to `STU-DEMO-001`; other Students have an honest no-files state |
| Live Classes | `/student/live-classes` | Implemented under D0-38: read-only Website/Expo view filtered strictly to the Student's enrolled Batches; recorded HTTPS links only |
| Tests & Exams | `/student/tests-exams` | Implemented under D0-37: read-only recorded upcoming assessment metadata with search/course filter; no attempts or marks |
| My Results | `/student/my-results` | Implemented under Step 7/D0-36: guarded Website + Expo view; preserves clearly labelled demo assessments for `STU-DEMO-001` and shows only the signed-in Student's own published Admin-managed results |
| Fees & Receipts | `/student/fees-receipts` | Implemented under D0-05: guarded Website + Expo read-only views of the signed-in Student's own local fees and confirmed receipts |
| Ask a Doubt | `/student/ask-a-doubt` | OPEN — not implemented |
| My Projects | `/student/my-projects` | OPEN — not implemented |
| Certificates | `/student/certificates` | OPEN — not implemented |
| Announcements | `/student/announcements` | OPEN — not implemented |
| Notifications | Dashboard/header bell popover | Standalone Notification Center removed in the 2026-12-10 navigation audit because it duplicated the same published-result notices available from the bell; the bell and its result-notice behavior remain |
| My Profile | `/student/my-profile` | Read-only Website + Expo view implemented under D0-26; editing is blocked pending an approved editable-field allowlist |

## Student portal navigation audit — 2026-12-10

Compared the Student destinations with current Admin and Teacher workflows.
Students retain Dashboard, Courses, Batches, Timetable, Attendance,
Assignments, Live Classes, Tests & Exams, Test Results, Notes & Downloads,
Fees & Receipts, Announcements, Notifications, and My Profile. Courses and
Batches remain separate because course learning content and batch enrollment
details serve different tasks. Tests & Exams and Test Results remain separate
because scheduled assessment metadata and published marks are different
records.

- Removed the standalone Upcoming classes navigation destination. It was a
  dashboard anchor already covered by the dedicated timetable page; the
  dashboard section remains available.
- Removed the standalone Notifications page. It repeated the published-result
  notices already available from the dashboard/header notification control.
  The control remains available on Website and Expo; no notification or result
  data was deleted.
- Added the existing Tests & Exams page to Website and Expo Student navigation
  so the implemented exam workflow is reachable.
- Kept the Announcements dashboard anchor because it is the only Student
  announcement surface; it is not a duplicate standalone route.

This audit changed route and navigation presentation only. It did not modify
Student records, enrollments, stored announcements, notifications, fees,
attendance, assignments, or exam results.

## Phase 3 Step 2 — Student Batches, Timetable & Tests (D0-37)

- Website `/student/my-batches` and `/student/tests-exams` are guarded to the
  authenticated Student role. Expo exposes matching read-only screens through
  Student navigation. Both pages use the existing local data service and
  enrollment-scoped selectors; no roster, Teacher, or other Student data is
  exposed.
- My Batches shows only each enrolled Batch/Course name, code, and recorded
  start/end dates. No status is inferred from dates.
- Tests & Exams shows only non-demo scheduled Exams selected for the Student's
  enrolled Courses/Batches. It is not a test-taking surface; attempts and marks
  are not added. Published results remain on My Results under D0-36.
- My Timetable retains date/day/week navigation and read-only details and adds
  Course/Batch filters. It displays recorded timetable entries and enrolled
  Batch sessions, but does not seed or display D0-28 synthetic timetable rows.
  Existing stored rows are preserved, and other Dashboard behavior is
  unchanged.
- D0-17 remains an Exam metadata/reference boundary. D6-02 remains default
  deny for Teacher result access. No Supabase, migration, schema change, or
  database write was introduced.
- OPEN: test-taking/attempt rules, additional result or notification
  workflows, and any Student-visible Batch lifecycle/status rules absent from
  the current safe selector remain unapproved.

## Phase 3 Step 3 — Student Assignments & Live Classes (D0-38)

- Website `/student/homework-assignments` and the Expo Student screen use the
  existing local Student data and Student navigation. Both call the dashboard
  selector without its demo-storage argument and exclude `isDemo` entries, so
  D0-29's Dashboard-only assignment is not presented as an assignment-page
  record. No Student assignment source currently exists; both platforms show
  an honest empty state. Search, Course/Batch, and exact due-date filters are
  present for any future verified records.
- No assignment creation, upload, submission, submission status, grading, or
  feedback action was added. Source/model, descriptive fields, files, due-date
  semantics, submissions/resubmissions, late work, grading/feedback, and
  notifications remain OPEN.
- Website `/student/live-classes` and the Expo screen reuse the existing
  local Teacher Live Class metadata as a read-only source, then filter strictly
  to the signed-in active Student's enrollment-linked Batches. Search,
  Course/Batch/date/start-time filtering, scheduled-session details, and an
  exact existing HTTPS external link are supported. No other Batch records,
  Teacher roster, session status, joinability inference, generated URL,
  in-app meeting, or schedule/edit action is exposed.
- D0-06's deferred built-in video, D0-17's Exam metadata boundary, D0-29's
  Dashboard-only demo boundary, and D6-02's Teacher default-deny permissions
  remain unchanged. The feature uses Website localStorage and Expo SQLite;
  no Supabase, migration, database, or new backend was introduced.
- Validation passed: focused shared Student-selector tests (4/4), workspace
  lint and typecheck, Website production build, and Expo Android export.
  Expo export emitted the existing non-blocking `@noble/hashes/crypto.js`
  package-exports warning; this export is not a physical Expo Go device test.
- OPEN: Student assignment source and fields/content/files, submission and
  grading/feedback rules; Live Class provider/host allowlist, external-link
  launch/visibility policy, availability and cancellation states, and
  recurrence/timezone rules. No provider or workflow was inferred.

## Phase 3 Step 4 — Student Portal Verification (D0-39)

- Audited the existing Fees & Receipts, Dashboard, My Batches, Timetable, Tests,
  Assignments, Live Classes, and navigation on Website and Expo. Website routes
  retain Student session guards; Expo dispatches Student views only for the
  authenticated Student role. Shared selectors and focused tests confirm
  Student-ID/enrollment scoping for dashboard, batches, fees/receipt
  references, timetable, and Live Classes. Dedicated Timetable and Assignment
  views continue excluding demo-only rows; Dashboard demo assignments remain
  in the existing Dashboard-only scope.
- Fixed the Expo Dashboard Assignments shortcut to open the dedicated
  Assignments view. Clarified the Expo fee message for a paid record whose
  receipt details are unavailable; this changes only presentation. Moved the
  Website assignment/Live Class filter styles out of the mobile-only media
  block and applied desktop/tablet/mobile breakpoints.
- No local records were migrated or rewritten. Website localStorage and Expo
  SQLite remain separate stores; no Supabase configuration/schema, role,
  business-rule, or Teacher permission changes were made. No assignment
  submission or Live Class join workflow was introduced.
- Validation: all shared project tests (8/8, including six Student-selector
  cases), workspace lint and typecheck, Website production build, and Expo
  Android export passed. Expo
  export retains the existing non-blocking `@noble/hashes/crypto.js`
  package-exports warning.
- Verification limits: the signed-out browser correctly redirects Student
  routes to login, but no authorized Student session/password was available for
  authenticated UI/responsive interaction testing. Physical Expo Go behavior
  was not tested. Student assignment-source and submission rules, Live Class
  provider/lifecycle/timezone rules, and production fee-receipt storage remain
  OPEN under D0-05/D0-38.

Unresolved requirements include production Student invitations and user-set
passwords, allowed profile fields, attendance visibility, result fields and
publication workflow beyond the published-only read boundary, test attempts,
production fee receipt storage/ownership and retention, assignment submission,
materials access, class links, doubt handling, notifications, and profile
editing. Do not infer these from the prototype or enable them before approval.

## Phase 1 Fees & Receipts — D0-05

- Website `/student/fees-receipts` and the Expo Student navigation show
  read-only fee records for the authenticated Student's local profile only.
  The shared selector uses `fees.listForStudent`, which validates the Student
  role and filters records to that Student ID; Student screens expose no
  create, edit, delete, or payment-confirmation action.
- Approved local defaults are INR, manual one-time fees, Admin-only fee
  creation/payment confirmation, Student read-only access to own fees and
  receipts, and no Teacher access. Fees remain in the existing Website
  localStorage and Expo SQLite stores; they do not synchronize.
- A receipt is shown/generated only after payment is confirmed. Its stable,
  unique reference is the existing fee UUID; a sequential receipt number is
  not used. Receipt output is generated on demand, not persisted. Production
  receipt storage/ownership, statutory format, retention, and any sequential
  numbering requirement remain OPEN.
- No Supabase migration, payment gateway, data migration, dependency, or
  invented fee record was added.

## Foundation behavior

- The Website and Expo login screens show a development-only **Demo Student
  Login** option. It identifies the demo admission number and assigned
  Mathematics / Student demo batch.
- Step 1 initially used a minimal identity landing; D0-25 replaces it with the
  current Student Dashboard while preserving the original session creation and
  role isolation.
- Admin and Teacher route guards redirect development Student sessions to the
  Student Dashboard. Non-Student roles are redirected to their own portal.
- Student sessions are restored only when the caller identifies a development
  build. A Student session presented to production is cleared and is not
  restored.
- Signing out clears the existing local session; reload restoration uses the
  same Website tab session or Expo SecureStore session and revalidates the
  Student profile and enrollment.

## Step 2 dashboard data and reference scope

- Website and Expo use the shared `buildStudentDashboardData` selector. It
  validates the active Student, starts with that Student's enrollment IDs, and
  limits courses, batches, attendance marks/sessions, and scheduled exams to
  those enrolled records. No other Student's profile, attendance, or course
  information is read into the dashboard.
- The dashboard shows profile identity, course/batch enrollment, personal
  attendance totals, upcoming classes, and upcoming exams. Upcoming exam
  results are not shown; the local model has no approved publication state.
- The core local model has no Student assignment or announcement record
  source. D0-29 separately approves clearly labelled local demo entries for
  `STU-DEMO-001` only when Dashboard sections lack records; other Students
  continue to receive honest empty states.
- The reference's learning-progress chart, recent performance, and priority
  activity depend on unmodeled Student learning/result/assignment/announcement
  data. They are not represented with invented percentages, grades, or
  activities. Dashboard quick links continue to navigate to dashboard sections
  except My Courses, whose navigation now opens the D0-27 route.
- On Expo, quick links scroll to the associated dashboard section. On the
  Website, the same links use responsive in-page anchors.

## Step 2 Dashboard correction — D0-29

- Website and Expo use the same `buildStudentDashboardData` logic and the
  existing enrollment-scoped timetable selector. The existing profile,
  Grade/Class, enrolled course/batch, attendance, upcoming class/exam,
  assignment, and announcement sections and visual structure are preserved.
- When this active Student has no recorded attendance or upcoming exam, the
  selector stores minimal sample records under a separate versioned key for
  `STU-DEMO-001` only: two Present and one Absent sample attendance marks,
  plus one scheduled exam with no result or grade. A single sample assignment
  and announcement are also stored separately because no core Student data
  source exists for those sections. Every sample is visibly labelled “Local
  demo data”; attendance is explicitly identified as sample, not actual.
- Existing core Attendance and scheduled Exams take precedence; dashboard
  demo records are never written to Admin Attendance/Exam data and do not
  affect Teacher rosters or other Students. Every demo record is tied to the
  demo Student's current enrollment and selectors return only the active
  Student's records.
- Website localStorage and Expo SQLite remain independent local stores. They
  seed the same demo content when initialized, but do not synchronize. No
  grades, results, Supabase, dependency, page, or workflow was added.

## Step 3 My Profile scope and data protection

- Website `/student/my-profile` and the Expo Student Dashboard's **My Profile**
  actions use the existing signed-in Student session and the shared
  `buildStudentProfileData` selector. The selector rejects inactive Student
  records and returns only the current Student's profile fields and
  enrollment-linked course/batch summaries.
- The view includes profile photo or initials, personal/contact details,
  admission and school details, the Student's own course/batch enrollments,
  account status, and account creation date. Empty optional values are shown
  as “Not provided.”
- Internal profile IDs, guardian records, credentials, session values, and
  other Students' data are omitted from the view model and UI. Profile data is
  read-only in both clients.
- Self-edit fields remain OPEN. The Figma profile edit prototype showed
  unrelated generic record fields and did not establish a Student field
  allowlist. Until the owner approves exact editable fields, no editor,
  mutation, validation, or save-confirmation path is exposed. Admission,
  enrollment, role/account state, and authentication/session data are
  protected from Student edits.
- Website and Expo continue to use their existing independent local stores.
  No new backend, dependency, account, or demo record was added for this
  profile view.

## Step 4 My Courses and Course Content scope

- Website `/student/my-courses` and the Expo Student Dashboard's **My Courses**
  action use the existing Student session and shared
  `buildStudentDashboardData` / `filterStudentCourses` logic. The course list,
  batch choices, and course details are derived only from that Student's active
  profile and enrollment-linked course/batch records.
- Search matches course names, codes, categories, and enrolled batch names or
  codes. Category filters are derived from that Student's enrolled courses.
  Course details show stored code, category, duration, description, and linked
  batches. No other Students' enrollments are returned or shown.
- Figma's visible Student **My Courses** and **Study Materials** prototypes
  contained fictional aggregate progress, non-enrolled courses, generated
  curriculum, locked/draft lessons, and Admin/Teacher-style Add controls. The
  prototype itself labels its data/interactions as fictional/simulated. These
  values and mutations are not used in the Student implementation.
- The persisted shared local data model has no Student course-content modules,
  lesson records, resource/file records, or lesson-completion progress. The
  Teacher demo workspace synthesizes content metadata and D6-05 only approves
  its Teacher-scoped presentation; it is not Student content and is not reused.
  Therefore Modules & Lessons and Learning Resources show explicit empty/
  unavailable states, and no completion percentage or fabricated progress is
  displayed.
- Search/filter, selected-course details, enrolled-batch selection, content
  tabs, Dashboard/Profile navigation, loading/error states, and empty
  enrollment/search states are available on both clients. No resource file
  access, downloading, or content mutation was added under Step 4.

## Step 5 My Timetable scope

- Website `/student/my-timetable` and the Expo Student Dashboard's **My
  Timetable** action use the authenticated Student ID and shared
  `buildStudentTimetableData` / `filterStudentTimetable` selectors. Records
  are limited to the Student's active enrollments and their enrolled batches.
  Existing batch sessions and assigned Teacher names are used only where their
  relationship exists.
- The page supports daily and Monday-start weekly views, previous/next
  date-range navigation, a Today action, and search by subject, batch, or
  Teacher. Class details are read-only and show the available course, batch,
  date/time, Teacher, classroom or validated HTTPS link, and schedule status.
  Status is derived from the scheduled time unless a stored record is
  cancelled. No create/edit/delete actions were added.
- The demo Student's dedicated Batch is intentionally not Teacher-assigned
  and has no batch sessions. When that is still true and no timetable seed
  exists, a separate versioned local timetable key receives three fictional
  schedule records for `STU-DEMO-001`, linked to the existing enrollment.
  They are not written to Admin attendance data and do not alter Teacher
  assignments, rosters, or existing records. The seed includes no invented
  Teacher or online link; the fictional classroom is shown as demo data.
- Website localStorage and Expo SQLite retain their existing separate local
  stores. Invalid or unsupported timetable storage surfaces an error instead
  of being replaced. No Supabase, dependency, or next Student workflow was
  added.
- The Website and Expo Dashboard upcoming-class count and list use the same
  enrollment-scoped timetable selector, so separately persisted demo timetable
  entries appear consistently. A timetable read error is reported in the
  classes section without blocking the rest of the Dashboard.
- The chat included no video file. The accessible Figma My Timetable screen is
  a simulated management-style table with Add controls; those controls and
  fictional values were not copied. The existing Student portal shell,
  typography, palette, and spacing were retained; exact video-specific
  reference details remain OPEN.

## Step 6 Notes & Downloads scope — D0-30

- Website `/student/study-materials` and the Expo Student Dashboard's **Notes
  & Downloads** action use the authenticated Student and the existing shared
  `buildStudentDashboardData` selector. Course and Batch choices come only
  from that Student's active profile and enrollments.
- Both views provide resource search, PDF notes/DPPs/worksheets/study-material
  type filters, course and batch context, and the Course → Subject → Chapter
  → Topic organization.
- For the approved local demo Student `STU-DEMO-001`, the views show three
  genuine, locally bundled PDF files: Algebra Basics notes, a Quadratic
  Equations DPP, and a Fractions and Decimals worksheet. Each file is linked
  only to the demo Student's existing Mathematics enrollment and demo Batch.
  Website preview/download and Expo print-preview/download actions use these
  records; no remote URL or Supabase storage is used. Expo download launches
  Android's native print/save dialog so the user can choose **Save as PDF**
  and a device folder. Do not pass `expo-print`'s cache-only `file://` URI to
  an external Android intent; Expo Go does not grant that file access.
- For every other Student, no demo resources are returned. Existing Teacher
  material metadata has no real file and remains out of scope for Student
  access. Search and filters show the existing honest empty state when no
  resources match or no resources are accessible.
- The supplied request included no video attachment. The accessible Figma
  Study Materials prototype contains simulated data and management controls;
  it does not provide authorized Student file records or define the requested
  video-specific layout. No simulated prototype records or Teacher controls
  were reused. The real Student resource source and video reference remain
  OPEN.

## Step 7 Test Results — D0-31

- Website `/student/my-results` and the Expo Student Dashboard's **Test
  Results** quick link use the authenticated Student and shared
  `buildStudentResults` selector. It combines the active Student's published
  local Exam results with the existing demo results; demo assessments appear
  only when the active Student is enrolled in the dedicated Mathematics demo
  Batch.
- `STU-DEMO-001` sees three clearly labelled fictional published assessments.
  Each contains Algebra, Geometry, and Number Systems marks; totals and
  percentages are calculated from those subject marks. Website and Expo show
  the same history, average, latest score, and percentage-by-test chart.
- Legacy local `examResultReferences` contain no marks or published state and
  are not treated as scores. Admin-entered result records use a separate
  versioned local key, require an active Student enrolled in the Exam's Batch,
  and remain hidden from Student views until published. Students receive only
  their own published records.
- Admin Results Management is separate from `/admin/exams`; Admin may save
  drafts and explicitly publish total marks. Published marks are immutable.
  Teacher result access/actions remain denied under D6-02. The existing
  fictional demo assessments remain unchanged.
- Website and Expo local stores remain separate. No migration of existing
  records, Supabase integration, or dependency was added.
- Focused selector verification confirmed three derived demo scores only for
  `STU-DEMO-001` on the dedicated Student Batch, correct total/max/percentage
  calculations, and empty results for a different Student or Batch.
- `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and Android Expo export all
  passed. The Expo export emitted the existing non-blocking
  `@noble/hashes/crypto.js` package-exports warning. Android export verifies
  bundling only; Expo Go was not exercised on a physical device.

## Validation performed

- Student Notes & Downloads completion: `STU-DEMO-001` receives three
  Mathematics resources in both independent local stores. Search, PDF/DPP/
  worksheet filters, course and batch scoping, preview, and download controls
  were wired for the demo Student only. Other Students receive no resources.
- All three website PDF files returned HTTP 200 with `application/pdf`,
  complete `%PDF-1.4` signatures, and no remote or fake URL dependency.
- Lint, workspace typecheck, and the production Website build passed.
- Android Expo export passed to `apps/mobile/dist/android`.

- Website development browser: Demo Student Login opened the Student landing
  with `Avery Demo`, `STU-DEMO-001`, Mathematics, and Student demo batch.
- Student session survived a Website reload. Attempts to open `/admin` or
  `/teacher/dashboard` as Student redirected back to `/student/dashboard`.
- Existing Admin and Teacher demo logins still opened their own portals.
  Attempts by either role to open the Student landing redirected back to that
  role's portal; both sessions survived reload.
- Website login and Student landing had no horizontal overflow at 390, 768,
  and 1440 pixel viewport widths.
- A production Website server did not show the development-only Student login
  option.
- After isolating the Student enrollment from Teacher-assigned Batches, the
  Teacher dashboard roster returned to six; no Teacher assignment or account
  was changed.
- Workspace lint, typecheck, Website production build, and Android Expo export
  passed. Expo export emitted a non-blocking existing `@noble/hashes/crypto.js`
  package-exports warning.
- ADB is unavailable in this environment, so the Expo Go login buttons,
  SecureStore reload, and Student screen have not been tested on a physical
  Android device. Android export success is not device-runtime verification.
- Step 2 Website browser check rendered each requested section, followed the
  Attendance and Courses quick links, restored the dashboard on reload, and
  redirected Student attempts to `/admin` and `/teacher/dashboard` back to the
  Student dashboard. At that time, Assignments and Announcements used honest
  empty states; D0-29 now supplies labelled local samples for `STU-DEMO-001`
  only.
- The Student dashboard and login had no horizontal overflow at 390, 768, and
  1440 pixel widths. The responsive mobile navigation opened, followed a
  section link, and closed.
- A focused shared-selector test with two Students, two Batches, cross-student
  attendance records, and both Batch- and course-level exams verified that
  only the signed-in Student's enrolled-course/batch data is returned.
- Final `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and Android Expo export
  passed. The Expo export still emits the non-blocking `@noble/hashes/crypto.js`
  package-exports warning. Android export was not a device-runtime test.
- Step 3 Website check: development Demo Student Login reached the Student
  Dashboard and the dashboard navigation opened `/student/my-profile`. The
  page displayed Avery Demo's own contact, admission, school, Mathematics,
  Student demo batch, and active account information; missing optional fields
  showed “Not provided.” No edit or save control was present while the
  allowlist remains OPEN.
- The profile survived a Website reload. A Student attempt to open `/admin`
  redirected to `/student/dashboard`. Profile layout had no horizontal
  overflow at 390, 768, or 1440 pixels; the responsive navigation opened at
  390 pixels.
- Step 4 Website browser checks followed Dashboard navigation to
  `/student/my-courses`, displayed only Avery Demo's enrolled Mathematics
  course and Student demo batch, matched a batch-name search, and showed the
  no-results state for an unmatched query. The Modules & Lessons and Learning
  Resources tabs showed honest unavailable states; no generated Teacher demo
  module or prototype progress percentage appeared.
- Student navigation from `/student/my-courses` to `/admin` returned to the
  Student Dashboard. My Courses had no horizontal overflow at 390, 768, or
  1440 pixels; the Website mobile navigation opened. The Expo My Courses and
  Profile navigation controls were bundled but not exercised on a device.
- Final `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and Android Expo
  export passed. Android export emitted the existing non-blocking
  `@noble/hashes/crypto.js` package-exports warning. Expo export confirms
  bundle generation, not Expo Go runtime or physical-device interaction.
- Step 5 Website checks verified the Day/Week toggle, previous/next date
  navigation, Today action, subject/batch/Teacher search, class-detail
  open/close, and navigation to the timetable from the Dashboard. At 390, 768,
  and 1440 pixel widths, the timetable had no horizontal overflow. Displayed
  entries were limited to the signed-in demo Student's enrolled Batch; no
  Teacher roster or unrelated Student data appeared.
- Step 5 adds no class mutation controls. The Website role guard and shared
  selector enforce Student-session and enrollment scoping; Expo code was
  Android-export tested, not exercised on a physical device. Final Step 5
  lint, typecheck, Website build, and Android export results are recorded
  below after verification.
- Step 5 verification completed: `pnpm lint`, `pnpm typecheck`, and
  `pnpm build:web` passed; `pnpm exec expo export --platform android` passed
  and produced the Android JavaScript bundle. Export emitted the existing
  non-blocking `@noble/hashes/crypto.js` package-exports warning. Android
  export is not a physical-device Expo Go test.
- Step 2 Dashboard correction Website browser check rendered the logged-in
  demo Student's Grade 8, Mathematics/Student demo batch, 2 Present / 1 Absent
  (67%), three enrolled-batch classes, one upcoming sample exam, one sample
  assignment, and one sample announcement. Demo entries were visibly labelled;
  no grade/result was displayed. An isolated selector check confirmed
  one-time persistence, no cross-Student sample leakage, and no writes to core
  Attendance or Exam records. Android Expo export validates bundling; no
  physical device was available to verify Expo Go runtime behavior.
- D0-29 verification: `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and
  `pnpm exec expo export --platform android` passed. Android export emitted
  the existing non-blocking `@noble/hashes/crypto.js` package-exports warning.
  Website checks showed no horizontal overflow at 390, 768, and 1440 pixels.
  `adb` is unavailable, so Expo Go runtime/device display remains unverified.
- D0-30 browser verification opened `/student/study-materials` from the
  authenticated `STU-DEMO-001` Dashboard link and showed only its Mathematics
  course and Student demo Batch. The later Step 6 completion added three
  enrollment-scoped demo PDFs for this Student; non-demo Students continue to
  see no resources. Opening `/admin` as the Student redirected to the Student
  Dashboard. The route had no horizontal overflow at 390, 768, or 1440 pixels;
  mobile navigation opened successfully.
- D0-30 `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and
  `pnpm exec expo export --platform android` passed. Android export emitted
  the existing non-blocking `@noble/hashes/crypto.js` package-exports warning.
  Expo export validates bundling only; a physical-device Expo Go runtime check
  was not performed.

## Final Student ERP QA — 2026-12-05

- Website development Demo Student Login reached Avery Demo
  (`STU-DEMO-001`). Dashboard, Profile, Courses, Timetable,
  Notes & Downloads, and Test Results loaded for the Student session.
  The profile showed the signed-in Student's own identity and enrollment.
  Sign-out returned to `/login`, and a signed-out Dashboard request was
  redirected to `/login`.
- At 390×844, 768×1024, and 1440×1024, all six Website routes had no
  horizontal document overflow. Course/timetable search and timetable
  date/view controls worked; Notes search and type filtering returned the
  expected resource, and PDF preview opened and closed. Results showed the
  three labelled Mathematics demo tests with subject marks, totals, and
  history/chart percentages.
- Student attempts to open `/admin` and `/teacher/dashboard` both returned
  to `/student/dashboard`. A post-fix pass over all six routes reported no
  browser console errors. Removed duplicate “Test Results” navigation links
  from the Courses, Profile, Timetable, and Notes pages.
- All three Website download links target bundled PDF files. Each resource
  returned HTTP 200 with `application/pdf`; each local file has a `%PDF-`
  signature and `%%EOF` trailer. The browser automation did not expose a
  download event, so an actual browser save dialog is not claimed as verified.
- `pnpm lint`, `pnpm typecheck`, and `pnpm build:web` passed. Android Expo
  export passed from `apps/mobile` and emitted the existing non-blocking
  `@noble/hashes/crypto.js` package-exports warning.
- No Android device or ADB executable was available. Expo Go login/session,
  native PDF preview/save, keyboard behavior, chart rendering, safe areas,
  scrolling, and on-device Website/Expo visual parity therefore remain
  unverified. Android export confirms bundle generation only.

## Student Attendance + Navigation Enhancement — 2026-12-05

- Added the planned `/student/my-attendance` Website route and Expo screen.
  Both use the shared selector over existing attendance marks for the active
  Student and that Student's enrolled Batches. The separate dashboard-demo
  attendance samples are neither created nor displayed; existing legacy
  sample values in local storage are left untouched. The Dashboard summary
  now also uses only actual recorded marks.
- Daily and monthly calendar views share course/Batch filters and month
  navigation. Daily date selection and session details display only marks
  actually saved for the Student. Unmarked sessions stay unmarked; mixed
  statuses on one date are shown separately. Monthly attendance percentage
  is based on marked sessions; working/present/absent day totals use unique
  dates with saved marks.
- A temporary isolated selector fixture verified Student and enrolled-Batch
  isolation, month filtering, multiple marks on one day, mixed-day handling,
  and percentage totals. It did not write to either app's local data. The
  logged-in Website demo Student has no core attendance marks, so the page
  correctly shows an empty daily state and zero marked days rather than
  inventing attendance.
- Website checks exercised both views, course/Batch selection, previous/next
  month navigation, date selection, the responsive sidebar, active-page
  indication, and navigation to My Courses. The Attendance route had no
  horizontal overflow at mobile, tablet, and desktop widths.
- Expo now has a Teacher-style Student drawer on Dashboard and each Student
  screen, with active-page highlighting and navigation across Dashboard,
  Courses, Attendance, Timetable, Notes, Results, and Profile. ADB/Android
  hardware was unavailable, so Expo Go interaction and real-device visual
  layout remain unverified.
- `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and Android Expo export
  passed. The export emitted the existing non-blocking
  `@noble/hashes/crypto.js` package-exports warning.

## Expo Demo Login Speed Fix

- Admin and Teacher demo cards now submit their existing demo credentials
  through the same validated form and `authenticateLocalUser` flow as manual
  sign-in. They no longer only fill the form. Student still uses its existing
  development-only, enrollment-checked session flow. No password, verifier,
  role check, session rule, dependency, or UI layout was changed.
- Existing device credentials are not overwritten to force the demo login.
  If a device already has a customized Admin or Teacher password, the demo
  button's configured credentials may not match it; that credential must be
  entered manually rather than bypassing or resetting authentication.
- An in-memory smoke test seeded demo credentials and authenticated all three
  roles using the shared auth implementation. It passed: Admin and Teacher
  sessions had the expected roles; the Student session was limited to
  `STU-DEMO-001`. Host timings were 552 ms for seeding, 255 ms for Admin,
  238 ms for Teacher, and about 1 ms for Student session creation. The Admin
  and Teacher timings used Node's WebCrypto PBKDF2 path; they are not Expo Go
  measurements.
- `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and
  `pnpm --filter @coaching-erp/mobile exec expo export --platform android`
  passed. The Android export emitted the existing non-blocking
  `@noble/hashes/crypto.js` package-exports warning.
- Expo Go login speed and credential behavior were not tested on a physical
  Android device because `adb` is unavailable. The app uses the existing
  600,000-iteration PBKDF2 verifier; runtimes without WebCrypto use the
  chunked JavaScript fallback, which is substantially slower. The reported
  host timings do not establish which path or performance is present on the
  user's Expo Go device. Do not treat successful Android bundling as device
  verification.

## Known limitations

- Local Website and Expo data remain separate and do not sync.
- The demo login intentionally does not verify a password. It is hidden
  outside development builds and must not be used as production
  authentication.
- Admin/Teacher PBKDF2 behavior and iteration count are unchanged. A prior
  CPH2721 trace measured about 191 seconds for the JavaScript PBKDF2 fallback;
  device-specific login speed remains unverified.
- Figma responsive states and the 11 unimplemented Student workflows have not
  been confirmed.
- Student assignment and announcement records are not part of the core local
  model. Other Students still see empty states; the new sample records exist
  only in the labelled local demo store for `STU-DEMO-001`.
- A production Student-published resource catalog is not available. The three
  bundled local demo PDFs are shown only to `STU-DEMO-001`; other Students
  have no files until an authorized source is approved.
- The local result model stores result references only, without marks or
  publication state. Only the labelled demo assessments are currently
  displayable; actual published result records need an approved data source.
- Student self-edit fields and save-confirmation behavior remain OPEN pending
  an explicit field allowlist; the current profile route is view-only.

## Expo Go login diagnosis and mobile-only repair (2026-12-06)

- Expo SDK 58's bundled `expo-crypto` has asynchronous digest APIs, but no
  PBKDF2 API for Expo Go. The shared auth code already attempts
  `crypto.subtle.deriveBits`; when unavailable or rejected, it runs the
  required 600,000 PBKDF2-SHA256 iterations in JavaScript, yielding periodically
  so the UI can respond. This yield does not reduce the computation. A prior
  CPH2721 trace recorded about 191 seconds for that fallback.
- On a fresh/unseeded mobile store, `initializeAuth` runs demo seeding before
  normal sign-in. It sequentially derives the Admin and Teacher verifiers, then
  `authenticateLocalUser` derives a third time to verify the submitted
  password. Once demo credentials are seeded, an Admin/Teacher sign-in does
  one verification derivation; restoring a valid saved session does not run
  PBKDF2. This startup ordering explains the extra first-login delay.
- A demo-seeding error previously became an initialization error that blocked
  credential authentication, even where an existing credential could still
  be checked. Mobile sign-in now permits the normal credential/setup flow to
  proceed after this recoverable seed failure; the shared verifier, role
  checks, and active-Teacher check remain authoritative.
- Expo SecureStore read failures previously deleted the saved session and
  returned `null`. The mobile adapter now preserves stored session data,
  reports a clear read error, and allows credential verification to replace a
  session only after successful authentication. SecureStore write/delete
  failures are also surfaced instead of appearing successful. The login screen
  layout, Website auth, credential data, verifier format, and demo identities
  are unchanged.
- `pnpm lint`, `pnpm typecheck`, and Android Expo export passed. Export retains
  the existing non-blocking `@noble/hashes/crypto.js` package-exports warning.
- Device verification was not possible: no Android device, SDK platform-tools,
  or `adb` is available. Therefore no Admin/Teacher timings or interactive
  Expo Go login results are claimed; Android export verifies bundling only.
- PBKDF2 acceleration is still blocked without a native KDF supported by Expo
  Go or approval for a native module/development build. Do not reduce the work
  factor, change existing verifiers, or bypass authentication.

## Website and Expo Go Supabase login

- Website and Expo Go now authenticate through Supabase Auth on the same
  project, configured with app-local environment values. The clients require
  only the publishable/anon key; no service-role key or account-creation
  endpoint is used.
- Each client verifies the Supabase user with `auth.getUser()` and loads the
  caller's own `profiles.account_state` and `user_roles.role` rows under RLS.
  Only active Admin, Teacher, and Student roles route to portals; user metadata
  is not used for authorization. Website sessions use the Supabase SDK's
  persistent browser storage; Expo stores its Supabase session in SecureStore.
- Admin and Teacher demo cards now prefill only the existing account email.
  The Student demo action also only prefills its configured email and requires
  the user to enter a password. The former local PBKDF2 login and direct
  passwordless Student session path were removed. Demo ERP data remains in
  browser localStorage / device SQLite and is not sent to Supabase.
- Hardcoded demo passwords were removed from the login code and setup docs.
  Local environment files are ignored; environment examples contain
  placeholders. No account or role row was created or changed by this task.
- `pnpm lint`, `pnpm typecheck`, Website production build, and Android Expo
  export passed. Expo export retains the existing non-blocking
  `@noble/hashes/crypto.js` package-exports warning.
- The user confirmed the three Supabase accounts and role rows already exist,
  but account status and password parity were not independently verified:
  no account passwords were supplied for a sign-in test. No physical Expo Go
  device or `adb` is available, so the Android export is not a device login
  test.
- OPEN: D6-04's Admin Teacher Login Access still writes local password
  verifiers; it does not change Supabase Auth passwords and no longer affects
  login. A trusted Supabase password-management workflow is outside this
  login-only change and requires separate approval.
- The consolidated login-only SQL setup is
  [20261206190331_login_only_supabase_auth.sql](../supabase/migrations/20261206190331_login_only_supabase_auth.sql).
  It preserves the Auth profile/role tables, active-Admin check, self/active-
  Admin read policies, Auth-user profile trigger, and trusted Teacher/Student
  provisioning functions. Its first-Admin bootstrap locks a private singleton
  state row, requires an email-confirmed Auth user with an invited profile,
  activates only that user, and is executable only by `postgres`; subsequent
  attempts are rejected. ERP business tables, their policies, and receipt
  Storage are excluded because they are not used by the current login-only
  integration; the approved broader schema remains in the master plan. This
  SQL has not been applied or executed.

## Student Dashboard and Navigation — Phase 3 Step 1

- Refined the existing Website and Expo dashboard with consistent Skillora
  branding, proper navigation/section icons, Student profile access, and a
  notification entry point. Expo now has a responsive drawer and persistent
  bottom navigation across existing Student views; all existing destinations
  remain reachable.
- Dashboard class and exam metric cards count only non-demo records. Existing
  approved demo schedule, exam, assignment, and announcement entries remain
  visible only with their local-demo labels. Attendance still comes only from
  recorded marks; no performance, grade, result, notification count, or other
  metric was fabricated.
- Notifications have no approved Student notification source or delivery
  workflow, so both clients show an explicit not-configured state rather than
  inventing payloads or counts. No Student data, session guard, role
  permission, backend, or Supabase behavior was changed.
- `pnpm lint`, `pnpm typecheck`, `pnpm build:web`, and
  `pnpm --filter @coaching-erp/mobile exec expo export --platform android`
  passed. The Expo export emitted the existing non-blocking
  `@noble/hashes/crypto.js` package-exports warning.
- A logged-in Website dashboard and physical Expo Go runtime were not
  available for this pass. The Android export verifies bundling only; it does
  not verify on-device rendering or interaction.
