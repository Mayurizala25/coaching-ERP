import {
  AdminDataError,
  DEMO_STUDENT_ADMISSION_NUMBER,
  type BatchRecord,
  type KeyValueStorage,
  type StudentRecord,
} from "./admin-data";

export const STUDENT_DASHBOARD_DEMO_STORAGE_KEY =
  "coaching-erp-student-dashboard-demo";

const STORAGE_VERSION = 1;

export interface StudentDashboardDemoAttendance {
  id: string;
  studentId: string;
  batchId: string;
  courseId: string;
  date: string;
  status: "present" | "absent";
}

export interface StudentDashboardDemoExam {
  id: string;
  studentId: string;
  batchId: string;
  courseId: string;
  name: string;
  examDate: string;
  startTime: string;
}

export interface StudentDashboardDemoAssignment {
  id: string;
  studentId: string;
  batchId: string;
  courseId: string;
  title: string;
  dueDate: string;
}

export interface StudentDashboardDemoAnnouncement {
  id: string;
  studentId: string;
  batchId: string;
  courseId: string;
  title: string;
  message: string;
  publishedAt: string;
}

export interface StudentDashboardDemoData {
  attendance: StudentDashboardDemoAttendance[];
  exams: StudentDashboardDemoExam[];
  assignments: StudentDashboardDemoAssignment[];
  announcements: StudentDashboardDemoAnnouncement[];
}

interface StudentDashboardDemoEnvelope extends StudentDashboardDemoData {
  version: number;
}

const EMPTY_DEMO_DATA: StudentDashboardDemoData = {
  attendance: [],
  exams: [],
  assignments: [],
  announcements: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maxLength = 200): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength
  );
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return (
    date.getFullYear() === Number(match[1]) &&
    date.getMonth() === Number(match[2]) - 1 &&
    date.getDate() === Number(match[3])
  );
}

function isTime(value: unknown): value is string {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function hasValidIdentity(
  value: Record<string, unknown>,
): boolean {
  return (
    isText(value.id, 180) &&
    isText(value.studentId, 180) &&
    isText(value.batchId, 180) &&
    isText(value.courseId, 180)
  );
}

function isAttendanceRecord(
  value: unknown,
): value is StudentDashboardDemoAttendance {
  return (
    isRecord(value) &&
    hasValidIdentity(value) &&
    isDate(value.date) &&
    (value.status === "present" || value.status === "absent")
  );
}

function isExamRecord(value: unknown): value is StudentDashboardDemoExam {
  return (
    isRecord(value) &&
    hasValidIdentity(value) &&
    isText(value.name) &&
    isDate(value.examDate) &&
    isTime(value.startTime)
  );
}

function isAssignmentRecord(
  value: unknown,
): value is StudentDashboardDemoAssignment {
  return (
    isRecord(value) &&
    hasValidIdentity(value) &&
    isText(value.title) &&
    isDate(value.dueDate)
  );
}

function isAnnouncementRecord(
  value: unknown,
): value is StudentDashboardDemoAnnouncement {
  return (
    isRecord(value) &&
    hasValidIdentity(value) &&
    isText(value.title) &&
    isText(value.message, 500) &&
    isDate(value.publishedAt)
  );
}

function hasUniqueIds(records: Array<{ id: string }>) {
  return new Set(records.map(({ id }) => id)).size === records.length;
}

function parseRecords<T>(
  value: unknown,
  isValidRecord: (item: unknown) => item is T,
) {
  return Array.isArray(value) && value.every(isValidRecord) ? value : null;
}

function readDemoData(storage: KeyValueStorage): StudentDashboardDemoEnvelope {
  let serialized: string | null;
  try {
    serialized = storage.getItem(STUDENT_DASHBOARD_DEMO_STORAGE_KEY);
  } catch {
    throw new AdminDataError(
      "storage-read-failed",
      "Unable to read local Student Dashboard demo data.",
    );
  }
  if (serialized === null) {
    return { version: STORAGE_VERSION, ...EMPTY_DEMO_DATA };
  }

  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    throw new AdminDataError(
      "corrupt-storage",
      "Local Student Dashboard demo data is invalid JSON and was left unchanged.",
    );
  }
  if (!isRecord(value) || value.version !== STORAGE_VERSION) {
    throw new AdminDataError(
      "unsupported-version",
      "Local Student Dashboard demo data uses an unsupported format or version.",
    );
  }
  const attendance = parseRecords(value.attendance, isAttendanceRecord);
  const exams = parseRecords(value.exams, isExamRecord);
  const assignments = parseRecords(value.assignments, isAssignmentRecord);
  const announcements = parseRecords(value.announcements, isAnnouncementRecord);
  if (
    !attendance ||
    !hasUniqueIds(attendance) ||
    !exams ||
    !hasUniqueIds(exams) ||
    !assignments ||
    !hasUniqueIds(assignments) ||
    !announcements ||
    !hasUniqueIds(announcements)
  ) {
    throw new AdminDataError(
      "corrupt-storage",
      "Local Student Dashboard demo data has invalid records.",
    );
  }
  return { version: STORAGE_VERSION, attendance, exams, assignments, announcements };
}

