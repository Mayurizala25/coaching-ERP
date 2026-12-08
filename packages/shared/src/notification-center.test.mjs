import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canSendNotificationTemplate,
  deleteDraftNotificationTemplate,
  getWhatsAppFoundationStatus,
  getPendingFeeReminderCandidates,
  getAttendanceAlertCandidates,
  listAttendanceAlertDrafts,
  listDraftNotificationTemplates,
  listFeeReminderDrafts,
  previewFeeReminderTemplate,
  previewAttendanceAlertTemplate,
  previewNotificationTemplate,
  saveFeeReminderDraft,
  saveAttendanceAlertDraft,
  saveDraftNotificationTemplate,
  validateNotificationTemplate,
} from "./notification-center.ts";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("draft templates support create, edit, list, delete, and cannot send", () => {
  const storage = memoryStorage();
  const input = {
    id: "template-1",
    category: "fee",
    name: "Fee draft",
    language: "English",
    content: "Notice for {{student_name}}",
  };
  const created = saveDraftNotificationTemplate(storage, input, "2026-12-08T00:00:00.000Z");
  assert.equal(created.status, "draft");
  assert.equal(canSendNotificationTemplate(created), false);
  assert.deepEqual(previewNotificationTemplate(created.content), {
    message: "Notice for ⟦student_name⟧",
    placeholders: ["student_name"],
  });
  saveDraftNotificationTemplate(storage, { ...input, name: "Updated draft" });
  assert.equal(listDraftNotificationTemplates(storage)[0].name, "Updated draft");
  assert.equal(deleteDraftNotificationTemplate(storage, input.id), true);
  assert.deepEqual(listDraftNotificationTemplates(storage), []);
  assert.equal(deleteDraftNotificationTemplate(storage, input.id), false);
});

test("template validation requires fields and valid placeholder syntax", () => {
  assert.match(validateNotificationTemplate({
    name: "Draft", category: "result", language: "English", content: "Hello {student}",
  }), /placeholder/);
  assert.match(validateNotificationTemplate({
    name: "Draft", category: "result", language: " ", content: "Text",
  }), /language/);
});

test("WhatsApp foundation never claims a message is queued without a sender", () => {
  assert.deepEqual(getWhatsAppFoundationStatus(false, false), {
    status: "blocked",
    detail: "WhatsApp provider and account approval are required.",
  });
  assert.deepEqual(getWhatsAppFoundationStatus(false, true), {
    status: "not-configured",
    detail: "Approved WhatsApp provider credentials are not configured.",
  });
  assert.deepEqual(getWhatsAppFoundationStatus(true, true), {
    status: "blocked",
    detail: "External message sending is disabled; no message has been sent.",
  });
});

test("pending reminder candidates use unpaid records only and draft save is idempotent", () => {
  const storage = memoryStorage();
  const student = { id: "student-1", displayName: "Test Student" };
  const pendingFee = {
    id: "fee-1", studentId: student.id, description: "Tuition", amount: "2500",
    status: "unpaid", createdAt: "2026-12-01", paidAt: null,
  };
  const paidFee = { ...pendingFee, id: "fee-2", status: "paid", paidAt: "2026-12-05" };
  const candidate = getPendingFeeReminderCandidates([pendingFee, paidFee], [student]);
  assert.equal(candidate.length, 1);
  assert.equal(candidate[0].balanceAmount, "2500");
  const template = {
    id: "template-fee", category: "fee", name: "Institute draft",
    language: "English", content: "{{student_name}} · {{balance_amount}} · {{due_date}}",
    status: "draft", updatedAt: "2026-12-08",
  };
  saveDraftNotificationTemplate(storage, template);
  assert.deepEqual(previewFeeReminderTemplate(template, candidate[0]), {
    message: "Test Student · 2500 · ⟦due_date⟧",
    unresolvedPlaceholders: ["due_date"],
  });
  saveFeeReminderDraft(storage, pendingFee, student, template, "2026-12-08T10:00:00Z");
  saveFeeReminderDraft(storage, pendingFee, student, template, "2026-12-08T10:01:00Z");
  assert.equal(listFeeReminderDrafts(storage).length, 1);
  assert.equal(listFeeReminderDrafts(storage)[0].status, "draft");
  assert.throws(() => saveFeeReminderDraft(storage, paidFee, student, template), /pending fee/);
});

test("attendance alert drafts use existing marks, resolve stored fields, and do not duplicate", () => {
  const storage = memoryStorage();
  const student = { id: "student-1", displayName: "Test Student" };
  const attendance = [
    { id: "mark-1", sessionId: "session-1", studentId: student.id, status: "absent", createdAt: "2026-12-08T09:00:00Z" },
    { id: "mark-2", sessionId: "missing-session", studentId: student.id, status: "present", createdAt: "2026-12-08T09:00:00Z" },
  ];
  const originalAttendance = structuredClone(attendance);
  const candidates = getAttendanceAlertCandidates(
    attendance,
    [{ id: "session-1", batchId: "batch-1", date: "2026-12-08", topic: "Algebra" }],
    [{ id: "batch-1", name: "Morning batch" }],
    [student],
  );
  assert.equal(candidates.length, 1);
  const template = {
    id: "template-attendance", category: "attendance", name: "Institute draft",
    language: "English", content: "{{student_name}} · {{attendance_status}} · {{session_date}} · {{batch_name}} · {{custom_note}}",
    status: "draft", updatedAt: "2026-12-08",
  };
  saveDraftNotificationTemplate(storage, template);
  assert.deepEqual(previewAttendanceAlertTemplate(template, candidates[0]), {
    message: "Test Student · absent · 2026-12-08 · Morning batch · ⟦custom_note⟧",
    unresolvedPlaceholders: ["custom_note"],
  });
  saveAttendanceAlertDraft(storage, candidates[0], template, "2026-12-08T10:00:00Z");
  saveAttendanceAlertDraft(storage, candidates[0], template, "2026-12-08T10:01:00Z");
  assert.equal(listAttendanceAlertDrafts(storage).length, 1);
  assert.equal(listAttendanceAlertDrafts(storage)[0].status, "draft");
  assert.equal(listAttendanceAlertDrafts(storage)[0].studentId, student.id);
  assert.equal("parentId" in listAttendanceAlertDrafts(storage)[0], false);
  assert.deepEqual(attendance, originalAttendance);
});
