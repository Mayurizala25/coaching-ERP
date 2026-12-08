import assert from "node:assert/strict";
import { test } from "node:test";
import { createAdminDataService } from "./admin-data.ts";
import {
  filterTeacherMyBatches,
  filterTeacherMyStudents,
  loadTeacherDemoWorkspace,
} from "./teacher-data.ts";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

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
  assert.ok(
    workspace.roster.every((student) => assignedBatchIds.has(student.batchId)),
  );

  const students = filterTeacherMyStudents(workspace);
  assert.equal(students.length, 5);
  assert.ok(students.every(({ isDashboardDemoStudent }) => isDashboardDemoStudent));
  for (const student of students) {
    assert.match(student.label, /^Learner \d+$/);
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
  const otherStudents = filterTeacherMyStudents(otherWorkspace);
  assert.ok(
    otherStudents.every(
      (student) =>
        otherAssignedBatchIds.has(student.batchId) &&
        !students.some((riyaStudent) => riyaStudent.studentId === student.studentId),
    ),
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
