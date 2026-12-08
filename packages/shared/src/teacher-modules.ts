export type TeacherAccess = "allowed" | "limited" | "blocked";

export interface TeacherModule {
  slug: string;
  label: string;
  description: string;
  access: TeacherAccess;
  accessNote?: string;
}

export const TEACHER_MODULES: TeacherModule[] = [
  {
    slug: "dashboard",
    label: "Dashboard",
    description: "Your teaching workspace, priorities, and latest activity.",
    access: "allowed",
  },
  {
    slug: "my-batches",
    label: "My Batches",
    description: "Batches assigned to your teacher account.",
    access: "allowed",
  },
  {
    slug: "my-students",
    label: "My Students",
    description: "An assigned-batch roster with personal fields hidden.",
    access: "limited",
    accessNote: "Student names and personal fields are withheld pending approval.",
  },
  {
    slug: "my-timetable",
    label: "My Timetable",
    description: "Session details for your assigned batches.",
    access: "allowed",
  },
  {
    slug: "my-courses",
    label: "My Courses",
    description: "Courses linked to your assigned batches.",
    access: "allowed",
  },
  {
    slug: "course-content",
    label: "Notes & Course Content",
    description: "Published lesson and notes metadata for assigned courses.",
    access: "limited",
    accessNote: "Lesson content and drafts remain approval-gated.",
  },
  {
    slug: "attendance",
    label: "Attendance",
    description: "Review and mark attendance for existing assigned-batch sessions.",
    access: "allowed",
  },
  {
    slug: "study-materials",
    label: "Study Materials",
    description: "Resource metadata for your assigned batches.",
    access: "limited",
    accessNote: "Private file access and downloads are not approved.",
  },
  {
    slug: "live-classes",
    label: "Live Classes",
    description: "Schedule session details and external joining links.",
    access: "allowed",
  },
  {
    slug: "assignments",
    label: "Assignments",
    description: "Assignment metadata for your assigned batches.",
    access: "limited",
    accessNote: "Submission content and grading details are withheld.",
  },
  {
    slug: "project-evaluation",
    label: "Project Evaluation",
    description: "Project metadata for your assigned batches.",
    access: "limited",
    accessNote: "Submitted evidence, scores, and rubrics are withheld.",
  },
  {
    slug: "tests-exams",
    label: "Tests & Exams",
    description: "Scheduled exam metadata for your assigned batches.",
    access: "allowed",
  },
  {
    slug: "fees-receipts",
    label: "Fees & Receipts",
    description: "Student fee and payment data are restricted.",
    access: "blocked",
    accessNote: "Teacher access to fees and receipts has not been approved.",
  },
  {
    slug: "results-performance",
    label: "Results & Performance",
    description: "Student results and performance data are restricted under D6-01.",
    access: "blocked",
    accessNote: "Teacher access to results and performance data has not been approved.",
  },
  {
    slug: "doubt-management",
    label: "Doubt Management",
    description: "Doubt records and student messages are restricted under D6-01.",
    access: "blocked",
    accessNote: "Doubt records, student messages, replies, and actions are unavailable pending approval.",
  },
  {
    slug: "announcements",
    label: "Announcements",
    description: "Announcement records and content are restricted under D6-01.",
    access: "blocked",
    accessNote: "Announcement records, audiences, content, publishing, and actions are unavailable pending approval.",
  },
  {
    slug: "notifications",
    label: "Notifications",
    description: "Only your own safe notification envelope may be shown.",
    access: "limited",
    accessNote: "Restricted payload details and other users' data are unavailable; mark-read and other actions are disabled.",
  },
  {
    slug: "my-profile",
    label: "My Profile",
    description: "Only your own display name is available.",
    access: "limited",
    accessNote: "Role, account state, sensitive fields, and self-edit actions are unavailable under the current permission baseline.",
  },
];

export function getTeacherModule(slug: string) {
  return TEACHER_MODULES.find((module) => module.slug === slug);
}
