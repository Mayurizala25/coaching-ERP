import {
  AdminDataError,
  type AdminDataService,
  type AttendanceMarkInput,
  type AttendanceRecord,
  type BatchRecord,
  type CourseRecord,
  type KeyValueStorage,
} from "./admin-data";

export const TEACHER_LIVE_CLASS_STORAGE_KEY = "coaching-erp-teacher-live-classes";

const LIVE_CLASS_SCHEMA_VERSION = 1;

export interface TeacherRosterEntry {
  studentId: string;
  label: string;
  admissionNumber: string;
  currentClass: string;
  educationBoard: string;
  medium: string;
  batchId: string;
  batchName: string;
  courseName: string;
  isDashboardDemoStudent: boolean;
}

export interface TeacherBatchView {
  id: string;
  name: string;
  courseId: string;
  code: string;
  courseName: string;
  startDate: string;
  endDate: string;
  studentCount: number;
}

export interface TeacherSessionView {
  id: string;
  batchId: string;
  batchName: string;
  courseName: string;
  date: string;
  startTime: string;
  endTime: string;
  topic: string;
}

export type TeacherTimetableView = "day" | "week";

export interface TeacherTimetableFilters {
  date: string;
  view: TeacherTimetableView;
  batchId?: string;
  courseId?: string;
  search?: string;
}

function parseTimetableDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new TypeError("Enter a valid timetable date.");
  }
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (date.toISOString().slice(0, 10) !== value) {
    throw new TypeError("Enter a valid timetable date.");
  }
  return date;
}

function formatTimetableDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function getTeacherTimetableDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function shiftTeacherTimetableDate(date: string, days: number) {
  const shifted = parseTimetableDate(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return formatTimetableDate(shifted);
}

export function getTeacherTimetableDates(
  date: string,
  view: TeacherTimetableView,
) {
  const start = parseTimetableDate(date);
  if (view === "week") {
    const mondayOffset = (start.getUTCDay() + 6) % 7;
    start.setUTCDate(start.getUTCDate() - mondayOffset);
  }
  const dateCount = view === "week" ? 7 : 1;
  return Array.from({ length: dateCount }, (_, index) => {
    const current = new Date(start);
    current.setUTCDate(current.getUTCDate() + index);
    return formatTimetableDate(current);
  });
}

export function filterTeacherTimetableSessions(
  workspace: TeacherDemoWorkspace,
  filters: TeacherTimetableFilters,
) {
  const dates = new Set(getTeacherTimetableDates(filters.date, filters.view));
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";
  const courseIdByBatch = new Map(
    workspace.batches.map((batch) => [batch.id, batch.courseId]),
  );
  return workspace.sessions
    .filter((session) => {
      const matchesSearch = `${session.topic} ${session.batchName} ${session.courseName}`
        .toLocaleLowerCase()
        .includes(query);
      return (
        courseIdByBatch.has(session.batchId) &&
        dates.has(session.date) &&
        matchesSearch &&
        (!filters.batchId || session.batchId === filters.batchId) &&
        (!filters.courseId || courseIdByBatch.get(session.batchId) === filters.courseId)
      );
    })
    .sort((left, right) =>
      `${left.date} ${left.startTime}`.localeCompare(
        `${right.date} ${right.startTime}`,
      ),
    );
}

export interface TeacherExamView {
  id: string;
  name: string;
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
  examDate: string;
  startTime: string;
  durationMinutes: number;
  totalMarks: number;
}

export interface TeacherExamFilters {
  search?: string;
  courseId?: string;
  batchId?: string;
  month?: string;
}

export interface TeacherLiveClass {
  id: string;
  batchId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  joinUrl: string;
}

export interface TeacherLiveClassInput {
  batchId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  joinUrl: string;
}

export interface TeacherLiveClassFilters {
  search?: string;
  courseId?: string;
  batchId?: string;
  month?: string;
}

export interface StudentLiveClass extends TeacherLiveClass {
  courseId: string;
  courseName: string;
  batchName: string;
}

export interface StudentLiveClassFilters {
  search?: string;
  courseId?: string;
  batchId?: string;
  date?: string;
  startTime?: string;
}

export interface TeacherAssignedWorkFilters {
  search?: string;
  courseId?: string;
  batchId?: string;
  month?: string;
}

export type TeacherAssignmentFilters = TeacherAssignedWorkFilters;
export type TeacherProjectFilters = TeacherAssignedWorkFilters;

export interface TeacherCourseContentLesson {
  id: string;
  title: string;
  durationMinutes: number;
  resourceCount: number;
  publicationState: "Published";
}

export interface TeacherCourseContentModule {
  id: string;
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
  title: string;
  lessons: TeacherCourseContentLesson[];
  resourceCount: number;
}

export interface TeacherStudyMaterialMetadata {
  id: string;
  moduleId: string;
  name: string;
  type: "PDF" | "Worksheet";
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
}

export type TeacherAssignmentMetadata = TeacherAssignedWorkMetadata;
export type TeacherProjectMetadata = TeacherAssignedWorkMetadata;

export interface TeacherAssignedWorkMetadata {
  id: string;
  title: string;
  dueDate: string;
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
}

export interface TeacherDemoWorkspace {
  teacherId: string;
  teacherName: string;
  batches: TeacherBatchView[];
  courses: Pick<CourseRecord, "id" | "name" | "code" | "category" | "duration" | "subjects">[];
  courseContentModules: TeacherCourseContentModule[];
  studyMaterials: TeacherStudyMaterialMetadata[];
  roster: TeacherRosterEntry[];
  sessions: TeacherSessionView[];
  attendance: AttendanceRecord[];
  exams: TeacherExamView[];
  liveClasses: TeacherLiveClass[];
}

export interface TeacherMyStudentFilters {
  search?: string;
  batchId?: string;
  courseId?: string;
}

export interface TeacherMyBatchFilters {
  search?: string;
  courseId?: string;
  schedule?: "" | "scheduled" | "unscheduled";
  startsOnOrAfter?: string;
  endsOnOrBefore?: string;
}

export interface TeacherMyCourseFilters {
  search?: string;
  category?: string;
  batchId?: string;
}

export interface TeacherAttendanceFilters {
  courseId?: string;
  batchId?: string;
  month?: string;
  search?: string;
}

export function filterTeacherAttendanceSessions(
  workspace: TeacherDemoWorkspace,
  filters: TeacherAttendanceFilters = {},
): TeacherSessionView[] {
  const assignedBatches = new Map(
    workspace.batches.map((batch) => [batch.id, batch]),
  );
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return workspace.sessions
    .filter((session) => {
      const batch = assignedBatches.get(session.batchId);
      return (
        Boolean(batch) &&
        (!filters.courseId || batch?.courseId === filters.courseId) &&
        (!filters.batchId || session.batchId === filters.batchId) &&
        (!filters.month || session.date.slice(0, 7) === filters.month) &&
        `${session.topic} ${session.batchName} ${session.courseName} ${session.date}`
          .toLocaleLowerCase()
          .includes(query)
      );
    })
    .sort((left, right) =>
      `${left.date} ${left.startTime}`.localeCompare(
        `${right.date} ${right.startTime}`,
      ),
    );
}

export function filterTeacherLiveClasses(
  workspace: TeacherDemoWorkspace,
  filters: TeacherLiveClassFilters = {},
): TeacherLiveClass[] {
  const assignedBatches = new Map(
    workspace.batches.map((batch) => [batch.id, batch]),
  );
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return workspace.liveClasses
    .filter((session) => {
      const batch = assignedBatches.get(session.batchId);
      if (!batch) return false;
      return (
        (!filters.courseId || batch.courseId === filters.courseId) &&
        (!filters.batchId || session.batchId === filters.batchId) &&
        (!filters.month || session.date.slice(0, 7) === filters.month) &&
        `${session.title} ${session.date} ${session.startTime} ${session.endTime} ${session.joinUrl} ${batch.name} ${batch.courseName}`
          .toLocaleLowerCase()
          .includes(query)
      );
    })
    .sort((left, right) =>
      `${left.date} ${left.startTime}`.localeCompare(
        `${right.date} ${right.startTime}`,
      ),
    );
}

export function buildStudentLiveClasses(
  service: AdminDataService,
  storage: KeyValueStorage,
  studentId: string,
): StudentLiveClass[] {
  const student = service.students.get(studentId);
  if (student.accountState !== "active") {
    throw new AdminDataError(
      "relationship-conflict",
      "The Student account is not active.",
    );
  }

  const enrolledBatchIds = new Set(
    service.enrollments
      .list()
      .filter(({ studentId: enrolledStudentId }) => enrolledStudentId === studentId)
      .map(({ batchId }) => batchId),
  );
  const batches = new Map(
    service.batches.list().map((batch) => [batch.id, batch]),
  );
  const courses = new Map(
    service.courses.list().map((course) => [course.id, course]),
  );

  for (const batchId of enrolledBatchIds) {
    const batch = batches.get(batchId);
    if (!batch) {
      throw new AdminDataError(
        "relationship-conflict",
        "A Student enrollment references an unavailable Batch.",
      );
    }
    if (!courses.has(batch.courseId)) {
      throw new AdminDataError(
        "relationship-conflict",
        "An enrolled Batch references an unavailable Course.",
      );
    }
  }

  return readLiveClasses(storage)
    .filter(({ batchId }) => enrolledBatchIds.has(batchId))
    .map((session) => {
      const batch = batches.get(session.batchId);
      if (!batch) {
        throw new AdminDataError(
          "relationship-conflict",
          "A Student live class references an unavailable Batch.",
        );
      }
      const course = courses.get(batch.courseId);
      if (!course) {
        throw new AdminDataError(
          "relationship-conflict",
          "An enrolled Batch references an unavailable Course.",
        );
      }
      return {
        ...session,
        courseId: course.id,
        courseName: course.name,
        batchName: batch.name,
      };
    })
    .sort((left, right) =>
      `${left.date} ${left.startTime}`.localeCompare(
        `${right.date} ${right.startTime}`,
      ),
    );
}

export function filterStudentLiveClasses(
  classes: StudentLiveClass[],
  filters: StudentLiveClassFilters = {},
): StudentLiveClass[] {
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return classes.filter((session) => {
    const searchable = [
      session.title,
      session.date,
      session.startTime,
      session.endTime,
      session.courseName,
      session.batchName,
    ]
      .join(" ")
      .toLocaleLowerCase();
    return (
      (!filters.courseId || session.courseId === filters.courseId) &&
      (!filters.batchId || session.batchId === filters.batchId) &&
      (!filters.date || session.date === filters.date) &&
      (!filters.startTime || session.startTime === filters.startTime) &&
      searchable.includes(query)
    );
  });
}

const teacherAssignmentSamples = [
  { title: "Learning experience map", dueDate: "2026-12-10" },
  { title: "Interface critique", dueDate: "2026-12-15" },
] as const;

const teacherProjectSamples = [
  { title: "Capstone project milestone", dueDate: "2026-12-18" },
] as const;

function filterTeacherAssignedWork(
  workspace: TeacherDemoWorkspace,
  kind: "assignment" | "project",
  samples: readonly { title: string; dueDate: string }[],
  filters: TeacherAssignedWorkFilters,
): TeacherAssignedWorkMetadata[] {
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";
  const courseById = new Map(workspace.courses.map((course) => [course.id, course]));
  return workspace.batches
    .flatMap((batch) => {
      const course = courseById.get(batch.courseId);
      if (!course) return [];
      return samples.map((sample) => ({
        id: `${batch.id}:${kind}:${sample.title}`,
        ...sample,
        courseId: course.id,
        courseName: course.name,
        batchId: batch.id,
        batchName: batch.name,
      }));
    })
    .filter(
      (assignment) =>
        (!filters.courseId || assignment.courseId === filters.courseId) &&
        (!filters.batchId || assignment.batchId === filters.batchId) &&
        (!filters.month || assignment.dueDate.slice(0, 7) === filters.month) &&
        `${assignment.title} ${assignment.dueDate} ${assignment.courseName} ${assignment.batchName}`
          .toLocaleLowerCase()
          .includes(query),
    )
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
}

export function filterTeacherAssignments(
  workspace: TeacherDemoWorkspace,
  filters: TeacherAssignmentFilters = {},
): TeacherAssignmentMetadata[] {
  return filterTeacherAssignedWork(
    workspace,
    "assignment",
    teacherAssignmentSamples,
    filters,
  );
}

export function filterTeacherProjects(
  workspace: TeacherDemoWorkspace,
  filters: TeacherProjectFilters = {},
): TeacherProjectMetadata[] {
  return filterTeacherAssignedWork(
    workspace,
    "project",
    teacherProjectSamples,
    filters,
  );
}

export function filterTeacherExams(
  workspace: TeacherDemoWorkspace,
  filters: TeacherExamFilters = {},
): TeacherExamView[] {
  const assignedBatches = new Map(
    workspace.batches.map((batch) => [batch.id, batch]),
  );
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return workspace.exams
    .filter((exam) => {
      const batch = assignedBatches.get(exam.batchId);
      return (
        batch !== undefined &&
        batch.courseId === exam.courseId &&
        (!filters.courseId || exam.courseId === filters.courseId) &&
        (!filters.batchId || exam.batchId === filters.batchId) &&
        (!filters.month || exam.examDate.slice(0, 7) === filters.month) &&
        `${exam.id} ${exam.name} ${exam.courseName} ${exam.batchName} ${exam.examDate}`
          .toLocaleLowerCase()
          .includes(query)
      );
    })
    .sort((left, right) =>
      `${left.examDate} ${left.startTime}`.localeCompare(
        `${right.examDate} ${right.startTime}`,
      ),
    );
}

export interface TeacherCourseContentModuleFilters {
  courseId?: string;
  batchId?: string;
  search?: string;
}

export function filterTeacherCourseContentModules(
  workspace: TeacherDemoWorkspace,
  filters: TeacherCourseContentModuleFilters = {},
): TeacherCourseContentModule[] {
  const assignedBatches = new Map(
    workspace.batches.map((batch) => [batch.id, batch]),
  );
  const assignedCourseIds = new Set(
    workspace.courses.map((course) => course.id),
  );
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return workspace.courseContentModules.filter((module) => {
    const batch = assignedBatches.get(module.batchId);
    return (
      Boolean(batch) &&
      batch?.courseId === module.courseId &&
      assignedCourseIds.has(module.courseId) &&
      (!filters.courseId || module.courseId === filters.courseId) &&
      (!filters.batchId || module.batchId === filters.batchId) &&
      `${module.title} ${module.courseName} ${module.batchName}`
        .toLocaleLowerCase()
        .includes(query)
    );
  });
}

export function filterTeacherCourseContentLessons(
  module: TeacherCourseContentModule | undefined,
  search = "",
): TeacherCourseContentLesson[] {
  const query = search.trim().toLocaleLowerCase();
  return (
    module?.lessons.filter(
      (lesson) =>
        lesson.publicationState === "Published" &&
        `${lesson.title} ${lesson.publicationState}`
          .toLocaleLowerCase()
          .includes(query),
    ) ?? []
  );
}

export function filterTeacherCourseContentResources(
  workspace: TeacherDemoWorkspace,
  moduleId: string | undefined,
  search = "",
): TeacherStudyMaterialMetadata[] {
  const module = filterTeacherCourseContentModules(workspace).find(
    (item) => item.id === moduleId,
  );
  if (!module) return [];

  const query = search.trim().toLocaleLowerCase();
  return workspace.studyMaterials.filter(
    (material) =>
      material.moduleId === module.id &&
      material.courseId === module.courseId &&
      material.batchId === module.batchId &&
      `${material.name} ${material.type} ${material.courseName} ${material.batchName}`
        .toLocaleLowerCase()
        .includes(query),
  );
}

export interface TeacherStudyMaterialFilters {
  search?: string;
  courseId?: string;
  batchId?: string;
  category?: TeacherStudyMaterialMetadata["type"] | "";
}

export function filterTeacherStudyMaterials(
  workspace: TeacherDemoWorkspace,
  filters: TeacherStudyMaterialFilters = {},
): TeacherStudyMaterialMetadata[] {
  const courseIdByBatch = new Map(
    workspace.batches.map((batch) => [batch.id, batch.courseId]),
  );
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return workspace.studyMaterials
    .filter((material) => {
      return (
        courseIdByBatch.get(material.batchId) === material.courseId &&
        (!filters.courseId || material.courseId === filters.courseId) &&
        (!filters.batchId || material.batchId === filters.batchId) &&
        (!filters.category || material.type === filters.category) &&
        `${material.name} ${material.type} ${material.courseName} ${material.batchName}`
          .toLocaleLowerCase()
          .includes(query)
      );
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function filterTeacherMyCourses(
  workspace: TeacherDemoWorkspace,
  filters: TeacherMyCourseFilters = {},
) {
  const assignedCourseIds = new Set(
    workspace.batches.map((batch) => batch.courseId),
  );
  const courseIdByBatch = new Map(
    workspace.batches.map((batch) => [batch.id, batch.courseId]),
  );
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return workspace.courses.filter((course) => {
    const matchesSearch = `${course.name} ${course.code} ${course.category} ${course.duration}`
      .toLocaleLowerCase()
      .includes(query);
    return (
      assignedCourseIds.has(course.id) &&
      matchesSearch &&
      (!filters.category || course.category === filters.category) &&
      (!filters.batchId || courseIdByBatch.get(filters.batchId) === course.id)
    );
  });
}

export function filterTeacherMyBatches(
  workspace: TeacherDemoWorkspace,
  filters: TeacherMyBatchFilters = {},
): TeacherBatchView[] {
  const startsOnOrAfter = filters.startsOnOrAfter?.trim() ?? "";
  const endsOnOrBefore = filters.endsOnOrBefore?.trim() ?? "";
  if (
    (startsOnOrAfter && !isValidDateOnly(startsOnOrAfter)) ||
    (endsOnOrBefore && !isValidDateOnly(endsOnOrBefore))
  ) {
    return [];
  }

  const query = filters.search?.trim().toLocaleLowerCase() ?? "";
  return workspace.batches.filter((batch) => {
    const matchesSearch = `${batch.name} ${batch.code} ${batch.courseName}`
      .toLocaleLowerCase()
      .includes(query);
    const matchesCourse = !filters.courseId || batch.courseId === filters.courseId;
    const hasSessions = workspace.sessions.some(
      (session) => session.batchId === batch.id,
    );
    const matchesSchedule =
      !filters.schedule ||
      (filters.schedule === "scheduled" ? hasSessions : !hasSessions);
    const matchesStartDate =
      !startsOnOrAfter ||
      Boolean(batch.startDate && batch.startDate >= startsOnOrAfter);
    const matchesEndDate =
      !endsOnOrBefore ||
      Boolean(batch.endDate && batch.endDate <= endsOnOrBefore);

    return (
      matchesSearch &&
      matchesCourse &&
      matchesSchedule &&
      matchesStartDate &&
      matchesEndDate
    );
  });
}

export function filterTeacherMyStudents(
  workspace: TeacherDemoWorkspace,
  filters: TeacherMyStudentFilters = {},
): TeacherRosterEntry[] {
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";
  const courseIdByBatch = new Map(
    workspace.batches.map((batch) => [batch.id, batch.courseId]),
  );

  return workspace.roster.filter((student) => {
    const matchesSearch = `${student.label} ${student.currentClass} ${student.educationBoard} ${student.medium} ${student.batchName} ${student.courseName}`
      .toLocaleLowerCase()
      .includes(query);
    return (
      matchesSearch &&
      (!filters.batchId || student.batchId === filters.batchId) &&
      (!filters.courseId ||
        courseIdByBatch.get(student.batchId) === filters.courseId)
    );
  });
}

export interface TeacherDashboardNotice {
  id: string;
  title: string;
  detail: string;
  moduleSlug: "attendance" | "my-timetable";
}

export interface TeacherDashboardInsight {
  title: string;
  detail: string;
}

export interface TeacherDashboardSummary {
  todaySessions: TeacherSessionView[];
  nextTodaySession: TeacherSessionView | null;
  upcomingSessions: TeacherSessionView[];
  pendingAttendance: {
    session: TeacherSessionView;
    markedCount: number;
    rosterCount: number;
  }[];
  attendance: {
    presentCount: number;
    absentCount: number;
    markedCount: number;
    presentPercentage: number;
    latestSession: {
      date: string;
      presentCount: number;
      absentCount: number;
      markedCount: number;
    } | null;
  };
  notices: TeacherDashboardNotice[];
  insights: TeacherDashboardInsight[];
}

export interface TeacherDemoIdentity {
  id: string;
  displayName: string;
  assignedBatchNames: string[];
  assignedCourseNames: string[];
}

interface LiveClassEnvelope {
  version: number;
  records: TeacherLiveClass[];
}

function isValidDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isValidTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isSafeJoinUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isLiveClass(value: unknown): value is TeacherLiveClass {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    typeof record.batchId === "string" &&
    record.batchId.length > 0 &&
    typeof record.title === "string" &&
    record.title.trim().length > 0 &&
    record.title.length <= 100 &&
    isValidDateOnly(record.date) &&
    isValidTime(record.startTime) &&
    isValidTime(record.endTime) &&
    record.endTime > record.startTime &&
    isSafeJoinUrl(record.joinUrl)
  );
}

function readLiveClasses(storage: KeyValueStorage): TeacherLiveClass[] {
  let stored: string | null;
  try {
    stored = storage.getItem(TEACHER_LIVE_CLASS_STORAGE_KEY);
  } catch {
    throw new AdminDataError(
      "storage-read-failed",
      "Unable to read local Teacher live-class data.",
    );
  }
  if (stored === null) return [];

  let envelope: unknown;
  try {
    envelope = JSON.parse(stored);
  } catch {
    throw new AdminDataError(
      "corrupt-storage",
      "Local Teacher live-class data is invalid JSON and was left unchanged.",
    );
  }
  if (
    typeof envelope !== "object" ||
    envelope === null ||
    !("version" in envelope) ||
    envelope.version !== LIVE_CLASS_SCHEMA_VERSION ||
    !("records" in envelope) ||
    !Array.isArray(envelope.records) ||
    !envelope.records.every(isLiveClass)
  ) {
    throw new AdminDataError(
      "corrupt-storage",
      "Local Teacher live-class data has an invalid versioned format.",
    );
  }
  return envelope.records.map((record) => ({ ...record }));
}

function writeLiveClasses(storage: KeyValueStorage, records: TeacherLiveClass[]) {
  const envelope: LiveClassEnvelope = {
    version: LIVE_CLASS_SCHEMA_VERSION,
    records,
  };
  try {
    storage.setItem(TEACHER_LIVE_CLASS_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    throw new AdminDataError(
      "storage-write-failed",
      "Unable to save local Teacher live-class data.",
    );
  }
}

function dateOnly(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDashboardDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(date);
}

export function buildTeacherDashboardSummary(
  workspace: TeacherDemoWorkspace,
  now = new Date(),
): TeacherDashboardSummary {
  const todayKey = dateOnly(now);
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const sortedSessions = [...workspace.sessions].sort((left, right) =>
    `${left.date} ${left.startTime}`.localeCompare(
      `${right.date} ${right.startTime}`,
    ),
  );
  const todaySessions = sortedSessions.filter(
    (session) => session.date === todayKey,
  );
  const upcomingSessions = sortedSessions.filter(
    (session) =>
      session.date > todayKey ||
      (session.date === todayKey && session.startTime >= currentTime),
  );
  const nextTodaySession =
    upcomingSessions.find((session) => session.date === todayKey) ?? null;
  const sessionById = new Map(
    workspace.sessions.map((session) => [session.id, session]),
  );
  const rosterIdsByBatch = new Map<string, Set<string>>();
  const rosterCountByBatch = new Map<string, number>();
  for (const student of workspace.roster) {
    const rosterIds = rosterIdsByBatch.get(student.batchId) ?? new Set<string>();
    rosterIds.add(student.studentId);
    rosterIdsByBatch.set(student.batchId, rosterIds);
    rosterCountByBatch.set(
      student.batchId,
      (rosterCountByBatch.get(student.batchId) ?? 0) + 1,
    );
  }
  const recordsBySession = new Map<string, AttendanceRecord[]>();
  for (const record of workspace.attendance) {
    const session = sessionById.get(record.sessionId);
    if (!session || !rosterIdsByBatch.get(session.batchId)?.has(record.studentId)) {
      continue;
    }
    const records = recordsBySession.get(record.sessionId) ?? [];
    records.push(record);
    recordsBySession.set(record.sessionId, records);
  }
  const scopedAttendance = [...recordsBySession.values()].flat();
  const pendingAttendance = sortedSessions.flatMap((session) => {
    const rosterCount = rosterCountByBatch.get(session.batchId) ?? 0;
    const markedCount = recordsBySession.get(session.id)?.length ?? 0;
    return (
      (session.date < todayKey ||
        (session.date === todayKey && session.endTime <= currentTime)) &&
      rosterCount > 0 &&
      markedCount < rosterCount
    )
      ? [{ session, markedCount, rosterCount }]
      : [];
  });
  const presentCount = scopedAttendance.filter(
    (record) => record.status === "present",
  ).length;
  const absentCount = scopedAttendance.filter(
    (record) => record.status === "absent",
  ).length;
  const markedCount = presentCount + absentCount;
  const completedSessions = sortedSessions
    .filter(
      (session) =>
        (session.date < todayKey ||
          (session.date === todayKey && session.endTime <= currentTime)) &&
        (recordsBySession.get(session.id)?.length ?? 0) > 0,
    )
    .reverse();
  const latestCompletedSession = completedSessions[0];
  const latestRecords = latestCompletedSession
    ? recordsBySession.get(latestCompletedSession.id) ?? []
    : [];
  const latestPresentCount = latestRecords.filter(
    (record) => record.status === "present",
  ).length;
  const latestAbsentCount = latestRecords.filter(
    (record) => record.status === "absent",
  ).length;
  const notices: TeacherDashboardNotice[] = [];
  const nextSession = upcomingSessions[0];
  if (nextSession) {
    notices.push({
      id: `schedule-${nextSession.id}`,
      title: "Upcoming class",
      detail: `${nextSession.courseName} · ${nextSession.batchName} · ${formatDashboardDate(nextSession.date)} at ${nextSession.startTime}`,
      moduleSlug: "my-timetable",
    });
  }
  const nextPending = pendingAttendance[0];
  if (nextPending) {
    notices.push({
      id: `attendance-${nextPending.session.id}`,
      title: "Attendance needs attention",
      detail: `${nextPending.markedCount} of ${nextPending.rosterCount} assigned learners marked for ${formatDashboardDate(nextPending.session.date)}.`,
      moduleSlug: "attendance",
    });
  }
  const insights: TeacherDashboardInsight[] = [];
  if (latestCompletedSession) {
    insights.push({
      title: "Attendance pulse",
      detail: `${latestPresentCount} present and ${latestAbsentCount} absent in the latest recorded session. This is an attendance-only aggregate, not a learner performance score.`,
    });
  } else {
    insights.push({
      title: "Attendance pulse",
      detail: "No attendance marks are available yet in your assigned-batch sessions.",
    });
  }
  insights.push({
    title: "Schedule focus",
    detail: upcomingSessions.length
      ? `${upcomingSessions.length} assigned session${upcomingSessions.length === 1 ? "" : "s"} scheduled today or later.`
      : "No upcoming assigned-batch sessions are currently listed.",
  });

  return {
    todaySessions,
    nextTodaySession,
    upcomingSessions: upcomingSessions.slice(0, 4),
    pendingAttendance,
    attendance: {
      presentCount,
      absentCount,
      markedCount,
      presentPercentage:
        markedCount > 0 ? Math.round((presentCount / markedCount) * 100) : 0,
      latestSession: latestCompletedSession
        ? {
            date: latestCompletedSession.date,
            presentCount: latestPresentCount,
            absentCount: latestAbsentCount,
            markedCount: latestRecords.length,
          }
        : null,
    },
    notices,
    insights,
  };
}

function getTeacherAccount(service: AdminDataService, teacherId: string) {
  if (!teacherId) {
    throw new AdminDataError(
      "not-found",
      "Select a Teacher demo identity before opening Teacher data.",
    );
  }
  const teacher = service.teachers.list().find(
    (record) => record.id === teacherId && record.accountState === "active",
  );
  if (!teacher) {
    throw new AdminDataError(
      "not-found",
      "This active Teacher demo identity is unavailable.",
    );
  }
  return teacher;
}

export function listTeacherDemoIdentities(
  service: AdminDataService,
): TeacherDemoIdentity[] {
  const batches = service.batches.list();
  const courses = service.courses.list();
  const assignments = service.teacherBatchAssignments.list();
  return service.teachers
    .list()
    .filter((teacher) => teacher.accountState === "active")
    .map((teacher) => {
      const assignedBatchIds = new Set(
        assignments
          .filter((assignment) => assignment.teacherId === teacher.id)
          .map((assignment) => assignment.batchId),
      );
      const teacherBatches = batches.filter((batch) =>
        assignedBatchIds.has(batch.id),
      );
      const courseIds = new Set(teacherBatches.map((batch) => batch.courseId));
      return {
        id: teacher.id,
        displayName: teacher.displayName,
        assignedBatchNames: teacherBatches.map((batch) => batch.name),
        assignedCourseNames: courses
          .filter((course) => courseIds.has(course.id))
          .map((course) => course.name),
      };
    })
    .sort((left, right) => left.displayName.localeCompare(right.displayName));
}

function getTeacherScope(service: AdminDataService, teacherId: string) {
  const teacher = getTeacherAccount(service, teacherId);
  const assignedBatchIds = new Set(
    service.teacherBatchAssignments
      .list()
      .filter((assignment) => assignment.teacherId === teacher.id)
      .map((assignment) => assignment.batchId),
  );
  const batches = service.batches
    .list()
    .filter((batch) => assignedBatchIds.has(batch.id));
  const batchById = new Map<string, BatchRecord>(
    batches.map((batch) => [batch.id, batch]),
  );
  const courses = service.courses
    .list()
    .filter((course) => batches.some((batch) => batch.courseId === course.id));
  const courseById = new Map<string, CourseRecord>(
    courses.map((course) => [course.id, course]),
  );
  const rosterRecords = service.enrollments
    .list()
    .filter((enrollment) => assignedBatchIds.has(enrollment.batchId));
  const studentIds = new Set(rosterRecords.map((record) => record.studentId));
  const studentById = new Map(
    service.students
      .list()
      .filter((student) => studentIds.has(student.id))
      .map((student) => [student.id, student]),
  );

  const roster = rosterRecords
    .filter((row) => studentById.has(row.studentId))
    .map((row, index) => {
      const batch = batchById.get(row.batchId);
      const student = studentById.get(row.studentId);
      return {
        studentId: row.studentId,
        label: student?.displayName || `Learner ${String(index + 1).padStart(2, "0")}`,
        admissionNumber: student?.admissionNumber ?? "",
        currentClass: student?.currentClass ?? "",
        educationBoard: student?.educationBoard ?? "",
        medium: student?.medium ?? "",
        batchId: row.batchId,
        batchName: batch?.name ?? "Assigned batch",
        courseName: courseById.get(batch?.courseId ?? "")?.name ?? "Assigned course",
        isDashboardDemoStudent:
          student?.admissionNumber.startsWith("MATH-DEMO-") ?? false,
      };
    });

  const batchesView = batches.map((batch) => ({
    id: batch.id,
    name: batch.name,
    courseId: batch.courseId,
    code: batch.code,
    courseName: courseById.get(batch.courseId)?.name ?? "Assigned course",
    startDate: batch.startDate,
    endDate: batch.endDate,
    studentCount: rosterRecords.filter((row) => row.batchId === batch.id).length,
  }));
  const sessions = service.attendanceSessions
    .list()
    .filter((session) => assignedBatchIds.has(session.batchId))
    .map((session) => {
      const batch = batchById.get(session.batchId);
      return {
        id: session.id,
        batchId: session.batchId,
        batchName: batch?.name ?? "Assigned batch",
        courseName: courseById.get(batch?.courseId ?? "")?.name ?? "Assigned course",
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        topic: session.topic,
      };
    });
  const sessionIds = new Set(sessions.map((session) => session.id));
  const attendance = service.attendanceRecords
    .list()
    .filter((record) => sessionIds.has(record.sessionId) && studentIds.has(record.studentId));
  const exams = service.exams.list().flatMap((exam) => {
    if (exam.batchId === null || !assignedBatchIds.has(exam.batchId)) return [];
    const batch = batchById.get(exam.batchId);
    if (!batch || batch.courseId !== exam.courseId) return [];
    const course = courseById.get(batch.courseId);
    if (!course) return [];
    return [{
      id: exam.id,
      name: exam.name,
      courseId: course.id,
      courseName: course.name,
      batchId: batch.id,
      batchName: batch.name,
      examDate: exam.examDate,
      startTime: exam.startTime,
      durationMinutes: exam.durationMinutes,
      totalMarks: exam.totalMarks,
    }];
  });

  const courseContentModules = batches.flatMap((batch) => {
    const course = courseById.get(batch.courseId);
    if (!course) return [];
    return [1, 2].map((moduleNumber) => {
      const id = `demo-content-${batch.id}-${moduleNumber}`;
      const title = `Demo Module ${moduleNumber}`;
      return {
        id,
        courseId: course.id,
        courseName: course.name,
        batchId: batch.id,
        batchName: batch.name,
        title,
        lessons: [1, 2].map((lessonNumber) => ({
          id: `${id}-lesson-${lessonNumber}`,
          title: `Demo Lesson ${lessonNumber}`,
          durationMinutes: 30 + lessonNumber * 5,
          resourceCount: 1,
          publicationState: "Published" as const,
        })),
        resourceCount: 2,
      };
    });
  });
  const studyMaterials = courseContentModules.flatMap((module) => [
    {
      id: `${module.id}-guide`,
      moduleId: module.id,
      name: `${module.title} Reference Guide`,
      type: "PDF" as const,
      courseId: module.courseId,
      courseName: module.courseName,
      batchId: module.batchId,
      batchName: module.batchName,
    },
    {
      id: `${module.id}-worksheet`,
      moduleId: module.id,
      name: `${module.title} Practice Sheet`,
      type: "Worksheet" as const,
      courseId: module.courseId,
      courseName: module.courseName,
      batchId: module.batchId,
      batchName: module.batchName,
    },
  ]);

  return {
    teacherName: teacher.displayName,
    assignedBatchIds,
    batches: batchesView,
    courses: courses.map(({ id, name, code, category, duration, subjects }) => ({
      id,
      name,
      code,
      category,
      duration,
      subjects: subjects ?? [],
    })),
    courseContentModules,
    studyMaterials,
    roster,
    sessions,
    attendance,
    exams,
  };
}

export function loadTeacherProfileName(
  service: AdminDataService,
  teacherId: string,
) {
  return getTeacherAccount(service, teacherId).displayName;
}

export function loadTeacherDemoWorkspace(
  service: AdminDataService,
  storage: KeyValueStorage,
  teacherId: string,
): TeacherDemoWorkspace {
  const scope = getTeacherScope(service, teacherId);
  return {
    teacherId,
    teacherName: scope.teacherName,
    batches: scope.batches,
    courses: scope.courses,
    courseContentModules: scope.courseContentModules,
    studyMaterials: scope.studyMaterials,
    roster: scope.roster,
    sessions: scope.sessions,
    attendance: scope.attendance,
    exams: scope.exams,
    liveClasses: readLiveClasses(storage).filter((record) =>
      scope.assignedBatchIds.has(record.batchId),
    ),
  };
}

export function saveTeacherAttendance(
  service: AdminDataService,
  teacherId: string,
  sessionId: string,
  marks: AttendanceMarkInput[],
) {
  const scope = getTeacherScope(service, teacherId);
  const session = scope.sessions.find((item) => item.id === sessionId);
  if (!session) {
    throw new AdminDataError(
      "relationship-conflict",
      "Attendance can only be saved for an existing session in your assigned batches.",
    );
  }
  const rosterIds = new Set(
    scope.roster
      .filter((student) => student.batchId === session.batchId)
      .map((student) => student.studentId),
  );
  const seenIds = new Set<string>();
  for (const mark of marks) {
    if (!rosterIds.has(mark.studentId) || seenIds.has(mark.studentId)) {
      throw new AdminDataError(
        "relationship-conflict",
        "Attendance marks must be unique and limited to the session's assigned-batch roster.",
      );
    }
    if (mark.status !== "present" && mark.status !== "absent") {
      throw new AdminDataError(
        "validation-failed",
        "Teacher attendance supports only the approved Present and Absent values.",
      );
    }
    seenIds.add(mark.studentId);
  }
  if (seenIds.size !== rosterIds.size) {
    throw new AdminDataError(
      "validation-failed",
      "Mark every learner in this session before saving attendance.",
    );
  }
  return service.attendanceRecords.saveForSession(sessionId, marks);
}

function validateLiveClassInput(input: TeacherLiveClassInput) {
  const title = input.title.trim();
  if (!input.batchId || !title || title.length > 100) {
    throw new AdminDataError(
      "validation-failed",
      "Choose an assigned batch and enter a title of 1–100 characters.",
    );
  }
  if (!isValidDateOnly(input.date)) {
    throw new AdminDataError("validation-failed", "Enter a valid session date.");
  }
  if (
    !isValidTime(input.startTime) ||
    !isValidTime(input.endTime) ||
    input.endTime <= input.startTime
  ) {
    throw new AdminDataError(
      "validation-failed",
      "Enter valid session times with the end time after the start time.",
    );
  }
  const joinUrl = input.joinUrl.trim();
  if (!isSafeJoinUrl(joinUrl)) {
    throw new AdminDataError("validation-failed", "Joining links must use HTTPS and cannot include embedded credentials.");
  }
  return { ...input, title, joinUrl };
}

export function createTeacherLiveClass(
  service: AdminDataService,
  storage: KeyValueStorage,
  teacherId: string,
  input: TeacherLiveClassInput,
) {
  const scope = getTeacherScope(service, teacherId);
  const validated = validateLiveClassInput(input);
  if (!scope.assignedBatchIds.has(validated.batchId)) {
    throw new AdminDataError(
      "relationship-conflict",
      "A Teacher can only schedule a Live Class for an assigned batch.",
    );
  }
  const record: TeacherLiveClass = {
    id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...validated,
  };
  writeLiveClasses(storage, [...readLiveClasses(storage), record]);
  return record;
}

export function updateTeacherLiveClass(
  service: AdminDataService,
  storage: KeyValueStorage,
  teacherId: string,
  id: string,
  input: Omit<TeacherLiveClassInput, "batchId">,
) {
  const scope = getTeacherScope(service, teacherId);
  const currentRecords = readLiveClasses(storage);
  const current = currentRecords.find((record) => record.id === id);
  if (!current || !scope.assignedBatchIds.has(current.batchId)) {
    throw new AdminDataError(
      "relationship-conflict",
      "This Live Class is not in your assigned-batch scope.",
    );
  }
  const validated = validateLiveClassInput({
    ...input,
    batchId: current.batchId,
  });
  const updated = { ...current, ...validated };
  writeLiveClasses(
    storage,
    currentRecords.map((record) => (record.id === id ? updated : record)),
  );
  return updated;
}
