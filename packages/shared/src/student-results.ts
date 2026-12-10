import {
  DEMO_STUDENT_ADMISSION_NUMBER,
  DEMO_STUDENT_BATCH_CODE,
  type AdminDataService,
} from "./admin-data";
import { buildStudentDashboardData } from "./student-dashboard";

export interface StudentResultSubjectMark {
  subject: string;
  marks: number;
  maxMarks: number;
}

export interface StudentTestResult {
  id: string;
  name: string;
  date: string;
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
  subjects: StudentResultSubjectMark[];
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  isPublished: true;
  isDemo: boolean;
}

const DEMO_RESULTS = [
  {
    id: "demo-result-algebra-september",
    name: "Algebra and Number Systems Test",
    date: "2026-09-10",
    subjects: [
      { subject: "Algebra", marks: 22, maxMarks: 25 },
      { subject: "Geometry", marks: 20, maxMarks: 25 },
      { subject: "Number Systems", marks: 23, maxMarks: 25 },
    ],
  },
  {
    id: "demo-result-mathematics-october",
    name: "Mathematics Monthly Test",
    date: "2026-10-08",
    subjects: [
      { subject: "Algebra", marks: 20, maxMarks: 25 },
      { subject: "Geometry", marks: 22, maxMarks: 25 },
      { subject: "Number Systems", marks: 21, maxMarks: 25 },
    ],
  },
  {
    id: "demo-result-mathematics-november",
    name: "Mathematics Revision Test",
    date: "2026-11-12",
    subjects: [
      { subject: "Algebra", marks: 24, maxMarks: 25 },
      { subject: "Geometry", marks: 23, maxMarks: 25 },
      { subject: "Number Systems", marks: 22, maxMarks: 25 },
    ],
  },
] as const;

export function buildStudentResults(
  service: AdminDataService,
  studentId: string,
): StudentTestResult[] {
  const dashboard = buildStudentDashboardData(service, studentId);
  const demoResults =
    dashboard.student.admissionNumber === DEMO_STUDENT_ADMISSION_NUMBER
      ? (() => {
          const course = dashboard.courses.find(
            ({ course: item }) => item.name === "Mathematics",
          );
          const teacherBatchIds = new Set(
            service.teacherBatchAssignments.list().map(({ batchId }) => batchId),
          );
          const batch = course?.batches.find(
            ({ id, code }) =>
              !teacherBatchIds.has(id) &&
              (code === DEMO_STUDENT_BATCH_CODE ||
                code.startsWith(`${DEMO_STUDENT_BATCH_CODE}-`)),
          );
          if (!course || !batch) return [];
          return DEMO_RESULTS.map((result) => {
            const totalMarks = result.subjects.reduce(
              (total, subject) => total + subject.marks,
              0,
            );
            const maxMarks = result.subjects.reduce(
              (total, subject) => total + subject.maxMarks,
              0,
            );
            return {
              ...result,
              courseId: course.course.id,
              courseName: course.course.name,
              batchId: batch.id,
              batchName: batch.name,
              subjects: result.subjects.map((subject) => ({ ...subject })),
              totalMarks,
              maxMarks,
              percentage: Math.round((totalMarks / maxMarks) * 1000) / 10,
              isPublished: true as const,
              isDemo: true,
            };
          });
        })()
      : [];

  const publishedResults = service.examResults
    .listPublishedForStudent(studentId)
    .flatMap((result) => {
      const exam = service.exams.get(result.examId);
      if (!exam.batchId || exam.totalMarks <= 0) return [];
      const batch = service.batches.get(exam.batchId);
      const course = service.courses.get(batch.courseId);
      return [
        {
          id: result.id,
          name: exam.name || service.examTypes.get(exam.examTypeId).name,
          date: exam.examDate,
          courseId: course.id,
          courseName: course.name,
          batchId: batch.id,
          batchName: batch.name,
          subjects: [],
          totalMarks: result.marksObtained,
          maxMarks: exam.totalMarks,
          percentage:
            Math.round((result.marksObtained / exam.totalMarks) * 1000) / 10,
          isPublished: true as const,
          isDemo: false,
        },
      ];
    });

  return [...demoResults, ...publishedResults].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}
