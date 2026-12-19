# Skillora · Android design review

This is a clickable design prototype. No real credentials, files, attendance marks, or academic records are sent or stored. Nothing in the existing website, Expo app, Flutter app, or backend is changed.

## References received

Five PNGs: three desktop sign-in views, one Teacher dashboard, and one Student dashboard. No Stitch ZIP, source code, or additional application screens were attached. The approved scope of any source-only module, user permission, file access, or form field must be checked against that source before implementation.

| Reference | Observed |
| --- | --- |
| Sign-in | Skillora Institute ERP, secure portal, account email/password, demo accounts grouped by role, separate admin workspace outside this brief |
| Teacher | Dashboard, My Timetable, My Batches, My Students, Attendance, My Courses & Materials, Assignments, Live Classes, My Profile, sign out; assigned-batch scope, anonymized learners, once-per-day self-attendance, aggregate attendance and pending existing sessions |
| Student | Dashboard, My Courses, My Batches, Attendance, My Timetable, Assignments, Live Classes, Fees & Receipts, Notes & Downloads, My Profile, notification entry, sign out; own profile, enrollment and attendance only |

Subscreens not pictured (including assignment creation/submission, details, session roster marking, settings and receipts) are brief-based layouts, not statements of verified permissions. Files and receipts are clearly labeled samples. No admin controls, payment flow, material authoring, contact-data access, or live meeting creation is implied.

## Review guide

1. Pick Teacher or Student in the screen library. Start from the Dashboard or select Sign in, then use the demo account. Do not enter real credentials.
2. Use the device’s bottom navigation, More, and back buttons. The library is an independent reviewer shortcut to every requested screen.
3. Use the Inspector’s screen-state controls for loading, empty, error, success and form validation examples. The sign-out confirmation includes a keyboard-accessible dialog.
4. Open **Design system** for shared color, typography, controls, lists, notifications, feedback and layout specimens. Open **Flow map** for clickable paths.
5. Sample attendance, submissions, assignment creation and read notices are held only in memory. Refresh restores the baseline.

### Android specifications

- Reference viewport: 390 × 844; the review device fits the available window.
- Roboto on-device, with system fallback. Inter in the outer review workspace.
- Display 29/700, sections 18/700, body and controls 14/400–700, compact badges and navigation labels 12/700.
- Light dashboard surfaces with deep purple navigation and a navy sign-in pairing. Darkened muted text for contrast against white and pale grey.
- 44+ CSS-pixel minimum targets, status strip and gesture inset, local content scrolling, keyboard focus, and reduced-motion support.

The linked prototype and source live in the Make project. This archive contains a browser-playable snapshot, portable vector assets and flow diagrams, and handoff tokens. It is not a native `.fig` file or a Google Stitch export.
