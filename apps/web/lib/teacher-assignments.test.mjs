import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createTeacherAssignment,
  listStudentAssignments,
  listTeacherAssignmentSubmissions,
  listTeacherAssignments,
  publishTeacherAssignment,
  reviewTeacherSubmission,
  seedTeacherDemoAssignments,
  submitStudentAssignment,
} from "./teacher-assignments.ts";

function createRepository() {
  const assignments = new Map();
  const submissions = new Map();
  return {
    listAssignments: async () => [...assignments.values()],
    putAssignment: async (value) => assignments.set(value.id, value),
    listSubmissions: async () => [...submissions.values()],
    putSubmission: async (value) => submissions.set(value.id, value),
    assignments,
    submissions,
  };
}

function namedBlob(text, name, type) {
  const blob = new Blob([text], { type });
  Object.defineProperty(blob, "name", { value: name });
  return blob;
}

const teacherScope = {
  courses: [
    { id: "math-10", name: "Class 10 Mathematics", subjects: ["Algebra", "Geometry"] },
    { id: "physics-10", name: "Class 10 Physics", subjects: ["Mechanics"] },
  ],
  batches: [
    { id: "math-a", name: "Class 10 Math A", courseId: "math-10" },
    { id: "physics-a", name: "Class 10 Physics A", courseId: "physics-10" },
  ],
  students: [
    { id: "student-1", name: "Aarav Mehta", admissionNumber: "STU-1001", batchIds: ["math-a"] },
    { id: "student-2", name: "Mira Shah", admissionNumber: "STU-1002", batchIds: ["physics-a"] },
  ],
};

const studentScope = {
  courses: [teacherScope.courses[0]],
  batches: [teacherScope.batches[0]],
};

function assignmentDraft(overrides = {}) {
  return {
    courseId: "math-10",
    batchId: "math-a",
    subject: "Algebra",
    title: "Linear equations practice",
    dueDate: "2026-12-20",
    instructions: "Solve each equation and show your steps.",
    ...overrides,
  };
}

test("teacher creates a subject-wise published text assignment in an assigned batch", async () => {
  const repository = createRepository();
  const created = await createTeacherAssignment(
    "teacher-1", teacherScope, assignmentDraft(), repository,
    new Date("2026-12-10T10:00:00.000Z"), () => "assignment-1",
  );
  assert.equal(created.published, true);
  assert.equal(created.subject, "Algebra");
  assert.equal(created.courseName, "Class 10 Mathematics");
  assert.equal((await listTeacherAssignments("teacher-1", teacherScope, repository)).length, 1);
  assert.equal((await listStudentAssignments("student-1", studentScope, repository)).length, 1);
});

test("PDF and DOCX assignment uploads are accepted and unsupported formats are rejected", async () => {
  const repository = createRepository();
  const pdf = namedBlob("%PDF-1.4", "algebra-practice.pdf", "application/pdf");
  const uploaded = await createTeacherAssignment(
    "teacher-1", teacherScope,
    assignmentDraft({ title: "Algebra handout", instructions: "", attachment: pdf }),
    repository, new Date("2026-12-10T10:00:00.000Z"), () => "assignment-pdf",
  );
  assert.equal(uploaded.attachmentName, "algebra-practice.pdf");
  await assert.rejects(
    createTeacherAssignment("teacher-1", teacherScope,
      assignmentDraft({ attachment: namedBlob("bad", "script.html", "text/html") }), repository),
    /PDF, DOC, or DOCX/,
  );
});

test("teacher scope rejects another course, batch, and subject without saving", async () => {
  const repository = createRepository();
  await assert.rejects(
    createTeacherAssignment("teacher-1", teacherScope, assignmentDraft({ batchId: "physics-a" }), repository),
    /assigned to your Teacher account/,
  );
  await assert.rejects(
    createTeacherAssignment("teacher-1", teacherScope, assignmentDraft({ subject: "Mechanics" }), repository),
    /subject assigned to this course/,
  );
  assert.equal(repository.assignments.size, 0);
});

