import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { after, test } from "node:test";
import ts from "typescript";

const moduleDirectory = mkdtempSync(path.join(tmpdir(), "teacher-data-test-"));
for (const filename of [
  "course-options.ts",
  "admin-data.ts",
  "teacher-data.ts",
]) {
  const source = readFileSync(new URL(`./${filename}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  writeFileSync(
    path.join(moduleDirectory, filename.replace(/\.ts$/, ".js")),
    compiled,
  );
}
const { createAdminDataService } = await import(
  pathToFileURL(path.join(moduleDirectory, "admin-data.js")).href,
);
const {
  buildTeacherDashboardSummary,
  filterTeacherMyBatches,
  filterTeacherMyStudents,
  filterTeacherTimetableSessions,
  loadTeacherDemoWorkspace,
} = await import(
  pathToFileURL(path.join(moduleDirectory, "teacher-data.js")).href,
);
after(() => rmSync(moduleDirectory, { recursive: true, force: true }));

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("Teacher dashboard next-class detail skips completed sessions today", () => {
  const workspace = {
    sessions: [
      {
        id: "completed",
        batchId: "batch",
        batchName: "Morning",
        courseName: "Mathematics",
        date: "2026-12-09",
        startTime: "09:00",
        endTime: "10:00",
        topic: "Completed class",
      },
      {
        id: "upcoming",
        batchId: "batch",
        batchName: "Morning",
        courseName: "Mathematics",
        date: "2026-12-09",
        startTime: "16:00",
        endTime: "17:00",
        topic: "Upcoming class",
      },
      {
        id: "tomorrow",
        batchId: "batch",
        batchName: "Morning",
        courseName: "Mathematics",
        date: "2026-12-10",
        startTime: "09:00",
        endTime: "10:00",
        topic: "Tomorrow's class",
      },
    ],
    roster: [],
    attendance: [],
  };
  const summary = buildTeacherDashboardSummary(
    workspace,
    new Date(2026, 11, 9, 15, 0),
  );

  assert.equal(summary.todaySessions.length, 2);
  assert.equal(summary.nextTodaySession?.id, "upcoming");

  const completedOnlySummary = buildTeacherDashboardSummary(
    { ...workspace, sessions: [workspace.sessions[0]] },
    new Date(2026, 11, 9, 15, 0),
  );
  assert.equal(completedOnlySummary.nextTodaySession, null);
});

test("Teacher batches and student lists stay within the signed-in Teacher's assignments", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const teacher = service.teachers
    .list()
    .find(({ displayName }) => displayName === "Riya Teacher");
  assert.ok(teacher);

  const assignedBatchIds = new Set(
    service.teacherBatchAssignments
      .list()
      .filter(({ teacherId }) => teacherId === teacher.id)
      .map(({ batchId }) => batchId),
  );
  assert.ok(assignedBatchIds.size > 0);
  const allBatchIds = new Set(service.batches.list().map(({ id }) => id));
  assert.ok([...allBatchIds].some((id) => !assignedBatchIds.has(id)));

  const workspace = loadTeacherDemoWorkspace(service, storage, teacher.id);
  assert.deepEqual(
    workspace.batches.map(({ id }) => id).sort(),
    [...assignedBatchIds].sort(),
  );
  assert.ok(workspace.sessions.length > 0);
  assert.ok(
    workspace.sessions.every((session) =>
      assignedBatchIds.has(session.batchId),
    ),
  );
  assert.ok(
    workspace.roster.every((student) => assignedBatchIds.has(student.batchId)),
  );

  const students = filterTeacherMyStudents(workspace);
  const assignedEnrollmentCount = service.enrollments
    .list()
    .filter(({ batchId }) => assignedBatchIds.has(batchId)).length;
  assert.equal(students.length, assignedEnrollmentCount);
  assert.ok(students.length >= 5);
  assert.ok(students.some(({ isDashboardDemoStudent }) => !isDashboardDemoStudent));
  const assignedStudentNames = new Set(
    service.students.list().map(({ displayName }) => displayName),
  );
  for (const student of students) {
    assert.ok(assignedStudentNames.has(student.label));
    assert.equal(typeof student.admissionNumber, "string");
    assert.equal(typeof student.currentClass, "string");
    assert.equal(typeof student.educationBoard, "string");
    assert.equal(typeof student.medium, "string");
    assert.equal("displayName" in student, false);
    assert.equal("email" in student, false);
    assert.equal("phone" in student, false);
    assert.equal("accountState" in student, false);
  }
  assert.deepEqual(
    filterTeacherMyStudents(workspace, { search: students[0].label }).map(
      ({ studentId }) => studentId,
    ),
    [students[0].studentId],
  );
  assert.ok(
    filterTeacherMyStudents(workspace, { batchId: [...assignedBatchIds][0] }).every(
      ({ batchId }) => batchId === [...assignedBatchIds][0],
    ),
  );

  const otherTeacher = service.teachers
    .list()
    .find(({ displayName }) => displayName === "Arjun Teacher");
  assert.ok(otherTeacher);
  const otherAssignedBatchIds = new Set(
    service.teacherBatchAssignments
      .list()
      .filter(({ teacherId }) => teacherId === otherTeacher.id)
      .map(({ batchId }) => batchId),
  );
  assert.ok(otherAssignedBatchIds.size > 0);
  const otherWorkspace = loadTeacherDemoWorkspace(
    service,
    storage,
    otherTeacher.id,
  );
  assert.deepEqual(
    otherWorkspace.batches.map(({ id }) => id).sort(),
    [...otherAssignedBatchIds].sort(),
  );
  assert.ok(
    otherWorkspace.sessions.every((session) =>
      otherAssignedBatchIds.has(session.batchId),
    ),
  );
  assert.ok(
    otherWorkspace.sessions.every(
      (session) =>
        !workspace.sessions.some(
          (riyaSession) => riyaSession.id === session.id,
        ),
    ),
  );
  const otherStudents = filterTeacherMyStudents(otherWorkspace);
  assert.ok(
    otherStudents.every(
      (student) =>
        otherAssignedBatchIds.has(student.batchId) &&
        !students.some((riyaStudent) => riyaStudent.studentId === student.studentId),
    ),
  );
});

test("Timetable shows only assigned sessions and composes date and search filters", () => {
  const workspace = {
    batches: [
      { id: "morning", courseId: "math" },
      { id: "evening", courseId: "science" },
    ],
    sessions: [
      {
        id: "tuesday",
        batchId: "morning",
        batchName: "Morning",
        courseName: "Mathematics",
        date: "2026-12-08",
        startTime: "16:00",
      },
      {
        id: "wednesday",
        batchId: "evening",
        batchName: "Evening",
        courseName: "Science",
        date: "2026-12-09",
        startTime: "16:00",
        topic: "Functions and graphs",
      },
      {
        id: "friday",
        batchId: "morning",
        batchName: "Morning",
        courseName: "Mathematics",
        date: "2026-12-11",
        startTime: "16:00",
      },
      {
        id: "unassigned",
        batchId: "unassigned",
        batchName: "Unassigned",
        courseName: "Other",
        date: "2026-12-09",
        startTime: "17:00",
        topic: "Hidden session",
      },
      {
        id: "next-week",
        batchId: "morning",
        batchName: "Morning",
        courseName: "Mathematics",
        date: "2026-12-14",
        startTime: "16:00",
      },
    ],
  };
  const sessionIds = (filters) =>
    filterTeacherTimetableSessions(workspace, filters).map(
      ({ id }) => id,
    );

  assert.deepEqual(
    sessionIds({ date: "2026-12-09", view: "week" }),
    ["tuesday", "wednesday", "friday"],
  );
  assert.deepEqual(
    sessionIds({ date: "2026-12-09", view: "day" }),
    ["wednesday"],
  );
  assert.deepEqual(
    sessionIds({ date: "2026-12-09", view: "week", search: "graphs" }),
    ["wednesday"],
  );
  assert.deepEqual(
    sessionIds({
      date: "2026-12-09",
      view: "week",
      batchId: "morning",
      courseId: "math",
    }),
    ["tuesday", "friday"],
  );
});

test("My Batches search, course, schedule, and recorded-date filters compose", () => {
  const workspace = {
    batches: [
      {
        id: "math-morning",
        name: "Morning",
        code: "MATH-AM",
        courseId: "math",
        courseName: "Mathematics",
        startDate: "2026-01-05",
        endDate: "2026-06-30",
        studentCount: 6,
      },
      {
        id: "physics-evening",
        name: "Evening",
        code: "PHY-PM",
        courseId: "physics",
        courseName: "Physics",
        startDate: "2026-08-01",
        endDate: "2027-01-31",
        studentCount: 2,
      },
      {
        id: "math-weekend",
        name: "Weekend",
        code: "MATH-WE",
        courseId: "math",
        courseName: "Mathematics",
        startDate: "",
        endDate: "",
        studentCount: 1,
      },
    ],
    sessions: [{ batchId: "math-morning" }],
  };

  assert.deepEqual(
    filterTeacherMyBatches(workspace, { search: "math-we" }).map(({ id }) => id),
    ["math-weekend"],
  );
  assert.deepEqual(
    filterTeacherMyBatches(workspace, { courseId: "math" }).map(({ id }) => id),
    ["math-morning", "math-weekend"],
  );
  assert.deepEqual(
    filterTeacherMyBatches(workspace, { schedule: "scheduled" }).map(
      ({ id }) => id,
    ),
    ["math-morning"],
  );
  assert.deepEqual(
    filterTeacherMyBatches(workspace, {
      startsOnOrAfter: "2026-01-01",
    }).map(({ id }) => id),
    ["math-morning", "physics-evening"],
  );
  assert.deepEqual(
    filterTeacherMyBatches(workspace, {
      endsOnOrBefore: "2026-12-31",
    }).map(({ id }) => id),
    ["math-morning"],
  );
  assert.deepEqual(
    filterTeacherMyBatches(workspace, {
      courseId: "math",
      schedule: "unscheduled",
      startsOnOrAfter: "2026-01-01",
      endsOnOrBefore: "2026-12-31",
    }).map(({ id }) => id),
    [],
  );
  assert.deepEqual(
    filterTeacherMyBatches(workspace, { startsOnOrAfter: "not-a-date" }),
    [],
  );
  assert.deepEqual(
    filterTeacherMyBatches(workspace, { startsOnOrAfter: "2026-02-31" }),
    [],
  );
});
