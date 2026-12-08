import assert from "node:assert/strict";
import { test } from "node:test";
import { createAdminDataService } from "./admin-data.ts";
import {
  loadTeacherDemoWorkspace,
  saveTeacherAttendance,
} from "./teacher-data.ts";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function isolatedFixture() {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const teacher = service.teachers.list().find(({ displayName }) => displayName === "Riya Teacher");
  assert.ok(teacher);
  const workspace = loadTeacherDemoWorkspace(service, storage, teacher.id);
  assert.ok(workspace.batches.length > 0);
  const batch = workspace.batches[0];
  const roster = workspace.roster.filter(({ batchId }) => batchId === batch.id);
  assert.ok(roster.length > 0);
  return { storage, service, teacher, workspace, batch, roster };
}

test("Teacher can save and correct assigned-session marks; changes survive service reload", () => {
  const { storage, service, teacher, batch, roster } = isolatedFixture();
  const session = service.attendanceSessions.create({
    batchId: batch.id,
    date: "2098-07-03",
    startTime: "09:00",
    endTime: "10:00",
    topic: "Isolated workflow test",
  });
  const initialMarks = roster.map((student, index) => ({
    studentId: student.studentId,
    status: index === 0 ? "absent" : "present",
  }));

  const saved = saveTeacherAttendance(service, teacher.id, session.id, initialMarks);
  assert.equal(saved.length, roster.length);
  assert.equal(new Set(saved.map(({ studentId }) => studentId)).size, roster.length);
  assert.equal(saved.find(({ studentId }) => studentId === roster[0].studentId).status, "absent");
  const originalCreatedAt = saved[0].createdAt;

  const correctedMarks = initialMarks.map((mark, index) =>
    index === 0 ? { ...mark, status: "present" } : mark,
  );
  const corrected = saveTeacherAttendance(service, teacher.id, session.id, correctedMarks);
  assert.equal(corrected.find(({ studentId }) => studentId === roster[0].studentId).status, "present");
  assert.equal(corrected.find(({ studentId }) => studentId === roster[0].studentId).createdAt, originalCreatedAt);

  const refreshedService = createAdminDataService(storage);
  const refreshed = loadTeacherDemoWorkspace(refreshedService, storage, teacher.id);
  const persisted = refreshed.attendance.filter(({ sessionId }) => sessionId === session.id);
  assert.equal(persisted.length, roster.length);
  assert.equal(persisted.find(({ studentId }) => studentId === roster[0].studentId).status, "present");
});

test("Teacher cannot write unassigned sessions, out-of-roster records, or unapproved statuses", () => {
  const { storage, service, teacher, workspace, batch, roster } = isolatedFixture();
  const beforeRecords = service.attendanceRecords.list();
  const assignedBatchIds = new Set(workspace.batches.map(({ id }) => id));
  const unassignedBatch = service.batches.list().find(({ id }) => !assignedBatchIds.has(id));
  assert.ok(unassignedBatch);
  const unassignedSession = service.attendanceSessions.create({
    batchId: unassignedBatch.id,
    date: "2098-07-02",
    topic: "Isolated unassigned test",
  });
  assert.throws(
    () => saveTeacherAttendance(service, teacher.id, unassignedSession.id, []),
    /existing session in your assigned batches/,
  );
  assert.equal(service.attendanceRecords.list().length, beforeRecords.length);

  const assignedSession = service.attendanceSessions.create({
    batchId: batch.id,
    date: "2098-07-04",
    topic: "Isolated restricted-record test",
  });
  const rosterIds = new Set(roster.map(({ studentId }) => studentId));
  const outsideStudent = service.students.list().find(({ id }) => !rosterIds.has(id));
  assert.ok(outsideStudent);
  const outOfRosterMarks = roster.map((student, index) => ({
    studentId: index === 0 ? outsideStudent.id : student.studentId,
    status: "present",
  }));
  assert.throws(
    () => saveTeacherAttendance(service, teacher.id, assignedSession.id, outOfRosterMarks),
    /assigned-batch roster/,
  );
  assert.throws(
    () => saveTeacherAttendance(service, teacher.id, assignedSession.id, roster.map(({ studentId }) => ({ studentId, status: "late" }))),
    /only the approved Present and Absent values/,
  );
  assert.equal(service.attendanceRecords.list().length, beforeRecords.length);
});
