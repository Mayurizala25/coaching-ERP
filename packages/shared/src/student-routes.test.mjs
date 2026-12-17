import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createAdminDataService,
  ensureDemoStudentData,
  DEMO_STUDENT_ADMISSION_NUMBER,
} from "./admin-data.ts";
import {
  buildStudentFees,
} from "./student-fees.ts";
import {
  buildStudentDashboardData,
  buildStudentProfileData,
  filterStudentAssignments,
  filterStudentUpcomingExams,
} from "./student-dashboard.ts";
import {
  buildStudentLiveClasses,
  createTeacherLiveClass,
  filterStudentLiveClasses,
} from "./teacher-data.ts";
import {
  buildStudentTimetableData,
  filterStudentTimetable,
  STUDENT_TIMETABLE_STORAGE_KEY,
} from "./student-timetable.ts";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("fresh Student demo login seed uses valid academic data and preserves real students", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const realStudentsBefore = service.students
    .list()
    .filter(({ admissionNumber }) => admissionNumber !== DEMO_STUDENT_ADMISSION_NUMBER);
  const realEnrollmentsBefore = service.enrollments
    .list()
    .filter(({ studentId }) => realStudentsBefore.some(({ id }) => id === studentId));

  const { student, course, batch } = ensureDemoStudentData(service);

  assert.equal(student.admissionNumber, DEMO_STUDENT_ADMISSION_NUMBER);
  assert.ok(service.courses.list().some(({ id }) => id === course.id));
  assert.equal(batch.courseId, course.id);
  assert.ok(service.enrollments.list().some(
    ({ studentId, batchId }) => studentId === student.id && batchId === batch.id,
  ));
  assert.deepEqual(
    service.students.list().filter(({ admissionNumber }) => admissionNumber !== DEMO_STUDENT_ADMISSION_NUMBER),
    realStudentsBefore,
  );
  assert.deepEqual(
    service.enrollments.list().filter(
      ({ studentId }) => realStudentsBefore.some(({ id }) => id === studentId),
    ),
    realEnrollmentsBefore,
  );
});

test("Student timetable can hide demo rows without writing or discarding stored data", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const { student, batch } = ensureDemoStudentData(service);
  const enrollment = service.enrollments.list().find(
    ({ studentId, batchId }) =>
      studentId === student.id && batchId === batch.id,
  );
  assert.ok(enrollment);

  const withDemo = buildStudentTimetableData(
    service,
    student.id,
    storage,
    new Date(2026, 11, 7),
  );
  assert.equal(withDemo.classes.length, 3);
  assert.ok(withDemo.classes.every(({ isDemo }) => isDemo));

  const envelope = JSON.parse(storage.getItem(STUDENT_TIMETABLE_STORAGE_KEY));
  envelope.records.push({
    id: "verified-class-1",
    studentId: student.id,
    batchId: enrollment.batchId,
    date: "2026-12-08",
    startTime: "10:00",
    endTime: "11:00",
    subject: "Recorded class",
    teacherName: "",
    classroom: "",
    onlineUrl: "",
    status: "scheduled",
  });
  storage.setItem(STUDENT_TIMETABLE_STORAGE_KEY, JSON.stringify(envelope));
  const existingData = storage.getItem(STUDENT_TIMETABLE_STORAGE_KEY);

  const withoutDemo = buildStudentTimetableData(
    service,
    student.id,
    storage,
    new Date(2026, 11, 7),
    false,
  );
  assert.deepEqual(
    withoutDemo.classes.map(({ id, isDemo }) => [id, isDemo]),
    [["verified-class-1", false]],
  );
  assert.equal(storage.getItem(STUDENT_TIMETABLE_STORAGE_KEY), existingData);

  const otherStudent = service.students.create({
    displayName: "Other Timetable Test Student",
    accountState: "active",
  });
  service.enrollments.create(otherStudent.id, batch.id);
  assert.deepEqual(
    buildStudentTimetableData(
      service,
      otherStudent.id,
      storage,
      new Date(2026, 11, 7),
      false,
    ).classes,
    [],
  );
});

