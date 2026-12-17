import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const moduleDirectory = mkdtempSync(path.join(tmpdir(), "admin-dashboard-summary-test-"));
for (const name of ["fee-calculations", "admin-dashboard-summary"]) {
  const source = readFileSync(new URL(`./${name}.ts`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  writeFileSync(path.join(moduleDirectory, `${name}.js`), compiled);
}
const { getAdminDashboardSummary } = await import(
  pathToFileURL(path.join(moduleDirectory, "admin-dashboard-summary.js")).href,
);
after(() => rmSync(moduleDirectory, { recursive: true, force: true }));

test("dashboard summary totals only recorded paid, unpaid, present, and absent entries", () => {
  const summary = getAdminDashboardSummary({
    feeRecords: [
      { amount: "12.5", discount: "0", payments: [{ amount: "12.5" }], status: "paid" },
      { amount: "7.50", discount: "0", payments: [{ amount: "7.5" }], status: "paid" },
      { amount: "3.25", discount: "0", payments: [], status: "unpaid" },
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

test("dashboard revenue uses actual payments and discounted outstanding balance", () => {
  const fee = {
    amount: "10000",
    discount: "1000",
    status: "paid",
    payments: [{ amount: "4000" }, { amount: "5000" }],
  };
  const summary = getAdminDashboardSummary({ feeRecords: [fee], attendanceRecords: [] });
  assert.deepEqual(summary.fees, {
    paid: { count: 1, amount: "9000" },
    unpaid: { count: 0, amount: "0" },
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
