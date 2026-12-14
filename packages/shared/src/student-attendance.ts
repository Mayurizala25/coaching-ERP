import type {
  AdminDataService,
  AttendanceStatus,
  BatchRecord,
  CourseRecord,
} from "./admin-data";

export type StudentAttendanceStatus = AttendanceStatus | "mixed";

export interface StudentAttendanceCourse {
  course: Pick<CourseRecord, "id" | "name" | "code">;
  batches: Pick<BatchRecord, "id" | "name" | "code">[];
}

export interface StudentAttendanceEntry {
  id: string;
  sessionId: string;
  date: string;
  startTime: string;
  endTime: string;
  topic: string;
  notes: string;
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
  status: AttendanceStatus;
}

export interface StudentAttendanceDay {
  date: string;
  status: StudentAttendanceStatus;
  entries: StudentAttendanceEntry[];
}

export interface StudentAttendanceData {
  courses: StudentAttendanceCourse[];
  entries: StudentAttendanceEntry[];
  days: StudentAttendanceDay[];
  summary: {
    workingDays: number;
    presentDays: number;
    absentDays: number;
    mixedDays: number;
    markedSessions: number;
    presentSessions: number;
    absentSessions: number;
    attendancePercentage: number | null;
  };
  isDemo: boolean;
}

export interface StudentAttendanceFilters {
  courseId?: string;
  batchId?: string;
  month: string;
}

function isValidMonth(month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) return false;
  const [year, monthNumber] = month.split("-").map(Number);
  return year >= 1 && monthNumber >= 1 && monthNumber <= 12;
}

function isValidDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function getStudentAttendanceMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftStudentAttendanceMonth(month: string, direction: -1 | 1) {
  if (!isValidMonth(month)) {
    throw new RangeError("Choose a valid attendance month.");
  }
  const [year, monthNumber] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + direction, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function getStudentAttendanceCalendarDays(month: string) {
  if (!isValidMonth(month)) {
    throw new RangeError("Choose a valid attendance month.");
  }
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const mondayOffset = (firstDay.getUTCDay() + 6) % 7;
  const calendarStart = new Date(Date.UTC(year, monthNumber - 1, 1 - mondayOffset));

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(calendarStart);
    date.setUTCDate(calendarStart.getUTCDate() + index);
    const dateKey = date.toISOString().slice(0, 10);
    return {
      date: dateKey,
      inMonth: dateKey.slice(0, 7) === month,
    };
  });
}

