import assert from "node:assert/strict";
import { test } from "node:test";
import { getAdminDashboardSummary } from "./admin-dashboard-summary.ts";

test("dashboard summary totals only recorded paid, unpaid, present, and absent entries", () => {
  const summary = getAdminDashboardSummary({
    feeRecords: [
      { amount: "12.5", status: "paid" },
      { amount: "7.50", status: "paid" },
      { amount: "3.25", status: "unpaid" },
    ],
    attendanceRecords: [
      { status: "present" },
      { status: "absent" },
      { status: "present" },
    ],
  });

  assert.deepEqual(summary, {
    fees: {
      paid: { count: 2, amount: "20" },
      unpaid: { count: 1, amount: "3.25" },
    },
    attendance: { presentCount: 2, absentCount: 1 },
  });
});

test("dashboard summary returns zero totals when no records exist", () => {
  assert.deepEqual(
    getAdminDashboardSummary({ feeRecords: [], attendanceRecords: [] }),
    {
      fees: {
        paid: { count: 0, amount: "0" },
        unpaid: { count: 0, amount: "0" },
      },
      attendance: { presentCount: 0, absentCount: 0 },
    },
  );
});
