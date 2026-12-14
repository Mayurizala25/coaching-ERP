import {
  AdminDataError,
  DEMO_STUDENT_ADMISSION_NUMBER,
  DEMO_STUDENT_BATCH_CODE,
  type AdminDataService,
  type AttendanceSession,
  type KeyValueStorage,
} from "./admin-data";

export const STUDENT_TIMETABLE_STORAGE_KEY =
  "coaching-erp-student-timetable";

const STUDENT_TIMETABLE_SCHEMA_VERSION = 1;
const DEMO_CLASS_START = "16:00";
const DEMO_CLASS_END = "17:00";
const DEMO_CLASS_ID_PREFIX = "student-demo-class-";

export type StudentTimetableView = "day" | "week";
export type StudentTimetableStatus =
  | "Scheduled"
  | "In progress"
  | "Completed"
  | "Cancelled";

export interface StudentTimetableRecord {
  id: string;
  studentId: string;
  batchId: string;
  date: string;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
  classroom: string;
  onlineUrl: string;
  status: "scheduled" | "cancelled";
}

export interface StudentTimetableClass {
  id: string;
  courseId: string;
  batchId: string;
  batchName: string;
  courseName: string;
  date: string;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
  classroom: string;
  onlineUrl: string;
  status: StudentTimetableStatus;
  isDemo: boolean;
}

export interface StudentTimetableData {
  student: {
    displayName: string;
    admissionNumber: string;
  };
  classes: StudentTimetableClass[];
}

export interface StudentTimetableFilters {
  courseId?: string;
  batchId?: string;
}

interface StudentTimetableEnvelope {
  version: number;
  records: StudentTimetableRecord[];
}

type StudentTimetableEntryInput = Omit<StudentTimetableRecord, "studentId">;

function isValidDate(value: unknown): value is string {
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

function isValidTime(value: unknown): value is string {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isSafeOnlineUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function isTimetableRecord(value: unknown): value is StudentTimetableRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    typeof record.studentId === "string" &&
    record.studentId.length > 0 &&
    typeof record.batchId === "string" &&
    record.batchId.length > 0 &&
    isValidDate(record.date) &&
    isValidTime(record.startTime) &&
    isValidTime(record.endTime) &&
    record.endTime > record.startTime &&
    typeof record.subject === "string" &&
    record.subject.trim().length > 0 &&
    record.subject.length <= 160 &&
    typeof record.teacherName === "string" &&
    record.teacherName.length <= 160 &&
    typeof record.classroom === "string" &&
    record.classroom.length <= 160 &&
    typeof record.onlineUrl === "string" &&
    isSafeOnlineUrl(record.onlineUrl) &&
    (record.status === "scheduled" || record.status === "cancelled")
  );
}

function readTimetableRecords(storage: KeyValueStorage) {
  let serialized: string | null;
  try {
    serialized = storage.getItem(STUDENT_TIMETABLE_STORAGE_KEY);
  } catch {
    throw new AdminDataError(
      "storage-read-failed",
      "Unable to read local Student timetable data.",
    );
  }
  if (serialized === null) return [];

  let envelope: unknown;
  try {
    envelope = JSON.parse(serialized);
  } catch {
    throw new AdminDataError(
      "corrupt-storage",
      "Local Student timetable data is invalid JSON and was left unchanged.",
    );
  }
  if (
    typeof envelope !== "object" ||
    envelope === null ||
    !("version" in envelope) ||
    !("records" in envelope)
  ) {
    throw new AdminDataError(
      "corrupt-storage",
      "Local Student timetable data has an invalid format.",
    );
  }
  if (envelope.version !== STUDENT_TIMETABLE_SCHEMA_VERSION) {
    throw new AdminDataError(
      "unsupported-version",
      "Local Student timetable data uses an unsupported version.",
    );
  }
  if (
    !Array.isArray(envelope.records) ||
    !envelope.records.every(isTimetableRecord) ||
    new Set(envelope.records.map(({ id }) => id)).size !==
      envelope.records.length
  ) {
    throw new AdminDataError(
      "corrupt-storage",
      "Local Student timetable data has invalid records.",
    );
  }
  return envelope.records;
}