test("students see only published assignments in their enrolled batches", async () => {
  const repository = createRepository();
  const visible = await createTeacherAssignment(
    "teacher-1", teacherScope, assignmentDraft(), repository,
    new Date("2026-12-10T10:00:00.000Z"), () => "visible",
  );
  const otherBatch = await createTeacherAssignment(
    "teacher-1", teacherScope,
    assignmentDraft({ courseId: "physics-10", batchId: "physics-a", subject: "Mechanics", title: "Forces" }),
    repository, new Date("2026-12-10T10:00:00.000Z"), () => "other-batch",
  );
  await repository.putAssignment({ ...otherBatch, id: "draft", title: "Draft", published: false });
  assert.deepEqual(
    (await listStudentAssignments("student-1", studentScope, repository)).map(({ id }) => id),
    [visible.id],
  );
});

test("student submits or replaces a PDF/DOC file and teacher can review it by student", async () => {
  const repository = createRepository();
  const assignment = await createTeacherAssignment(
    "teacher-1", teacherScope, assignmentDraft({
      title: "Linear equations handout",
      instructions: "Download the handout, complete it, and upload your work.",
      attachment: namedBlob("%PDF-1.4 demo handout", "linear-equations.pdf", "application/pdf"),
    }), repository,
    new Date("2026-12-10T10:00:00.000Z"), () => "assignment-1",
  );
  const studentAssignments = await listStudentAssignments("student-1", studentScope, repository);
  assert.equal(studentAssignments.length, 1);
  assert.equal(studentAssignments[0].attachmentName, "linear-equations.pdf");
  assert.equal(await new Response(studentAssignments[0].attachment).text(), "%PDF-1.4 demo handout");
  const first = await submitStudentAssignment(
    "student-1", "Changed name", "STU-1001", studentScope, assignment.id,
    namedBlob("doc content", "answer.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    repository, new Date("2026-12-11T12:00:00.000Z"),
  );
  const replaced = await submitStudentAssignment(
    "student-1", "Changed name", "STU-1001", studentScope, assignment.id,
    namedBlob("new answer", "answer-final.pdf", "application/pdf"), repository,
    new Date("2026-12-12T12:00:00.000Z"),
  );
  assert.equal(replaced.id, first.id);
  assert.equal(replaced.fileName, "answer-final.pdf");

  const studentRecords = await listTeacherAssignmentSubmissions("teacher-1", teacherScope, assignment.id, repository);
  assert.equal(studentRecords.length, 1);
  assert.equal(studentRecords[0].studentName, "Aarav Mehta");
  assert.equal(await new Response(studentRecords[0].file).text(), "new answer");
  const reviewed = await reviewTeacherSubmission(
    "teacher-1", teacherScope, replaced.id, "Clear working; good job.", repository,
    new Date("2026-12-13T12:00:00.000Z"),
  );
  assert.equal(reviewed.reviewNote, "Clear working; good job.");
  assert.equal((await listStudentAssignments("student-1", studentScope, repository))[0].submission.reviewedAt, reviewed.reviewedAt);
});

test("teacher cannot review a submission outside assigned student or assignment scope", async () => {
  const repository = createRepository();
  const assignment = await createTeacherAssignment(
    "teacher-1", teacherScope, assignmentDraft(), repository,
    new Date("2026-12-10T10:00:00.000Z"), () => "assignment-1",
  );
  const submission = await submitStudentAssignment(
    "student-1", "Aarav Mehta", "STU-1001", studentScope, assignment.id,
    namedBlob("answer", "answer.pdf", "application/pdf"), repository,
  );
  const otherScope = { ...teacherScope, students: [] };
  await assert.rejects(
    reviewTeacherSubmission("teacher-1", otherScope, submission.id, "Review", repository),
    /student scope/,
  );
});

test("seeds realistic assignments once and leaves an existing teacher assignment untouched", async () => {
  const repository = createRepository();
  const seeded = await seedTeacherDemoAssignments(
    "teacher-1", teacherScope, repository, new Date("2026-12-10T10:00:00.000Z"),
  );
  assert.equal(seeded.length, 2);
  assert.ok(seeded.every((item) => item.demo && item.published));
  assert.ok(seeded.some((item) => item.title.includes("Algebra")));
  assert.equal((await seedTeacherDemoAssignments("teacher-1", teacherScope, repository)).length, 2);
  assert.equal(repository.assignments.size, 2);
});
