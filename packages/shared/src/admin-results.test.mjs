import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ADMIN_DATA_STORAGE_KEY,
  createAdminDataService,
  EXAM_RESULTS_STORAGE_KEY,
} from "./admin-data.ts";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("Admin result drafts publish only to the matching Student without changing the existing store", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const enrollment = service.enrollments.list()[0];
  assert.ok(enrollment);
  const batch = service.batches.get(enrollment.batchId);
  const otherStudent = service.students.create({
    displayName: "Other Test Student",
    accountState: "active",
  });
  const examType = service.examTypes.create({ name: "Result Test" });
  const exam = service.exams.create({
    examTypeId: examType.id,
    batchId: batch.id,
    courseId: batch.courseId,
    name: "Result Workflow Test",
    examDate: "2026-12-01",
    totalMarks: 100,
  });
  const legacyEnvelope = JSON.parse(storage.getItem(ADMIN_DATA_STORAGE_KEY));
  legacyEnvelope.data.examResultReferences = [
    { examId: exam.id, studentId: otherStudent.id },
  ];
  storage.setItem(ADMIN_DATA_STORAGE_KEY, JSON.stringify(legacyEnvelope));
  const existingAdminData = storage.getItem(ADMIN_DATA_STORAGE_KEY);

  const draft = service.examResults.saveDraft({
    examId: exam.id,
    studentId: enrollment.studentId,
    marksObtained: 81,
  });
  assert.equal(draft.status, "draft");
  assert.equal(
    service.examResults.listPublishedForStudent(enrollment.studentId).length,
    0,
  );
  assert.equal(storage.getItem(ADMIN_DATA_STORAGE_KEY), existingAdminData);
  assert.ok(
    storage
      .getItem(EXAM_RESULTS_STORAGE_KEY)
      .includes('"status":"draft"'),
  );

  const published = service.examResults.publish(draft.id);
  assert.equal(published.status, "published");
  assert.deepEqual(
    service.examResults
      .listPublishedForStudent(enrollment.studentId)
      .map(({ id }) => id),
    [draft.id],
  );
  assert.equal(service.examResults.listPublishedForStudent(otherStudent.id).length, 0);
  assert.deepEqual(service.examResults.listReferences(), [
    { examId: exam.id, studentId: otherStudent.id },
    { examId: exam.id, studentId: enrollment.studentId },
  ]);
  assert.throws(
    () => service.students.delete(otherStudent.id),
    /Remove related records before deleting this Student/,
  );
  assert.throws(
    () => service.students.delete(enrollment.studentId),
    /Remove related records before deleting this Student/,
  );
  assert.equal(storage.getItem(ADMIN_DATA_STORAGE_KEY), existingAdminData);
  assert.throws(
    () => service.examResults.saveDraft({
      examId: exam.id,
      studentId: enrollment.studentId,
      marksObtained: 90,
    }),
    /Published results cannot be edited/,
  );
  assert.throws(() => service.examResults.publish(draft.id), /cannot be changed/);
});

test("result entry rejects marks over the Exam maximum and Students outside its Batch", () => {
  const service = createAdminDataService(createMemoryStorage());
  const enrollment = service.enrollments.list()[0];
  assert.ok(enrollment);
  const batch = service.batches.get(enrollment.batchId);
  const examType = service.examTypes.create({ name: "Eligibility Test" });
  const exam = service.exams.create({
    examTypeId: examType.id,
    batchId: batch.id,
    courseId: batch.courseId,
    totalMarks: 20,
  });
  const outsideStudent = service.students.create({
    displayName: "Not Enrolled Student",
    accountState: "active",
  });

  assert.throws(
    () => service.examResults.saveDraft({
      examId: exam.id,
      studentId: enrollment.studentId,
      marksObtained: 21,
    }),
    /cannot exceed/,
  );
  assert.throws(
    () => service.examResults.saveDraft({
      examId: exam.id,
      studentId: outsideStudent.id,
      marksObtained: 10,
    }),
    /active Student enrolled/,
  );
});

test("Batch deletion rejects Exams even when the Batch has no other relationships", () => {
  const service = createAdminDataService(createMemoryStorage());
  const course = service.courses.list()[0];
  assert.ok(course);
  const batch = service.batches.create({
    name: "Delete Guard Test Batch",
    courseId: course.id,
    code: "DELETE-GUARD",
    description: "",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    capacity: 10,
  });
  const examType = service.examTypes.create({ name: "Delete Guard Test" });
  service.exams.create({
    examTypeId: examType.id,
    batchId: batch.id,
    courseId: course.id,
    name: "Batch Delete Guard Test",
    examDate: "2026-12-15",
    totalMarks: 100,
  });

  assert.throws(
    () => service.batches.delete(batch.id),
    /Remove related assignments, enrollments, attendance sessions, and Exams/,
  );
});
