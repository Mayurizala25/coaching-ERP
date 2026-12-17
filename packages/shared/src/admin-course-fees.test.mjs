import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { after, test } from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("./admin-data.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const moduleDirectory = mkdtempSync(path.join(tmpdir(), "admin-course-fees-test-"));
const modulePath = path.join(moduleDirectory, "admin-data.cjs");
writeFileSync(modulePath, compiled);
const courseOptionsSource = readFileSync(
  new URL("./course-options.ts", import.meta.url),
  "utf8",
);
const courseOptionsCompiled = ts.transpileModule(courseOptionsSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const courseOptionsPath = path.join(moduleDirectory, "course-options.js");
writeFileSync(courseOptionsPath, courseOptionsCompiled);
const { createAdminDataService } = await import(
  pathToFileURL(modulePath).href,
);
const {
  DEFAULT_ACADEMIC_CLASS_PRESETS,
  formatCourseFeeSchedule,
  validateAcademicClassDetails,
} = await import(pathToFileURL(courseOptionsPath).href);
for (const name of ["fee-calculations", "admin-dashboard-summary", "student-fees"]) {
  const moduleSource = readFileSync(new URL(`./${name}.ts`, import.meta.url), "utf8");
  const moduleCompiled = ts.transpileModule(moduleSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  writeFileSync(path.join(moduleDirectory, `${name}.js`), moduleCompiled);
}
const { getAdminDashboardSummary } = await import(
  pathToFileURL(path.join(moduleDirectory, "admin-dashboard-summary.js")).href,
);
const { buildStudentFees } = await import(
  pathToFileURL(path.join(moduleDirectory, "student-fees.js")).href,
);
const { buildFeeReceiptHtml } = await import(new URL("./fee-receipt.ts", import.meta.url));
after(() => rmSync(moduleDirectory, { recursive: true, force: true }));

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("course schedules persist independently and admission does not create fee records", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const course = service.courses.create({
    name: "Class 11 · Science A Group · Gujarati Medium",
    category: "Science A Group",
    academicClass: "Class 11",
    medium: "Gujarati",
    entrancePreparation: "JEE",
    subjects: ["Physics", "Chemistry", "Mathematics"],
    monthlyFee: 3500,
    yearlyFee: 36000,
    duration: "12",
  });
  const student = service.students.create({
    displayName: "Demo Student",
    primaryCourseId: course.id,
  });

  service.courses.update(course.id, { yearlyFee: 38000 });

  const reloaded = createAdminDataService(storage);
  assert.equal(reloaded.courses.get(course.id).monthlyFee, 3500);
  assert.equal(reloaded.courses.get(course.id).yearlyFee, 38000);
  assert.deepEqual(reloaded.courses.get(course.id).subjects, [
    "Physics",
    "Chemistry",
    "Mathematics",
  ]);
  assert.equal(reloaded.courses.get(course.id).category, "Science A Group");
  assert.equal(reloaded.courses.get(course.id).medium, "Gujarati");
  assert.equal(reloaded.students.get(student.id).primaryCourseId, course.id);
  assert.deepEqual(reloaded.fees.listForStudent(student.id), []);
});

test("academic class presets cover all approved combinations and validation rules", () => {
  assert.equal(DEFAULT_ACADEMIC_CLASS_PRESETS.length, 44);
  assert.ok(
    DEFAULT_ACADEMIC_CLASS_PRESETS.some(
      ({ academicClass, category, medium }) =>
        academicClass === "Class 11" &&
        category === "Science A Group" &&
        medium === "Gujarati",
    ),
  );
  assert.match(
    validateAcademicClassDetails({
      academicClass: "Class 8",
      category: "",
      board: "",
      medium: "Gujarati",
    }),
    /Choose a board/,
  );
  assert.match(
    validateAcademicClassDetails({
      academicClass: "Class 11",
      category: "",
      board: "",
      medium: "Gujarati",
    }),
    /Choose a category/,
  );
  assert.equal(
    validateAcademicClassDetails({
      academicClass: "Custom Foundation",
      category: "Custom category",
      board: "Custom board",
      medium: "Gujarati",
    }),
    "",
  );
});

test("v4 legacy catalog migration replaces only approved records and detaches batches", () => {
  const storage = createMemoryStorage();
  createAdminDataService(storage);
  const envelope = JSON.parse(storage.getItem("coaching-erp-admin-data"));
  const state = envelope.data;
  const legacyIds = Array.from(
    { length: 18 },
    (_, index) =>
      `88888888-8888-4888-8888-${String(index + 1).padStart(12, "0")}`,
  );
  state.courses = legacyIds.map((id, index) => ({
    ...state.courses[index],
    id,
    name: `Legacy course ${index + 1}`,
    code: `LEGACY-${index + 1}`,
  }));
  state.batches = state.batches.slice(0, 12).map((batch, index) => ({
    ...batch,
    courseId: legacyIds[index],
  }));
  storage.setItem("coaching-erp-admin-data", JSON.stringify(envelope));
  storage.setItem(
    "coaching-erp-admin-data:training-seed-version",
    "4",
  );

  const migrated = createAdminDataService(storage);
  const migratedCourses = migrated.courses.list();
  const migratedBatches = migrated.batches.list();

  assert.equal(migratedCourses.length, 44);
  assert.ok(
    migratedCourses.every(
      ({ monthlyFee, yearlyFee }) =>
        monthlyFee === undefined && yearlyFee === undefined,
    ),
  );
  assert.ok(
    migratedCourses.some(
      ({ name }) =>
        name === "Class 11 · Science A Group · Gujarati Medium",
    ),
  );
  assert.ok(migratedCourses.every(({ id }) => !legacyIds.includes(id)));
  assert.equal(migratedBatches.length, 12);
  assert.ok(migratedBatches.every(({ courseId }) => courseId === ""));
  assert.equal(migrated.enrollments.list().length, state.enrollments.length);
  assert.equal(
    migrated.teacherBatchAssignments.list().length,
    state.teacherBatchAssignments.length,
  );
});

test("v4 catalog migration preserves classes linked to a student", () => {
  const storage = createMemoryStorage();
  createAdminDataService(storage);
  const envelope = JSON.parse(storage.getItem("coaching-erp-admin-data"));
  const state = envelope.data;
  const legacyIds = Array.from(
    { length: 18 },
    (_, index) =>
      `99999999-9999-4999-8999-${String(index + 1).padStart(12, "0")}`,
  );
  state.courses = legacyIds.map((id, index) => ({
    ...state.courses[index],
    id,
    name: `Referenced legacy course ${index + 1}`,
    code: `REF-${index + 1}`,
  }));
  state.batches = state.batches.slice(0, 12).map((batch, index) => ({
    ...batch,
    courseId: legacyIds[index],
  }));
  const student = state.profiles.find((profile) =>
    state.userRoles.some(
      ({ userId, role }) => userId === profile.id && role === "Student",
    ),
  );
  student.primaryCourseId = legacyIds[0];
  storage.setItem("coaching-erp-admin-data", JSON.stringify(envelope));
  storage.setItem(
    "coaching-erp-admin-data:training-seed-version",
    "4",
  );

  const preserved = createAdminDataService(storage);

  assert.ok(preserved.courses.get(legacyIds[0]));
  assert.equal(preserved.students.get(student.id).primaryCourseId, legacyIds[0]);
  assert.equal(preserved.batches.list()[0].courseId, legacyIds[0]);
});

test("student primary courses require an existing course and protect course references", () => {
  const service = createAdminDataService(createMemoryStorage());
  const course = service.courses.create({ name: "Gujarati Std 1" });

  assert.throws(
    () =>
      service.students.create({
        displayName: "Invalid Course Student",
        primaryCourseId: "missing-course",
      }),
    /must reference an existing Course/,
  );
  service.students.create({
    displayName: "Linked Student",
    primaryCourseId: course.id,
  });
  assert.throws(() => service.courses.delete(course.id), /Remove related Students/);
  assert.throws(
    () => service.courses.create({ name: "Invalid Fee Course", monthlyFee: -1 }),
    /must be a nonnegative number/,
  );
});

test("legacy courses and students parse without new catalog fields", () => {
  const service = createAdminDataService(createMemoryStorage());
  const course = service.courses.list()[0];
  const student = service.students.list()[0];

  assert.ok(course);
  assert.ok(student);
  assert.deepEqual(course.subjects, []);
  assert.equal(course.monthlyFee, undefined);
  assert.equal(course.yearlyFee, undefined);
  assert.equal(student.primaryCourseId, "");
});

test("fee ledgers support discounts, due dates, plans, partial payments, and receipt history", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const student = service.students.list()[0];
  const fee = service.fees.create(student.id, {
    description: "Monthly tuition",
    amount: "5000",
    discount: "500",
    dueDate: "2026-12-31",
    planFrequency: "monthly",
  });

  const first = service.fees.recordPayment(fee.id, { amount: "2000", method: "upi" });
  assert.equal(first.status, "unpaid");
  assert.equal(first.payments.length, 1);
  assert.match(first.payments[0].receiptNumber, /^RCP-/);

  const completed = service.fees.recordPayment(fee.id, { amount: "2500", method: "cash" });
  assert.equal(completed.status, "paid");
  assert.equal(completed.paidAt, completed.payments[1].paidAt);
  assert.equal(completed.payments.reduce((sum, payment) => sum + Number(payment.amount), 0), 4500);
  assert.throws(() => service.fees.recordPayment(fee.id, { amount: "1", method: "cash" }), /outstanding fee balance/);

  const persistedFee = createAdminDataService(storage).fees.listForStudent(student.id).find(({ id }) => id === fee.id);
  assert.equal(persistedFee?.payments.length, 2);
});

test("discounted paid totals, Student fee details, dashboard revenue, and receipts use recorded payments", () => {
  const service = createAdminDataService(createMemoryStorage());
  const student = service.students.list()[0];
  const fee = service.fees.create(student.id, {
    description: "Discounted tuition",
    amount: "10000",
    discount: "1000",
  });
  const partial = service.fees.recordPayment(fee.id, { amount: "4000", method: "upi" });
  assert.equal(buildStudentFees(service, student.id).find(({ id }) => id === fee.id)?.paidAmount, 4000);
  assert.equal(buildStudentFees(service, student.id).find(({ id }) => id === fee.id)?.outstandingAmount, 5000);
  const completed = service.fees.recordPayment(fee.id, { amount: "5000", method: "cash" });

  assert.equal(partial.status, "unpaid");
  assert.equal(completed.status, "paid");
  assert.equal(completed.payments.reduce((sum, payment) => sum + Number(payment.amount), 0), 9000);
  const studentFee = buildStudentFees(service, student.id).find(({ id }) => id === fee.id);
  assert.equal(studentFee?.netAmount, 9000);
  assert.equal(studentFee?.paidAmount, 9000);
  assert.equal(studentFee?.outstandingAmount, 0);
  assert.match(studentFee?.receiptReference ?? "", /RCP-/);
  const receipt = buildFeeReceiptHtml({
    studentName: student.displayName,
    description: "Discounted tuition",
    amount: studentFee.paidAmount.toFixed(2),
    paidAt: completed.paidAt,
    receiptReference: studentFee.receiptReference,
  });
  assert.match(receipt, /₹9000\.00/);

  const summary = getAdminDashboardSummary({
    feeRecords: [completed],
    attendanceRecords: [],
  });
  assert.equal(summary.fees.paid.amount, "9000");
  assert.equal(summary.fees.unpaid.amount, "0");
});

test("schema migration preserves existing students and turns paid legacy fees into receipt history", () => {
  const storage = createMemoryStorage();
  const initial = createAdminDataService(storage);
  const student = initial.students.list()[0];
  const fee = initial.fees.create(student.id, { description: "Legacy tuition", amount: "1200" });
  initial.fees.confirmPayment(fee.id);
  const envelope = JSON.parse(storage.getItem("coaching-erp-admin-data"));
  envelope.version = 9;
  const legacyFee = envelope.data.feeRecords.find(({ id }) => id === fee.id);
  delete legacyFee.dueDate;
  delete legacyFee.discount;
  delete legacyFee.planFrequency;
  delete legacyFee.payments;
  storage.setItem("coaching-erp-admin-data", JSON.stringify(envelope));

  const migrated = createAdminDataService(storage);
  assert.ok(migrated.students.get(student.id));
  const migratedFee = migrated.fees.listForStudent(student.id).find(({ id }) => id === fee.id);
  assert.equal(migratedFee?.status, "paid");
  assert.equal(migratedFee?.payments.length, 1);
  assert.equal(migratedFee?.payments[0].amount, "1200");
  assert.equal(migratedFee?.payments[0].method, "other");
});

test("editing a fee plan preserves its payment history and enforces the paid floor", () => {
  const service = createAdminDataService(createMemoryStorage());
  const student = service.students.list()[0];
  const fee = service.fees.create(student.id, {
    description: "Yearly coaching plan",
    amount: "24000",
    discount: "1000",
    planFrequency: "six-month-emi",
  });
  service.fees.recordPayment(fee.id, { amount: "5000", method: "cash" });
  const updated = service.fees.update(fee.id, {
    amount: "26000",
    dueDate: "2027-01-10",
    planFrequency: "yearly",
  });
  assert.equal(updated.amount, "26000");
  assert.equal(updated.dueDate, "2027-01-10");
  assert.equal(updated.planFrequency, "yearly");
  assert.equal(updated.payments.length, 1);
  assert.throws(() => service.fees.update(fee.id, { amount: "4000", discount: "0" }), /payments cannot exceed/);
});

test("course fee schedules format monthly and yearly rates without forced decimals", () => {
  assert.equal(
    formatCourseFeeSchedule({ monthlyFee: 800, yearlyFee: 9600 }),
    "₹800 / month · ₹9,600 / year",
  );
  assert.equal(
    formatCourseFeeSchedule({ monthlyFee: 3500 }),
    "₹3,500 / month",
  );
});
