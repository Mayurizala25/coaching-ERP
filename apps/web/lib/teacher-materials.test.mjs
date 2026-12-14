import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createTeacherMaterial,
  listTeacherManagedMaterials,
  seedTeacherDemoMaterials,
  setTeacherMaterialArchived,
  updateTeacherMaterial,
} from "./teacher-materials.ts";

function createRepository() {
  const records = new Map();
  return {
    list: async () => [...records.values()],
    put: async (record) => records.set(record.id, record),
    records,
  };
}

const scope = {
  courses: [
    { id: "course-math", name: "Class 10 Mathematics", subjects: ["Algebra", "Geometry"] },
    { id: "course-physics", name: "Class 10 Physics", subjects: ["Mechanics"] },
  ],
  batches: [
    { id: "batch-math-a", name: "Class 10 Math A", courseId: "course-math" },
    { id: "batch-physics-a", name: "Class 10 Physics A", courseId: "course-physics" },
  ],
};

function noteDraft(overrides = {}) {
  return {
    courseId: "course-math",
    batchId: "batch-math-a",
    subject: "Algebra",
    title: "Linear equations revision",
    kind: "Academic note",
    description: "Worked examples and recap.",
    body: "Collect like terms before isolating the variable.",
    ...overrides,
  };
}

test("creates and edits a teacher material in assigned course, subject, and batch", async () => {
  const repository = createRepository();
  const created = await createTeacherMaterial(
    "teacher-1", scope, noteDraft(), repository,
    new Date("2026-12-10T10:00:00.000Z"), () => "material-1",
  );
  assert.equal(created.title, "Linear equations revision");
  assert.equal(created.teacherId, "teacher-1");
  assert.equal(created.attachmentSize, 0);

  const updated = await updateTeacherMaterial(
    "teacher-1", scope, created.id,
    noteDraft({ title: "Linear equations: lesson recap", body: "Updated content." }),
    repository, new Date("2026-12-10T11:00:00.000Z"),
  );
  assert.equal(updated.title, "Linear equations: lesson recap");
  assert.equal(updated.createdAt, created.createdAt);
  assert.equal(updated.body, "Updated content.");
  assert.equal((await listTeacherManagedMaterials("teacher-1", scope, repository)).length, 1);
});

test("rejects unassigned teachers, courses, batches, and subjects without writing", async () => {
  const repository = createRepository();
  await assert.rejects(
    createTeacherMaterial("", scope, noteDraft(), repository),
    /signed-in Teacher/,
  );
  await assert.rejects(
    createTeacherMaterial("teacher-1", scope, noteDraft({ batchId: "batch-physics-a" }), repository),
    /assigned to your Teacher account/,
  );
  await assert.rejects(
    createTeacherMaterial("teacher-1", scope, noteDraft({ subject: "Mechanics" }), repository),
    /subject assigned to this course/,
  );
  assert.equal(repository.records.size, 0);
});

test("accepts PDF uploads, preserves attachments on edit, and removes them explicitly", async () => {
  const repository = createRepository();
  const pdf = new Blob(["%PDF-1.4 demo"], { type: "application/pdf" });
  Object.defineProperty(pdf, "name", { value: "algebra-handout.pdf" });
  const created = await createTeacherMaterial(
    "teacher-1", scope,
    noteDraft({ kind: "PDF", body: "", title: "Algebra handout", attachment: pdf }),
    repository, new Date("2026-12-10T10:00:00.000Z"), () => "pdf-1",
  );
  assert.equal(created.attachmentName, "algebra-handout.pdf");

  const edited = await updateTeacherMaterial(
    "teacher-1", scope, created.id,
    noteDraft({ kind: "PDF", body: "", title: "Algebra handout revised" }),
    repository,
  );
  assert.equal(edited.attachment, pdf);
  await assert.rejects(
    updateTeacherMaterial("teacher-1", scope, created.id,
      noteDraft({ kind: "PDF", body: "", attachment: null }), repository),
    /Select a PDF file/,
  );
});

test("archives reversibly and never exposes another teacher's materials", async () => {
  const repository = createRepository();
  const created = await createTeacherMaterial(
    "teacher-1", scope, noteDraft(), repository,
    new Date("2026-12-10T10:00:00.000Z"), () => "material-1",
  );
  await repository.put({ ...created, id: "other-teacher-record", teacherId: "teacher-2" });
  const archived = await setTeacherMaterialArchived(
    "teacher-1", scope, created.id, true, repository,
  );
  assert.equal(archived.archived, true);
  assert.deepEqual(
    (await listTeacherManagedMaterials("teacher-1", scope, repository)).map(({ id }) => id),
    [created.id],
  );
  await setTeacherMaterialArchived("teacher-1", scope, created.id, false, repository);
  assert.equal((await repository.list()).find(({ id }) => id === created.id).archived, false);
  assert.equal((await listTeacherManagedMaterials("teacher-2", scope, repository)).length, 1);
});

test("seeds realistic demo notes and worksheets only within the teacher scope", async () => {
  const repository = createRepository();
  const seeded = await seedTeacherDemoMaterials(
    "teacher-1", scope, repository, new Date("2026-12-10T10:00:00.000Z"),
  );
  assert.equal(seeded.length, 4);
  assert.ok(seeded.every((material) => scope.batches.some(({ id }) => id === material.batchId)));
  assert.ok(seeded.some((material) => material.title.includes("Algebra") && material.kind === "Academic note"));
  assert.ok(seeded.some((material) => material.kind === "Worksheet"));
  assert.equal((await seedTeacherDemoMaterials("teacher-1", scope, repository)).length, 4);
});
