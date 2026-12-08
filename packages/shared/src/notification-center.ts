import type {
  FeeRecord,
  KeyValueStorage,
  AttendanceRecord,
  AttendanceSession,
  BatchRecord,
  StudentRecord,
} from "./admin-data";

export type NotificationCategory =
  | "result"
  | "fee"
  | "attendance";

export type NotificationDeliveryStatus =
  | "available"
  | "blocked"
  | "not-configured";

export interface NotificationCenterItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  channel: "in-app";
  status: NotificationDeliveryStatus;
  occurredAt: string;
}

export type ExternalDeliveryStatus =
  | "not-configured"
  | "blocked"
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

export interface ExternalDeliveryRecord {
  id: string;
  channel: "whatsapp";
  templateId: string;
  recipientKey: string;
  status: ExternalDeliveryStatus;
  providerMessageId: string | null;
  occurredAt: string;
  detail: string;
}

export interface NotificationTemplate {
  id: string;
  category: NotificationCategory;
  name: string;
  content: string;
  language: string;
  status: "draft";
  updatedAt: string;
}

export interface FeeReminderDraft {
  id: string;
  feeId: string;
  studentId: string;
  templateId: string;
  status: "draft";
  createdAt: string;
}

export interface AttendanceAlertDraft {
  id: string;
  attendanceRecordId: string;
  studentId: string;
  templateId: string;
  status: "draft";
  createdAt: string;
}

export const NOTIFICATION_TEMPLATE_STORAGE_KEY =
  "coaching-erp-notification-templates-v1";
export const FEE_REMINDER_DRAFT_STORAGE_KEY =
  "coaching-erp-fee-reminder-drafts-v1";
export const ATTENDANCE_ALERT_DRAFT_STORAGE_KEY =
  "coaching-erp-attendance-alert-drafts-v1";

export const NOTIFICATION_TEMPLATE_CATEGORIES: readonly {
  category: NotificationCategory;
  label: string;
}[] = [
  {
    category: "fee",
    label: "Fee Reminder",
  },
  {
    category: "attendance",
    label: "Attendance Alert",
  },
  {
    category: "result",
    label: "Result Notification",
  },
];

const validCategories = new Set<NotificationCategory>([
  "fee",
  "attendance",
  "result",
]);

export function listDraftNotificationTemplates(
  storage: KeyValueStorage,
): NotificationTemplate[] {
  const serialized = storage.getItem(NOTIFICATION_TEMPLATE_STORAGE_KEY);
  if (!serialized) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error("Saved notification templates could not be read.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("Saved notification templates have an invalid format.");
  }
  return parsed.map((item) => {
    if (
      !item || typeof item !== "object" ||
      typeof item.id !== "string" ||
      !validCategories.has(item.category) ||
      typeof item.name !== "string" ||
      typeof item.content !== "string" ||
      typeof item.language !== "string" ||
      item.status !== "draft" ||
      typeof item.updatedAt !== "string"
    ) {
      throw new Error("Saved notification templates have an invalid format.");
    }
    return item as NotificationTemplate;
  });
}

export type SaveNotificationTemplateInput = Omit<NotificationTemplate, "status" | "updatedAt">;

export function validateNotificationTemplate(
  input: Pick<NotificationTemplate, "name" | "category" | "content" | "language">,
) {
  if (!input.name.trim()) return "Enter a template name.";
  if (!validCategories.has(input.category)) return "Choose a supported category.";
  if (!input.content.trim()) return "Enter message content to preview this draft.";
  if (!input.language.trim()) return "Enter the template language.";
  if (/[{}]/.test(input.content.replace(/\{\{\s*[^{}\s]+\s*\}\}/g, ""))) {
    return "Use placeholders in {{placeholder_name}} format.";
  }
  return "";
}

export function previewNotificationTemplate(content: string) {
  const placeholders = [...new Set(
    [...content.matchAll(/\{\{\s*([^{}\s]+)\s*\}\}/g)].map((match) => match[1]),
  )];
  return {
    placeholders,
    message: content.replace(/\{\{\s*([^{}\s]+)\s*\}\}/g, "⟦$1⟧"),
  };
}