test("Student timetable and scheduled tests respect course and batch filters", () => {
  const classes = [
    {
      id: "class-1",
      courseId: "course-1",
      batchId: "batch-1",
      date: "2026-12-07",
      subject: "Math",
      batchName: "Morning",
      courseName: "Mathematics",
      teacherName: "",
      classroom: "",
      onlineUrl: "",
    },
    {
      id: "class-2",
      courseId: "course-2",
      batchId: "batch-2",
      date: "2026-12-07",
      subject: "Science",
      batchName: "Evening",
      courseName: "Science",
      teacherName: "",
      classroom: "",
      onlineUrl: "",
    },
  ];
  assert.deepEqual(
    filterStudentTimetable(classes, "2026-12-07", "day", "", {
      courseId: "course-1",
      batchId: "batch-1",
    }).map(({ id }) => id),
    ["class-1"],
  );

  const exams = [
    {
      exam: {
        id: "exam-1",
        name: "Unit test",
        courseId: "course-1",
        batchId: "batch-1",
        examDate: "2026-12-12",
        startTime: "10:00",
      },
      courseName: "Mathematics",
      batchName: "Morning",
      isDemo: false,
    },
    {
      exam: {
        id: "exam-2",
        name: "Science test",
        courseId: "course-2",
        batchId: "batch-2",
        examDate: "2026-12-12",
        startTime: "10:00",
      },
      courseName: "Science",
      batchName: "Evening",
      isDemo: false,
    },
  ];
  assert.deepEqual(
    filterStudentUpcomingExams(exams, {
      courseId: "course-1",
      search: "morning",
    }).map(({ exam }) => exam.id),
    ["exam-1"],
  );
});

test("Student assignments exclude Dashboard-only samples and filter recorded metadata", () => {
  const service = createAdminDataService(createMemoryStorage());
  const { student } = ensureDemoStudentData(service);
  const dashboard = buildStudentDashboardData(service, student.id);
  assert.deepEqual(dashboard.assignments, []);

  const assignments = [
    {
      id: "assignment-1",
      title: "Recorded homework",
      courseName: "Mathematics",
      batchName: "Morning",
      dueDate: "2026-12-10",
      isDemo: false,
    },
    {
      id: "assignment-2",
      title: "Recorded worksheet",
      courseName: "Science",
      batchName: "Evening",
      dueDate: "2026-12-12",
      isDemo: false,
    },
  ];
  assert.deepEqual(
    filterStudentAssignments(assignments, {
      courseName: "Mathematics",
      dueDate: "2026-12-10",
      search: "homework",
    }).map(({ id }) => id),
    ["assignment-1"],
  );
});

test("Student Dashboard and My Batches use only the Student's own recorded data", () => {
  const service = createAdminDataService(createMemoryStorage());
  const { student, batch } = ensureDemoStudentData(service);
  const otherStudent = service.students.create({
    displayName: "Other Dashboard Test Student",
    accountState: "active",
  });
  service.enrollments.create(otherStudent.id, batch.id);
  const session = service.attendanceSessions.create({
    batchId: batch.id,
    date: "2026-12-08",
    startTime: "09:00",
    endTime: "10:00",
    topic: "Recorded class",
  });
  service.attendanceRecords.saveForSession(session.id, [
    { studentId: student.id, status: "present" },
    { studentId: otherStudent.id, status: "absent" },
  ]);

  const dashboard = buildStudentDashboardData(
    service,
    student.id,
    new Date("2026-12-07T08:00:00"),
  );
  assert.equal(dashboard.attendance.presentCount, 1);
  assert.equal(dashboard.attendance.absentCount, 0);
  assert.equal(dashboard.attendance.presentPercentage, 100);
  assert.deepEqual(
    dashboard.upcomingClasses.map(({ session: item }) => item.id),
    [session.id],
  );
  assert.deepEqual(
    buildStudentProfileData(service, student.id).enrollments.map(
      ({ batch: enrolledBatch }) => enrolledBatch.id,
    ),
    [batch.id],
  );
});