function writeDemoData(
  storage: KeyValueStorage,
  data: StudentDashboardDemoEnvelope,
) {
  try {
    storage.setItem(
      STUDENT_DASHBOARD_DEMO_STORAGE_KEY,
      JSON.stringify(data),
    );
  } catch {
    throw new AdminDataError(
      "storage-write-failed",
      "Unable to save local Student Dashboard demo data.",
    );
  }
}

function dateOffset(now: Date, offsetDays: number) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function ensureStudentDashboardDemoData({
  student,
  studentId,
  enrolledBatches,
  hasUpcomingExams,
  now,
  storage,
}: {
  student: Pick<StudentRecord, "admissionNumber">;
  studentId: string;
  enrolledBatches: ReadonlyArray<Pick<BatchRecord, "id" | "name" | "courseId">>;
  hasUpcomingExams: boolean;
  now: Date;
  storage: KeyValueStorage;
}): StudentDashboardDemoData {
  if (
    student.admissionNumber !== DEMO_STUDENT_ADMISSION_NUMBER ||
    enrolledBatches.length === 0
  ) {
    return EMPTY_DEMO_DATA;
  }

  const data = readDemoData(storage);
  const existingExams = data.exams.filter(
    ({ studentId: ownerId }) => ownerId === studentId,
  );
  const existingAssignments = data.assignments.filter(
    ({ studentId: ownerId }) => ownerId === studentId,
  );
  const existingAnnouncements = data.announcements.filter(
    ({ studentId: ownerId }) => ownerId === studentId,
  );
  const batch = [...enrolledBatches].sort((left, right) =>
    left.name.localeCompare(right.name),
  )[0];
  const shouldSeedExam = !hasUpcomingExams && existingExams.length === 0;
  const shouldSeedAssignment = existingAssignments.length === 0;
  const shouldSeedAnnouncement = existingAnnouncements.length === 0;
  const exams = shouldSeedExam
    ? [
        ...data.exams,
        {
          id: `${studentId}-dashboard-demo-exam-1`,
          studentId,
          batchId: batch.id,
          courseId: batch.courseId,
          name: "Mathematics practice assessment",
          examDate: dateOffset(now, 6),
          startTime: "10:00",
        },
      ]
    : data.exams;
  const assignments = shouldSeedAssignment
    ? [
        ...data.assignments,
        {
          id: `${studentId}-dashboard-demo-assignment-1`,
          studentId,
          batchId: batch.id,
          courseId: batch.courseId,
          title: "Linear equations practice",
          dueDate: dateOffset(now, 3),
        },
      ]
    : data.assignments;
  const announcements = shouldSeedAnnouncement
    ? [
        ...data.announcements,
        {
          id: `${studentId}-dashboard-demo-announcement-1`,
          studentId,
          batchId: batch.id,
          courseId: batch.courseId,
          title: "Welcome to your Mathematics batch",
          message: "Local demo announcement for your enrolled batch.",
          publishedAt: dateOffset(now, 0),
        },
      ]
    : data.announcements;
  const seeded: StudentDashboardDemoEnvelope = {
    version: STORAGE_VERSION,
    attendance: data.attendance,
    exams,
    assignments,
    announcements,
  };

  if (
    shouldSeedExam ||
    shouldSeedAssignment ||
    shouldSeedAnnouncement
  ) {
    writeDemoData(storage, seeded);
  }
  return {
    attendance: [],
    exams: seeded.exams.filter(
      ({ studentId: ownerId }) => ownerId === studentId,
    ),
    assignments: seeded.assignments.filter(
      ({ studentId: ownerId }) => ownerId === studentId,
    ),
    announcements: seeded.announcements.filter(
      ({ studentId: ownerId }) => ownerId === studentId,
    ),
  };
}
