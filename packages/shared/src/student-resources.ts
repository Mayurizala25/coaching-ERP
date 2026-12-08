import { DEMO_STUDENT_ADMISSION_NUMBER, type BatchRecord, type CourseRecord } from "./admin-data";

export type StudentResourceType = "PDF notes" | "DPPs" | "Worksheets";

export interface StudentResource {
  id: string;
  name: string;
  type: StudentResourceType;
  courseId: string;
  batchId: string;
  subject: string;
  chapter: string;
  topic: string;
  format: "PDF";
  size: string;
  uploadDate: string;
  webPath: string;
  printHtml: string;
  isDemo: boolean;
}

export interface StudentResourceFilters {
  search?: string;
  type?: StudentResourceType | "";
  courseId?: string;
  batchId?: string;
}

const DEMO_RESOURCES: StudentResource[] = [
  {
    id: "demo-math-algebra-notes",
    name: "Algebra Basics - Notes",
    type: "PDF notes",
    courseId: "",
    batchId: "",
    subject: "Mathematics",
    chapter: "Algebra",
    topic: "Expressions and Linear Equations",
    format: "PDF",
    size: "1.1 KB",
    uploadDate: "2026-12-01",
    webPath: "/demo-resources/algebra-basics-notes.pdf",
    printHtml: "<h1>Algebra Basics</h1><h2>Expressions and Linear Equations</h2><p>A demo PDF for STU-DEMO-001.</p><h3>Key points</h3><ul><li>A variable represents an unknown value.</li><li>Like terms have the same variable and power.</li><li>To solve ax + b = c, undo addition/subtraction, then multiplication/division.</li></ul><h3>Example</h3><p>2x + 6 = 14<br/>2x = 8<br/>x = 4</p>",
    isDemo: true,
  },
  {
    id: "demo-math-quadratic-dpp",
    name: "Quadratic Equations - DPP",
    type: "DPPs",
    courseId: "",
    batchId: "",
    subject: "Mathematics",
    chapter: "Quadratic Equations",
    topic: "Factorisation and Roots",
    format: "PDF",
    size: "0.9 KB",
    uploadDate: "2026-12-02",
    webPath: "/demo-resources/quadratic-equations-dpp.pdf",
    printHtml: "<h1>Quadratic Equations - DPP</h1><h2>Factorisation and Roots</h2><p>A practice set for STU-DEMO-001.</p><ol><li>Solve x^2 - 5x + 6 = 0.</li><li>Factorise x^2 + 7x + 12.</li><li>Find the roots of x^2 - 9 = 0.</li><li>Solve 2x^2 - 8 = 0.</li></ol>",
    isDemo: true,
  },
  {
    id: "demo-math-fractions-worksheet",
    name: "Fractions and Decimals - Worksheet",
    type: "Worksheets",
    courseId: "",
    batchId: "",
    subject: "Mathematics",
    chapter: "Number Systems",
    topic: "Fractions and Decimals",
    format: "PDF",
    size: "0.9 KB",
    uploadDate: "2026-12-03",
    webPath: "/demo-resources/fractions-decimals-worksheet.pdf",
    printHtml: "<h1>Fractions and Decimals - Worksheet</h1><h2>Number Systems</h2><p>A worksheet for STU-DEMO-001.</p><ol><li>Convert 3/4 to a decimal.</li><li>Simplify 18/24.</li><li>Add 1/2 + 2/3.</li><li>Convert 0.625 to a fraction.</li></ol>",
    isDemo: true,
  },
];

export function buildStudentResources(
  student: { admissionNumber: string },
  course: CourseRecord,
  batch: BatchRecord,
): StudentResource[] {
  if (student.admissionNumber !== DEMO_STUDENT_ADMISSION_NUMBER) return [];
  return DEMO_RESOURCES.map((resource) => ({
    ...resource,
    courseId: course.id,
    batchId: batch.id,
  }));
}

export function filterStudentResources(
  resources: readonly StudentResource[],
  filters: StudentResourceFilters = {},
): StudentResource[] {
  const query = filters.search?.trim().toLocaleLowerCase() ?? "";
  return resources.filter((resource) => {
    const searchable = [
      resource.name,
      resource.subject,
      resource.chapter,
      resource.topic,
      resource.type,
    ].join(" ").toLocaleLowerCase();
    return (
      (!filters.type || resource.type === filters.type) &&
      (!filters.courseId || resource.courseId === filters.courseId) &&
      (!filters.batchId || resource.batchId === filters.batchId) &&
      searchable.includes(query)
    );
  });
}