test("Student Fees include only own records and issue receipt references for paid fees", () => {
  const service = createAdminDataService(createMemoryStorage());
  const { student } = ensureDemoStudentData(service);
  const otherStudent = service.students.create({
    displayName: "Other Fee Test Student",
    accountState: "active",
  });
  const unpaid = service.fees.create(student.id, {
    description: "Unpaid fee",
    amount: "125.00",
  });
  const paid = service.fees.create(student.id, {
    description: "Paid fee",
    amount: "250.00",
  });
  service.fees.confirmPayment(paid.id);
  service.fees.create(otherStudent.id, {
    description: "Other Student fee",
    amount: "375.00",
  });

  const fees = buildStudentFees(service, student.id);
  assert.deepEqual(
    fees.map(({ id }) => id),
    [unpaid.id, paid.id],
  );
  assert.equal(fees[0].receiptReference, null);
  assert.match(fees[1].receiptReference, /^RCP-/);
  assert.equal(fees[0].netAmount, 125);
  assert.equal(fees[0].paidAmount, 0);
  assert.equal(fees[0].outstandingAmount, 125);
  assert.equal(fees[1].paidAmount, 250);
  assert.equal(fees[1].outstandingAmount, 0);
});

test("Student profile exposes guardian, education, and primary course details", () => {
  const service = createAdminDataService(createMemoryStorage());
  const { student, course } = ensureDemoStudentData(service);
  service.students.update(student.id, {
    medium: "English",
    academicStream: "Science",
    primaryCourseId: course.id,
    guardians: [{
      id: "66666666-6666-4666-8666-666666666666",
      name: "Demo Guardian",
      relation: "Parent",
      phone: "202-555-0199",
      email: "guardian@example.test",
      occupation: "Teacher",
      isPrimaryContact: true,
      canPickup: true,
    }],
  });

  const profile = buildStudentProfileData(service, student.id);
  assert.equal(profile.student.medium, "English");
  assert.equal(profile.student.academicStream, "Science");
  assert.equal(profile.primaryCourse?.id, course.id);
  assert.equal(profile.student.guardians[0].name, "Demo Guardian");
  assert.equal(profile.student.guardians[0].canPickup, true);
});

test("Student Live Classes include only the Student's enrolled Batches", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const teacher = service.teachers.list()[0];
  assert.ok(teacher);
  const course = service.courses.list()[0];
  assert.ok(course);
  const enrolledBatch = service.batches.create({
    name: "Live Class Enrolled Batch",
    courseId: course.id,
  });
  const otherBatch = service.batches.create({
    name: "Live Class Other Batch",
    courseId: course.id,
  });
  service.teacherBatchAssignments.assign(teacher.id, enrolledBatch.id);
  service.teacherBatchAssignments.assign(teacher.id, otherBatch.id);
  const student = service.students.create({
    displayName: "Live Class Test Student",
    accountState: "active",
  });
  service.enrollments.create(student.id, enrolledBatch.id);

  const input = {
    title: "Recorded session",
    date: "2026-12-15",
    startTime: "10:00",
    endTime: "11:00",
    joinUrl: "https://example.test/session",
  };
  const enrolledSession = createTeacherLiveClass(
    service,
    storage,
    teacher.id,
    { ...input, batchId: enrolledBatch.id },
  );
  createTeacherLiveClass(service, storage, teacher.id, {
    ...input,
    title: "Other batch session",
    batchId: otherBatch.id,
    startTime: "12:00",
    endTime: "13:00",
  });

  const classes = buildStudentLiveClasses(service, storage, student.id);
  assert.deepEqual(
    classes.map(({ id, batchId, joinUrl }) => [id, batchId, joinUrl]),
    [[enrolledSession.id, enrolledBatch.id, input.joinUrl]],
  );
  assert.deepEqual(
    filterStudentLiveClasses(classes, {
      date: "2026-12-15",
      startTime: "10:00",
    }).map(({ id }) => id),
    [enrolledSession.id],
  );
});
