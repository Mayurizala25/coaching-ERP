import type {
  AdminDataService,
  AttendanceSession,
  BatchRecord,
  CourseRecord,
  ExamRecord,
  KeyValueStorage,
  StudentRecord,
} from "./admin-data";
import {
  ensureStudentDashboardDemoData,
  type StudentDashboardDemoData,
} from "./student-dashboard-demo";

export interface StudentDashboardCourse {
  course: CourseRecord;
  batches: BatchRecord[];
}

export interface StudentDashboardClass {
  session: AttendanceSession;
  courseName: string;
  batchName: string;
}

export interface StudentDashboardExam {
  exam: Pick<
    ExamRecord,
    "id" | "name" | "courseId" | "batchId" | "examDate" | "startTime"
  >;
  courseName: string;
  batchName: string;
  isDemo: boolean;
}

export interface StudentUpcomingExamFilters {
  search?: string;
  courseId?: string;
}

export function filterStudentUpcomingExams(
  exams: StudentDashboardExam[],
  filters: StudentUpcomingExamFilters = {},
) {
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return exams.filter(({ exam, courseName, batchName }) => {
    const matchesCourse = !filters.courseId || exam.courseId === filters.courseId;
    const searchable = [exam.name, courseName, batchName]
      .join(" ")
      .toLocaleLowerCase();
    return matchesCourse && searchable.includes(query);
  });
}

export interface StudentDashboardAssignment {
  id: string;
  title: string;
  courseName: string;
  batchName: string;
  dueDate: string;
  isDemo: boolean;
}

export interface StudentAssignmentFilters {
  search?: string;
  courseName?: string;
  batchName?: string;
  dueDate?: string;
}

export function filterStudentAssignments(
  assignments: StudentDashboardAssignment[],
  filters: StudentAssignmentFilters = {},
) {
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return assignments
    .filter((assignment) => {
      const searchable = [
        assignment.title,
        assignment.courseName,
        assignment.batchName,
      ]
        .join(" ")
        .toLocaleLowerCase();
      return (
        (!filters.courseName || assignment.courseName === filters.courseName) &&
        (!filters.batchName || assignment.batchName === filters.batchName) &&
        (!filters.dueDate || assignment.dueDate === filters.dueDate) &&
        searchable.includes(query)
      );
    })
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
}

export interface StudentDashboardAnnouncement {
  id: string;
  title: string;
  message: string;
  courseName: string;
  batchName: string;
  publishedAt: string;
  isDemo: boolean;
}

export interface StudentDashboardData {
  student: StudentRecord;
  courses: StudentDashboardCourse[];
  attendance: {
    presentCount: number;
    absentCount: number;
    markedCount: number;
    presentPercentage: number | null;
    isDemo: boolean;
  };
  upcomingClasses: StudentDashboardClass[];
  upcomingExams: StudentDashboardExam[];
  assignments: StudentDashboardAssignment[];
  announcements: StudentDashboardAnnouncement[];
}

export interface StudentCourseFilters {
  search?: string;
  category?: string;
}

export function filterStudentCourses(
  courses: StudentDashboardCourse[],
  filters: StudentCourseFilters = {},
): StudentDashboardCourse[] {
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";

  return courses.filter(({ course, batches }) => {
    const matchesCategory =
      !filters.category || course.category === filters.category;
    const searchable = [
      course.name,
      course.code,
      course.category,
      ...batches.flatMap((batch) => [batch.name, batch.code]),
    ]
      .join(" ")
      .toLocaleLowerCase();
    return matchesCategory && searchable.includes(query);
  });
}

export interface StudentProfileEnrollment {
  batch: Pick<BatchRecord, "id" | "name" | "code" | "startDate" | "endDate">;
  course: Pick<CourseRecord, "id" | "name" | "code">;
}

export interface StudentProfileData {
  student: Pick<
    StudentRecord,
    | "displayName"
    | "email"
    | "phone"
    | "guardianName"
    | "guardianEmail"
    | "guardianPhone"
    | "guardians"
    | "dateOfBirth"
    | "gender"
    | "bloodGroup"
    | "address"
    | "photoDataUrl"
    | "admissionNumber"
    | "currentSchool"
    | "currentClass"
    | "medium"
    | "academicStream"
    | "primaryCourseId"
    | "city"
    | "state"
    | "pincode"
    | "educationBoard"
    | "joinDate"
    | "accountState"
    | "createdAt"
  >;
  primaryCourse: Pick<CourseRecord, "id" | "name" | "code"> | null;
  enrollments: StudentProfileEnrollment[];
}

