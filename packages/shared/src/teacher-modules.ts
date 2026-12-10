export type TeacherAccess = "allowed" | "limited" | "blocked";

export interface TeacherModule {
  slug: string;
  label: string;
  description: string;
  access: TeacherAccess;
  accessNote?: string;
}

// These are the only Teacher workspace pages enabled in the local web portal.
export const TEACHER_MODULES: TeacherModule[] = [
  {
    slug: "dashboard",
    label: "Dashboard",
    description: "Today’s classes, pending attendance, and upcoming tasks.",
    access: "allowed",
  },
  {
    slug: "my-timetable",
    label: "My Timetable",
    description: "Review assigned sessions and class details.",
    access: "allowed",
  },
  {
    slug: "my-batches",
    label: "My Batches",
    description: "View batches assigned to your teacher account.",
    access: "allowed",
  },
  {
    slug: "my-students",
    label: "My Students",
    description: "View the roster for your assigned batches.",
    access: "allowed",
  },
  {
    slug: "attendance",
    label: "Attendance",
    description: "Mark attendance for sessions in your assigned batches.",
    access: "allowed",
  },
  {
    slug: "my-courses-materials",
    label: "My Courses & Materials",
    description: "View assigned courses, syllabus, notes, and study resources.",
    access: "allowed",
  },
  {
    slug: "assignments",
    label: "Assignments",
    description: "Publish homework and review student submissions.",
    access: "allowed",
  },
  {
    slug: "live-classes",
    label: "Live Classes",
    description: "Review class schedules and joining links.",
    access: "allowed",
  },
  {
    slug: "doubt-management",
    label: "Doubts & Messages",
    description: "Doubt management is unavailable until Teacher access is approved.",
    access: "blocked",
    accessNote:
      "Doubt records, student messages, replies, and actions are not available under current Teacher permissions.",
  },
  {
    slug: "my-profile",
    label: "My Profile",
    description: "View and manage your teacher profile.",
    access: "allowed",
  },
];

export function getTeacherModule(slug: string) {
  return TEACHER_MODULES.find((module) => module.slug === slug);
}