function writeTimetableRecords(
  storage: KeyValueStorage,
  records: StudentTimetableRecord[],
) {
  const envelope: StudentTimetableEnvelope = {
    version: STUDENT_TIMETABLE_SCHEMA_VERSION,
    records,
  };
  try {
    storage.setItem(STUDENT_TIMETABLE_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    throw new AdminDataError(
      "storage-write-failed",
      "Unable to save local Student timetable data.",
    );
  }
}

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function localTimeKey(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function demoClassDate(offsetDays: number, now: Date) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  date.setDate(date.getDate() + offsetDays);
  return localDateKey(date);
}

export function ensureDemoStudentTimetableData(
  storage: KeyValueStorage,
  service: AdminDataService,
  studentId: string,
  now = new Date(),
) {
  const student = service.students.get(studentId);
  if (student.accountState !== "active") {
    throw new AdminDataError(
      "relationship-conflict",
      "The Student account is not active.",
    );
  }
  if (student.admissionNumber !== DEMO_STUDENT_ADMISSION_NUMBER) return;

  const studentBatchIds = new Set(
    service.enrollments
      .list()
      .filter(({ studentId: enrolledStudentId }) => enrolledStudentId === studentId)
      .map(({ batchId }) => batchId),
  );
  const teacherBatchIds = new Set(
    service.teacherBatchAssignments.list().map(({ batchId }) => batchId),
  );
  const demoBatches = service.batches
    .list()
    .filter(
      ({ id, code }) =>
        studentBatchIds.has(id) &&
        !teacherBatchIds.has(id) &&
        (code === DEMO_STUDENT_BATCH_CODE ||
          code.startsWith(`${DEMO_STUDENT_BATCH_CODE}-`)),
    );
  if (demoBatches.length !== 1) {
    throw new AdminDataError(
      demoBatches.length ? "duplicate" : "not-found",
      "The Student demo Batch is unavailable or duplicated.",
    );
  }
  const [demoBatch] = demoBatches;
  if (
    service.teacherBatchAssignments
      .list()
      .some(({ batchId }) => batchId === demoBatch.id)
  ) {
    throw new AdminDataError(
      "relationship-conflict",
      "The Student demo Batch must not be assigned to a Teacher.",
    );
  }
  const records = readTimetableRecords(storage);
  if (
    records.some(
      ({ studentId: recordStudentId }) => recordStudentId === studentId,
    ) ||
    service.attendanceSessions
      .list()
      .some(({ batchId }) => batchId === demoBatch.id)
  ) {
    return;
  }

  const demoClasses: StudentTimetableRecord[] = [
    { offsetDays: 0, subject: "Mathematics practice" },
    { offsetDays: 2, subject: "Problem-solving workshop" },
    { offsetDays: 4, subject: "Concept review" },
  ].map(({ offsetDays, subject }, index) => ({
    id: `${DEMO_CLASS_ID_PREFIX}${index + 1}`,
    studentId,
    batchId: demoBatch.id,
    date: demoClassDate(offsetDays, now),
    startTime: DEMO_CLASS_START,
    endTime: DEMO_CLASS_END,
    subject,
    teacherName: "",
    classroom: "Room 2",
    onlineUrl: "",
    status: "scheduled",
  }));
  writeTimetableRecords(storage, [...records, ...demoClasses]);
}

function getStatus(
  date: string,
  startTime: string,
  endTime: string,
  status: "scheduled" | "cancelled",
  now: Date,
): StudentTimetableStatus {
  if (status === "cancelled") return "Cancelled";
  if (!isValidDate(date) || !isValidTime(startTime) || !isValidTime(endTime)) {
    return "Scheduled";
  }
  const today = localDateKey(now);
  const time = localTimeKey(now);
  if (date < today || (date === today && endTime <= time)) return "Completed";
  if (date === today && startTime <= time) return "In progress";
  return "Scheduled";
}

export function buildStudentTimetableData(
  service: AdminDataService,
  studentId: string,
  storage: KeyValueStorage,
  now = new Date(),
  includeDemoRecords = true,
): StudentTimetableData {
  const student = service.students.get(studentId);
  if (student.accountState !== "active") {
    throw new AdminDataError(
      "relationship-conflict",
      "The Student account is not active.",
    );
  }

  if (includeDemoRecords) {
    ensureDemoStudentTimetableData(storage, service, studentId, now);
  }
  const enrollments = service.enrollments
    .list()
    .filter(({ studentId: enrolledStudentId }) => enrolledStudentId === studentId);
  const batches = new Map(
    service.batches.list().map((batch) => [batch.id, batch]),
  );
  const enrolledBatches = enrollments.map(({ batchId }) => {
    const batch = batches.get(batchId);
    if (!batch) {
      throw new AdminDataError(
        "relationship-conflict",
        "A Student enrollment references an unavailable Batch.",
      );
    }
    return batch;
  });
  const enrolledBatchIds = new Set(enrolledBatches.map(({ id }) => id));
  const courses = new Map(
    service.courses.list().map((course) => [course.id, course]),
  );
  const teachers = new Map(
    service.teachers.list().map((teacher) => [teacher.id, teacher.displayName]),
  );
  const teacherNamesByBatch = new Map<string, string>();
  for (const assignment of service.teacherBatchAssignments.list()) {
    if (!enrolledBatchIds.has(assignment.batchId)) continue;
    const name = teachers.get(assignment.teacherId);
    if (!name) continue;
    const existing = teacherNamesByBatch.get(assignment.batchId);
    teacherNamesByBatch.set(
      assignment.batchId,
      existing ? `${existing}, ${name}` : name,
    );
  }
  const timetableRecords = readTimetableRecords(storage).filter(
    ({ id, studentId: recordStudentId, batchId }) =>
      recordStudentId === studentId &&
      enrolledBatchIds.has(batchId) &&
      (includeDemoRecords || !id.startsWith(DEMO_CLASS_ID_PREFIX)),
  );
  const attendanceSessions = service.attendanceSessions
    .list()
    .filter(({ batchId }) => enrolledBatchIds.has(batchId));
  const sessionBatchIds = new Set(
    attendanceSessions.map(({ batchId }) => batchId),
  );

  const classes: StudentTimetableClass[] = [];
  const appendClass = (
    record: StudentTimetableEntryInput,
    isDemo: boolean,
  ) => {
    const batch = batches.get(record.batchId);
    if (!batch) return;
    const course = courses.get(batch.courseId);
    if (!course) {
      throw new AdminDataError(
        "relationship-conflict",
        "A Student timetable Batch references an unavailable course.",
      );
    }
    classes.push({
      ...record,
      courseId: course.id,
      batchName: batch.name,
      courseName: course.name,
      teacherName: record.teacherName || teacherNamesByBatch.get(batch.id) || "",
      isDemo,
      status: getStatus(
        record.date,
        record.startTime,
        record.endTime,
        record.status,
        now,
      ),
    });
  };

  for (const session of attendanceSessions) {
    appendClass(toTimetableClass(session, teacherNamesByBatch), false);
  }
  for (const record of timetableRecords) {
    if (!sessionBatchIds.has(record.batchId)) {
      appendClass(record, record.id.startsWith(DEMO_CLASS_ID_PREFIX));
    }
  }

  classes.sort((left, right) =>
    `${left.date} ${left.startTime}`.localeCompare(
      `${right.date} ${right.startTime}`,
    ),
  );
  return {
    student: {
      displayName: student.displayName,
      admissionNumber: student.admissionNumber,
    },
    classes,
  };
}

function toTimetableClass(
  session: AttendanceSession,
  teacherNamesByBatch: Map<string, string>,
): StudentTimetableEntryInput {
  return {
    id: `attendance-session-${session.id}`,
    batchId: session.batchId,
    date: session.date,
    startTime: session.startTime,
    endTime: session.endTime,
    subject: session.topic || "Class",
    teacherName: teacherNamesByBatch.get(session.batchId) ?? "",
    classroom: "",
    onlineUrl: "",
    status: "scheduled",
  };
}

function parseTimetableDate(value: string) {
  if (!isValidDate(value)) {
    throw new TypeError("Enter a valid timetable date.");
  }
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function getStudentTimetableDateKey(date: Date) {
  return localDateKey(date);
}

export function shiftStudentTimetableDate(date: string, days: number) {
  if (!Number.isInteger(days)) {
    throw new TypeError("Timetable navigation must use whole days.");
  }
  const shifted = parseTimetableDate(date);
  shifted.setDate(shifted.getDate() + days);
  return localDateKey(shifted);
}

export function getStudentTimetableDates(
  date: string,
  view: StudentTimetableView,
) {
  const start = parseTimetableDate(date);
  if (view === "week") {
    const mondayOffset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - mondayOffset);
  }
  const dateCount = view === "week" ? 7 : 1;
  return Array.from({ length: dateCount }, (_, index) => {
    const current = new Date(start);
    current.setDate(current.getDate() + index);
    return localDateKey(current);
  });
}

export function filterStudentTimetable(
  classes: StudentTimetableClass[],
  date: string,
  view: StudentTimetableView,
  search = "",
  filters: StudentTimetableFilters = {},
) {
  const dates = new Set(getStudentTimetableDates(date, view));
  const query = search.trim().toLocaleLowerCase();
  return classes.filter((item) => {
    const searchable = [
      item.subject,
      item.courseName,
      item.batchName,
      item.teacherName,
      item.classroom,
    ]
      .join(" ")
      .toLocaleLowerCase();
    return (
      dates.has(item.date) &&
      searchable.includes(query) &&
      (!filters.courseId || item.courseId === filters.courseId) &&
      (!filters.batchId || item.batchId === filters.batchId)
    );
  });
}