export function buildStudentAttendanceData(
  service: AdminDataService,
  studentId: string,
  filters: StudentAttendanceFilters,
): StudentAttendanceData {
  if (!isValidMonth(filters.month)) {
    throw new RangeError("Choose a valid attendance month.");
  }
  const student = service.students.get(studentId);
  if (student.accountState !== "active") {
    throw new Error("The Student account is not active.");
  }

  const batchesById = new Map(service.batches.list().map((batch) => [batch.id, batch]));
  const coursesById = new Map<string, StudentAttendanceCourse>();

  for (const enrollment of service.enrollments
    .list()
    .filter(({ studentId: enrolledStudentId }) => enrolledStudentId === studentId)) {
    const batch = batchesById.get(enrollment.batchId);
    if (!batch) {
      throw new Error("A Student enrollment references an unavailable Batch.");
    }
    const course = service.courses.get(batch.courseId);
    const existing = coursesById.get(course.id);
    const safeBatch = { id: batch.id, name: batch.name, code: batch.code };
    if (existing) {
      existing.batches.push(safeBatch);
    } else {
      coursesById.set(course.id, {
        course: { id: course.id, name: course.name, code: course.code },
        batches: [safeBatch],
      });
    }
  }

  const courses = [...coursesById.values()]
    .map((item) => ({
      ...item,
      batches: item.batches.sort((left, right) => left.name.localeCompare(right.name)),
    }))
    .sort((left, right) => left.course.name.localeCompare(right.course.name));
  const enrolledBatches = new Map(
    courses.flatMap(({ course, batches }) =>
      batches.map((batch) => [batch.id, { batch, course }] as const),
    ),
  );
  const sessionsById = new Map(
    service.attendanceSessions
      .list()
      .filter(({ batchId }) => enrolledBatches.has(batchId))
      .map((session) => [session.id, session]),
  );

  const entries = service.attendanceRecords
    .list()
    .filter(({ studentId: recordStudentId }) => recordStudentId === studentId)
    .flatMap((record) => {
      const session = sessionsById.get(record.sessionId);
      if (!session || !isValidDate(session.date) || !session.date.startsWith(filters.month)) {
        return [];
      }
      const enrollment = enrolledBatches.get(session.batchId);
      if (
        !enrollment ||
        (filters.courseId && enrollment.course.id !== filters.courseId) ||
        (filters.batchId && enrollment.batch.id !== filters.batchId)
      ) {
        return [];
      }
      return [{
        id: record.id,
        sessionId: session.id,
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        topic: session.topic,
        notes: session.notes,
        courseId: enrollment.course.id,
        courseName: enrollment.course.name,
        batchId: enrollment.batch.id,
        batchName: enrollment.batch.name,
        status: record.status,
      }];
    })
    .sort((left, right) =>
      left.date.localeCompare(right.date) ||
      left.startTime.localeCompare(right.startTime) ||
      left.courseName.localeCompare(right.courseName),
    );

  // Deterministic, read-only demo lectures make the isolated demo learner's
  // attendance workflow usable without writing fake marks to Admin records.
  const isDemo = student.admissionNumber === "STU-DEMO-001";
  if (isDemo && entries.length === 0 && enrolledBatches.size > 0) {
    const [year, monthNumber] = filters.month.split("-").map(Number);
    const monthEnd = new Date(year, monthNumber, 0);
    const today = new Date();
    const currentMonth = getStudentAttendanceMonthKey(today);
    const endDay = filters.month > currentMonth
      ? 0
      : filters.month === currentMonth
        ? Math.min(today.getDate(), monthEnd.getDate())
        : monthEnd.getDate();
    const demoBatch = [...enrolledBatches.values()].find(({ batch, course }) =>
      (!filters.batchId || batch.id === filters.batchId) &&
      (!filters.courseId || course.id === filters.courseId),
    );
    if (demoBatch) {
      let lecture = 0;
      for (let day = 1; day <= endDay; day += 1) {
        const weekday = new Date(year, monthNumber - 1, day).getDay();
        if (weekday !== 1 && weekday !== 3 && weekday !== 5) continue;
        lecture += 1;
        const date = `${filters.month}-${String(day).padStart(2, "0")}`;
        entries.push({
          id: `demo-attendance-${studentId}-${date}`,
          sessionId: `demo-session-${studentId}-${date}`,
          date,
          startTime: "16:00",
          endTime: "17:00",
          topic: ["Algebra: Linear equations", "Fractions and decimals", "Quadratic equations"][((lecture - 1) % 3)],
          notes: "Demo attendance record · Mathematics",
          courseId: demoBatch.course.id,
          courseName: demoBatch.course.name,
          batchId: demoBatch.batch.id,
          batchName: demoBatch.batch.name,
          status: lecture === 4 || lecture % 7 === 0 ? "absent" : "present",
        });
      }
    }
  }

  const entriesByDate = new Map<string, StudentAttendanceEntry[]>();
  for (const entry of entries) {
    const records = entriesByDate.get(entry.date) ?? [];
    records.push(entry);
    entriesByDate.set(entry.date, records);
  }
  const days = [...entriesByDate.entries()].map(([date, dayEntries]) => {
    const hasPresent = dayEntries.some(({ status }) => status === "present");
    const hasAbsent = dayEntries.some(({ status }) => status === "absent");
    return {
      date,
      status: hasPresent && hasAbsent
        ? "mixed" as const
        : hasPresent
          ? "present" as const
          : "absent" as const,
      entries: dayEntries,
    };
  });
  const presentSessions = entries.filter(({ status }) => status === "present").length;
  const absentSessions = entries.length - presentSessions;

  return {
    courses,
    entries,
    days,
    isDemo: isDemo && entries.some(({ notes }) => notes.startsWith("Demo attendance record")),
    summary: {
      workingDays: days.length,
      presentDays: days.filter(({ status }) => status === "present").length,
      absentDays: days.filter(({ status }) => status === "absent").length,
      mixedDays: days.filter(({ status }) => status === "mixed").length,
      markedSessions: entries.length,
      presentSessions,
      absentSessions,
      attendancePercentage: entries.length
        ? Math.round((presentSessions / entries.length) * 100)
        : null,
    },
  };
}
