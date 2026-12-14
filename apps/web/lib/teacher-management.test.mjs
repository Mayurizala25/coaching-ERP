import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyTeacherAdminRecord,
  getTeacherAttendanceForDate,
  markTeacherSelfAttendance,
  readTeacherAdminData,
  writeTeacherAdminData,
} from "../../../packages/shared/src/teacher-management.ts";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("self attendance saves a timestamp once per local date and is shared with Admin", () => {
  const storage = createMemoryStorage();
  const firstMarkTime = new Date(2026, 11, 9, 9, 15, 30);
  const first = markTeacherSelfAttendance(
    "teacher-1",
    "present",
    firstMarkTime,
    storage,
  );

  assert.equal(first.alreadyRecorded, false);
  assert.equal(first.attendance.date, "2026-12-09");
  assert.equal(first.attendance.status, "present");
  assert.equal(first.attendance.markedAt, firstMarkTime.toISOString());
  assert.deepEqual(
    getTeacherAttendanceForDate("teacher-1", "2026-12-09", storage),
    first.attendance,
  );

  const second = markTeacherSelfAttendance(
    "teacher-1",
    "absent",
    new Date(2026, 11, 9, 10, 0),
    storage,
  );
  assert.equal(second.alreadyRecorded, true);
  assert.equal(second.attendance.status, "present");
  assert.equal(second.attendance.markedAt, firstMarkTime.toISOString());
  assert.equal(
    readTeacherAdminData(storage)["teacher-1"].attendance.length,
    1,
  );
});

test("self attendance is independent per Teacher and preserves an existing Admin mark", () => {
  const storage = createMemoryStorage();
  const date = "2026-12-09";
  const adminRecord = {
    ...emptyTeacherAdminRecord(),
    attendance: [{ date, status: "leave", note: "Approved leave" }],
  };
  writeTeacherAdminData({ "teacher-1": adminRecord }, storage);

  const existing = markTeacherSelfAttendance(
    "teacher-1",
    "present",
    new Date(2026, 11, 9, 9, 0),
    storage,
  );
  const secondTeacher = markTeacherSelfAttendance(
    "teacher-2",
    "absent",
    new Date(2026, 11, 9, 9, 5),
    storage,
  );

  assert.equal(existing.alreadyRecorded, true);
  assert.deepEqual(existing.attendance, adminRecord.attendance[0]);
  assert.equal(secondTeacher.alreadyRecorded, false);
  assert.equal(
    getTeacherAttendanceForDate("teacher-2", date, storage).status,
    "absent",
  );
  assert.equal(readTeacherAdminData(storage)["teacher-1"].attendance.length, 1);
  assert.equal(readTeacherAdminData(storage)["teacher-2"].attendance.length, 1);
});

test("self attendance refuses ambiguous duplicate same-day records without writing", () => {
  const storage = createMemoryStorage();
  const data = {
    "teacher-1": {
      ...emptyTeacherAdminRecord(),
      attendance: [
        { date: "2026-12-09", status: "present", note: "" },
        { date: "2026-12-09", status: "absent", note: "" },
      ],
    },
  };
  writeTeacherAdminData(data, storage);
  const before = readTeacherAdminData(storage);

  assert.throws(
    () =>
      markTeacherSelfAttendance(
        "teacher-1",
        "present",
        new Date(2026, 11, 9, 9, 0),
        storage,
      ),
    /Multiple Teacher attendance records exist/,
  );
  assert.deepEqual(readTeacherAdminData(storage), before);
});
