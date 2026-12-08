# Admin Dashboard verification (2026-12-08)

## Scope and findings

- Reviewed the Website and Expo dashboard wiring for the four KPI cards,
  recorded Paid/Unpaid fee totals, recorded Present/Absent marks, 12-month
  Admissions Trend, Batch Reports shortcut, and all five Quick Actions.
- Both clients read existing local admin data and use the shared summary and
  admissions selectors. The summary counts only fee records with `paid` or
  `unpaid` status and attendance records marked `present` or `absent`; it does
  not infer absence from an unmarked session. The admissions chart uses valid,
  explicit Join Dates and current account states. Batch Reports opens the
  existing Batches report view. Collect Fees first selects a Student.
- Reviewed Website responsive breakpoints (desktop, tablet, and narrow phone)
  and the horizontally scrollable 12-month chart; the Expo chart is also
  horizontally scrollable and Quick Actions wrap. Source-level routes and
  handlers resolve to approved Admin destinations.
- No confirmed dashboard defect was found. No application code, records,
  permissions, schema, or Supabase migration was changed.

## Validation

- `pnpm lint` — passed.
- `pnpm typecheck` — passed for shared, web, and mobile workspaces.
- `pnpm build:web` — passed; Admin routes were produced.
- `pnpm --filter @coaching-erp/mobile exec expo export --platform android` —
  passed. Expo emitted the existing `@noble/hashes/crypto.js` package-exports
  warning; the Android bundle completed.
- Focused shared tests for dashboard fee/attendance totals and admissions
  grouping/date exclusions — 4 passed.
- `node --test packages/shared/src/*.test.mjs` — not fully runnable on the
  installed Node 24.13.0: the admissions and dashboard summary test files
  passed, but three unrelated existing suites failed while Node stripped
  TypeScript containing constructor parameter properties. No `tsx` runner or
  project test script is configured.

## Remaining verification limits

- No Android device/emulator or `adb` is available, so interactive Expo Go
  rendering, taps, and device-size behavior could not be exercised. Android
  export verifies bundling only.
- No authenticated Admin browser session was available for a live Website
  walkthrough; web route compilation and responsive source rules were checked.
- Data values are intentionally not listed or modified during this audit.