export function saveDraftNotificationTemplate(
  storage: KeyValueStorage,
  input: SaveNotificationTemplateInput,
  updatedAt = new Date().toISOString(),
) {
  const validation = validateNotificationTemplate(input);
  if (validation) throw new Error(validation);
  const templates = listDraftNotificationTemplates(storage);
  const template: NotificationTemplate = {
    ...input,
    name: input.name.trim(),
    content: input.content.trim(),
    language: input.language.trim(),
    status: "draft",
    updatedAt,
  };
  const index = templates.findIndex(({ id }) => id === input.id);
  if (index < 0) templates.unshift(template);
  else templates[index] = template;
  storage.setItem(NOTIFICATION_TEMPLATE_STORAGE_KEY, JSON.stringify(templates));
  return template;
}

export function deleteDraftNotificationTemplate(
  storage: KeyValueStorage,
  id: string,
) {
  const templates = listDraftNotificationTemplates(storage);
  const next = templates.filter((template) => template.id !== id);
  if (next.length === templates.length) return false;
  storage.setItem(NOTIFICATION_TEMPLATE_STORAGE_KEY, JSON.stringify(next));
  return true;
}

export function canSendNotificationTemplate(_template: NotificationTemplate) {
  return Boolean(_template) && false;
}

export interface PendingFeeReminderCandidate {
  fee: FeeRecord;
  student: StudentRecord;
  balanceAmount: string;
}

export function getPendingFeeReminderCandidates(
  fees: readonly FeeRecord[],
  students: readonly StudentRecord[],
): PendingFeeReminderCandidate[] {
  const studentById = new Map(students.map((student) => [student.id, student]));
  return fees.flatMap((fee) => {
    if (fee.status !== "unpaid") return [];
    const student = studentById.get(fee.studentId);
    if (!student) return [];
    return [{ fee, student, balanceAmount: fee.amount }];
  });
}

export function previewFeeReminderTemplate(
  template: NotificationTemplate,
  candidate: PendingFeeReminderCandidate,
) {
  const values: Record<string, string> = {
    student_name: candidate.student.displayName,
    fee_description: candidate.fee.description,
    balance_amount: candidate.balanceAmount,
  };
  const unresolvedPlaceholders: string[] = [];
  const message = template.content.replace(
    /\{\{\s*([^{}\s]+)\s*\}\}/g,
    (token, name: string) => {
      if (!(name in values)) {
        unresolvedPlaceholders.push(name);
        return `⟦${name}⟧`;
      }
      return values[name];
    },
  );
  return { message, unresolvedPlaceholders: [...new Set(unresolvedPlaceholders)] };
}

export function listFeeReminderDrafts(storage: KeyValueStorage): FeeReminderDraft[] {
  const serialized = storage.getItem(FEE_REMINDER_DRAFT_STORAGE_KEY);
  if (!serialized) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error("Saved fee reminder drafts could not be read.");
  }
  if (!Array.isArray(parsed)) throw new Error("Saved fee reminder drafts have an invalid format.");
  return parsed.map((item) => {
    if (!item || typeof item !== "object" || typeof item.id !== "string" ||
      typeof item.feeId !== "string" || typeof item.studentId !== "string" ||
      typeof item.templateId !== "string" || item.status !== "draft" ||
      typeof item.createdAt !== "string") {
      throw new Error("Saved fee reminder drafts have an invalid format.");
    }
    return item as FeeReminderDraft;
  });
}

export function saveFeeReminderDraft(
  storage: KeyValueStorage,
  fee: FeeRecord,
  student: StudentRecord,
  template: NotificationTemplate,
  createdAt = new Date().toISOString(),
) {
  if (fee.status !== "unpaid" || fee.studentId !== student.id) {
    throw new Error("Only a pending fee for the selected Student can be saved as a reminder draft.");
  }
  const existingTemplate = listDraftNotificationTemplates(storage).find(
    ({ id }) => id === template.id,
  );
  if (!existingTemplate || existingTemplate.category !== "fee") {
    throw new Error("Choose an existing Fee Reminder draft template.");
  }
  const drafts = listFeeReminderDrafts(storage);
  const draft: FeeReminderDraft = {
    id: `${fee.id}:${template.id}`,
    feeId: fee.id,
    studentId: student.id,
    templateId: template.id,
    status: "draft",
    createdAt,
  };
  const index = drafts.findIndex(({ id }) => id === draft.id);
  if (index < 0) drafts.unshift(draft);
  else drafts[index] = draft;
  storage.setItem(FEE_REMINDER_DRAFT_STORAGE_KEY, JSON.stringify(drafts));
  return draft;
}