export function buildStudentProfileData(
  service: AdminDataService,
  studentId: string,
): StudentProfileData {
  const record = service.students.get(studentId);
  if (record.accountState !== "active") {
    throw new Error("The Student account is not active.");
  }

  const batches = service.batches.list();
  const enrollments = service.enrollments
    .list()
    .filter((enrollment) => enrollment.studentId === studentId)
    .map(({ batchId }) => {
      const batch = batches.find((item) => item.id === batchId);
      if (!batch) {
        throw new Error("A Student enrollment references an unavailable Batch.");
      }
      const course = service.courses.get(batch.courseId);
      return {
        batch: {
          id: batch.id,
          name: batch.name,
          code: batch.code,
          startDate: batch.startDate,
          endDate: batch.endDate,
        },
        course: {
          id: course.id,
          name: course.name,
          code: course.code,
        },
      };
    })
    .sort((left, right) =>
      left.course.name.localeCompare(right.course.name) ||
      left.batch.name.localeCompare(right.batch.name),
    );

  const student: StudentProfileData["student"] = {
    displayName: record.displayName,
    email: record.email,
    phone: record.phone,
    guardianName: record.guardianName,
    guardianEmail: record.guardianEmail,
    guardianPhone: record.guardianPhone,
    guardians: record.guardians,
    dateOfBirth: record.dateOfBirth,
    gender: record.gender,
    bloodGroup: record.bloodGroup,
    address: record.address,
    photoDataUrl: record.photoDataUrl,
    admissionNumber: record.admissionNumber,
    currentSchool: record.currentSchool,
    currentClass: record.currentClass,
    medium: record.medium,
    academicStream: record.academicStream,
    primaryCourseId: record.primaryCourseId,
    city: record.city,
    state: record.state,
    pincode: record.pincode,
    educationBoard: record.educationBoard,
    joinDate: record.joinDate,
    accountState: record.accountState,
    createdAt: record.createdAt,
  };

  const primaryCourse = record.primaryCourseId
    ? service.courses.list().find(({ id }) => id === record.primaryCourseId)
    : undefined;

  return {
    student,
    primaryCourse: primaryCourse
      ? { id: primaryCourse.id, name: primaryCourse.name, code: primaryCourse.code }
      : null,
    enrollments,
  };
}

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localTimeKey(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

function isUpcoming(date: string, time: string, today: string, now: string) {
  return Boolean(date) && (date > today || (date === today && (!time || time >= now)));
}

function compareSchedule(
  left: { date: string; time: string },
  right: { date: string; time: string },
) {
  return left.date.localeCompare(right.date) || left.time.localeCompare(right.time);
}

export function buildStudentDashboardData(
  service: AdminDataService,
  studentId: string,
  now = new Date(),
  storage?: KeyValueStorage,
): StudentDashboardData {
  const student = service.students.get(studentId);
  if (student.accountState !== "active") {
    throw new Error("The Student account is not active.");
  }

  const enrollments = service.enrollments
    .list()
    .filter((enrollment) => enrollment.studentId === studentId);
  const batches = service.batches.list();
  const enrolledBatches = enrollments
    .map((enrollment) => batches.find((batch) => batch.id === enrollment.batchId))
    .filter((batch): batch is BatchRecord => Boolean(batch));
  const enrolledBatchIds = new Set(enrolledBatches.map(({ id }) => id));
  const enrolledCoursesById = new Map<string, StudentDashboardCourse>();

  for (const batch of enrolledBatches) {
    const course = service.courses.get(batch.courseId);
    const existing = enrolledCoursesById.get(course.id);
    if (existing) {
      existing.batches.push(batch);
    } else {
      enrolledCoursesById.set(course.id, { course, batches: [batch] });
    }
  }

  const courses = [...enrolledCoursesById.values()]
    .map((item) => ({
      ...item,
      batches: [...item.batches].sort((left, right) =>
        left.name.localeCompare(right.name),
      ),
    }))
    .sort((left, right) => left.course.name.localeCompare(right.course.name));
  const courseNames = new Map(
    courses.map(({ course }) => [course.id, course.name]),
  );
  const batchNames = new Map(
    enrolledBatches.map(({ id, name }) => [id, name]),
  );

  const sessions = service.attendanceSessions
    .list()
    .filter((session) => enrolledBatchIds.has(session.batchId));
  const sessionIds = new Set(sessions.map(({ id }) => id));
  const attendanceRecords = service.attendanceRecords
    .list()
    .filter(
      (record) =>
        record.studentId === studentId && sessionIds.has(record.sessionId),
    );
  const recordedPresentCount = attendanceRecords.filter(
    ({ status }) => status === "present",
  ).length;
  const recordedAbsentCount = attendanceRecords.filter(
    ({ status }) => status === "absent",
  ).length;
  const today = localDateKey(now);
  const currentTime = localTimeKey(now);

  const upcomingClasses = sessions
    .filter((session) =>
      isUpcoming(session.date, session.startTime, today, currentTime),
    )
    .map((session) => {
      const batch = enrolledBatches.find(({ id }) => id === session.batchId);
      return {
        session,
        courseName: batch ? (courseNames.get(batch.courseId) ?? "") : "",
        batchName: batchNames.get(session.batchId) ?? "",
      };
    })
    .sort((left, right) =>
      compareSchedule(
        { date: left.session.date, time: left.session.startTime },
        { date: right.session.date, time: right.session.startTime },
      ),
    );

  const recordedUpcomingExams = service.exams
    .list()
    .filter((exam) => {
      const isEnrolledBatchExam =
        exam.batchId !== null &&
        enrolledBatchIds.has(exam.batchId) &&
        enrolledBatches.some(
          (batch) =>
            batch.id === exam.batchId && batch.courseId === exam.courseId,
        );
      const isEnrolledCourseExam =
        exam.batchId === null && courseNames.has(exam.courseId);
      return (
        (isEnrolledBatchExam || isEnrolledCourseExam) &&
        isUpcoming(exam.examDate, exam.startTime, today, currentTime)
      );
    })
    .map((exam) => ({
      exam,
      courseName: courseNames.get(exam.courseId) ?? "",
      batchName: exam.batchId ? (batchNames.get(exam.batchId) ?? "") : "",
      isDemo: false,
    }))
    .sort((left, right) =>
      compareSchedule(
        { date: left.exam.examDate, time: left.exam.startTime },
        { date: right.exam.examDate, time: right.exam.startTime },
      ),
    );

  const demoData: StudentDashboardDemoData = storage
    ? ensureStudentDashboardDemoData({
        student,
        studentId,
        enrolledBatches,
        hasUpcomingExams: recordedUpcomingExams.length > 0,
        now,
        storage,
      })
    : {
        attendance: [],
        exams: [],
        assignments: [],
        announcements: [],
      };
  const presentCount = recordedPresentCount;
  const absentCount = recordedAbsentCount;
  const markedCount = presentCount + absentCount;
  const upcomingExams = [
    ...recordedUpcomingExams,
    ...(recordedUpcomingExams.length === 0
      ? demoData.exams
          .filter(
            ({ studentId: recordStudentId, batchId, courseId, examDate, startTime }) =>
              recordStudentId === studentId &&
              enrolledBatchIds.has(batchId) &&
              enrolledBatches.some(
                (batch) => batch.id === batchId && batch.courseId === courseId,
              ) &&
              isUpcoming(examDate, startTime, today, currentTime),
          )
          .map((exam) => ({
            exam: {
              id: exam.id,
              name: exam.name,
              courseId: exam.courseId,
              batchId: exam.batchId,
              examDate: exam.examDate,
              startTime: exam.startTime,
            },
            courseName: courseNames.get(exam.courseId) ?? "",
            batchName: batchNames.get(exam.batchId) ?? "",
            isDemo: true,
          }))
      : []),
  ].sort((left, right) =>
    compareSchedule(
      { date: left.exam.examDate, time: left.exam.startTime },
      { date: right.exam.examDate, time: right.exam.startTime },
    ),
  );
  const assignments = demoData.assignments
    .filter(
      ({ studentId: recordStudentId, batchId, courseId }) =>
        recordStudentId === studentId &&
        enrolledBatchIds.has(batchId) &&
        enrolledBatches.some(
          (batch) => batch.id === batchId && batch.courseId === courseId,
        ),
    )
    .map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      dueDate: assignment.dueDate,
      courseName: courseNames.get(assignment.courseId) ?? "",
      batchName: batchNames.get(assignment.batchId) ?? "",
      isDemo: true,
    }));
  const announcements = demoData.announcements
    .filter(
      ({ studentId: recordStudentId, batchId, courseId }) =>
        recordStudentId === studentId &&
        enrolledBatchIds.has(batchId) &&
        enrolledBatches.some(
          (batch) => batch.id === batchId && batch.courseId === courseId,
        ),
    )
    .map((announcement) => ({
      id: announcement.id,
      title: announcement.title,
      message: announcement.message,
      publishedAt: announcement.publishedAt,
      courseName: courseNames.get(announcement.courseId) ?? "",
      batchName: batchNames.get(announcement.batchId) ?? "",
      isDemo: true,
    }));

  return {
    student,
    courses,
    attendance: {
      presentCount,
      absentCount,
      markedCount,
      presentPercentage: markedCount
        ? Math.round((presentCount / markedCount) * 100)
        : null,
      isDemo: false,
    },
    upcomingClasses,
    upcomingExams,
    assignments,
    announcements,
  };
}
