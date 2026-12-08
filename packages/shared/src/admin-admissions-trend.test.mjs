import assert from "node:assert/strict";
import { test } from "node:test";
import { getAdminAdmissionsTrend } from "./admin-admissions-trend.ts";

test("admissions trend groups explicit join dates by month and current account state", () => {
  const trend = getAdminAdmissionsTrend(
    [
      { joinDate: "2026-12-01", accountState: "active" },
      { joinDate: "2026-12-08", accountState: "invited" },
      { joinDate: "2026-11-30", accountState: "suspended" },
    ],
    new Date(2026, 11, 8, 12),
  );

  assert.equal(trend.length, 12);
  assert.deepEqual(trend[trend.length - 1], {
    month: "2026-12",
    total: 2,
    statusCounts: { active: 1, invited: 1, suspended: 0 },
  });
  assert.deepEqual(trend[trend.length - 2], {
    month: "2026-11",
    total: 1,
    statusCounts: { active: 0, invited: 0, suspended: 1 },
  });
});

test("admissions trend excludes missing, invalid, future, and out-of-range dates", () => {
  const trend = getAdminAdmissionsTrend(
    [
      { joinDate: "", accountState: "active" },
      { joinDate: "2026-02-30", accountState: "active" },
      { joinDate: "2027-01-01", accountState: "invited" },
      { joinDate: "2025-11-30", accountState: "suspended" },
    ],
    new Date(2026, 11, 8, 12),
  );

  assert.equal(trend.reduce((total, month) => total + month.total, 0), 0);
});