export interface AttendanceAlertCandidate {
  attendance: AttendanceRecord;
  session: AttendanceSession;
  batch: BatchRecord;
  student: StudentRecord;
}

export function getAttendanceAlertCandidates(
  records: readonly AttendanceRecord[],
  sessions: readonly AttendanceSession[],
  batches: readonly BatchRecord[],
  students: readonly StudentRecord[],
): AttendanceAlertCandidate[] {
  const sessionById = new Map(sessions.map((session) => [session.id, session]));
  const batchById = new Map(batches.map((batch) => [batch.id, batch]));
  const studentById = new Map(students.map((student) => [student.id, student]));
  return records.flatMap((attendance) => {
    const session = sessionById.get(attendance.sessionId);
    const batch = session ? batchById.get(session.batchId) : undefined;
    const student = studentById.get(attendance.studentId);
    if (!session || !batch || !student) return [];
    return [{ attendance, session, batch, student }];
  });
}

export function previewAttendanceAlertTemplate(
  template: NotificationTemplate,
  candidate: AttendanceAlertCandidate,
) {
  const values: Record<string, string> = {
    student_name: candidate.student.displayName,
    attendance_status: candidate.attendance.status,
    session_date: candidate.session.date,
    session_topic: candidate.session.topic,
    batch_name: candidate.batch.name,
  };
  const unresolvedPlaceholders: string[] = [];
  const message = template.content.replace(
    /\{\{\s*([^{}\s]+)\s*\}\}/g,
    (_token, name: string) => {
      if (!(name in values)) {
        unresolvedPlaceholders.push(name);
        return `⟦${name}⟧`;
      }
      return values[name];
    },
  );
  return { message, unresolvedPlaceholders: [...new Set(unresolvedPlaceholders)] };
}

export function listAttendanceAlertDrafts(storage: KeyValueStorage): AttendanceAlertDraft[] {
  const serialized = storage.getItem(ATTENDANCE_ALERT_DRAFT_STORAGE_KEY);
  if (!serialized) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error("Saved attendance alert drafts could not be read.");
  }
  if (!Array.isArray(parsed)) throw new Error("Saved attendance alert drafts have an invalid format.");
  return parsed.map((item) => {
    if (!item || typeof item !== "object" || typeof item.id !== "string" ||
      typeof item.attendanceRecordId !== "string" || typeof item.studentId !== "string" ||
      typeof item.templateId !== "string" || item.status !== "draft" ||
      typeof item.createdAt !== "string") {
      throw new Error("Saved attendance alert drafts have an invalid format.");
    }
    return item as AttendanceAlertDraft;
  });
}

export function saveAttendanceAlertDraft(
  storage: KeyValueStorage,
  candidate: AttendanceAlertCandidate,
  template: NotificationTemplate,
  createdAt = new Date().toISOString(),
) {
  const existingTemplate = listDraftNotificationTemplates(storage).find(
    ({ id }) => id === template.id,
  );
  if (!existingTemplate || existingTemplate.category !== "attendance") {
    throw new Error("Choose an existing Attendance Alert draft template.");
  }
  const drafts = listAttendanceAlertDrafts(storage);
  const draft: AttendanceAlertDraft = {
    id: `${candidate.attendance.id}:${template.id}`,
    attendanceRecordId: candidate.attendance.id,
    studentId: candidate.student.id,
    templateId: template.id,
    status: "draft",
    createdAt,
  };
  const index = drafts.findIndex(({ id }) => id === draft.id);
  if (index < 0) drafts.unshift(draft);
  else drafts[index] = draft;
  storage.setItem(ATTENDANCE_ALERT_DRAFT_STORAGE_KEY, JSON.stringify(drafts));
  return draft;
}

export function getWhatsAppFoundationStatus(
  configured: boolean,
  providerApproved: boolean,
): Pick<ExternalDeliveryRecord, "status" | "detail"> {
  if (!providerApproved) {
    return {
      status: "blocked",
      detail: "WhatsApp provider and account approval are required.",
    };
  }
  if (!configured) {
    return {
      status: "not-configured",
      detail: "Approved WhatsApp provider credentials are not configured.",
    };
  }
  return {
    status: "blocked",
    detail: "External message sending is disabled; no message has been sent.",
  };
}

