export type StudentNavigationItem = {
  id:
    | "dashboard"
    | "courses"
    | "batches"
    | "attendance"
    | "classes"
    | "timetable"
    | "liveClasses"
    | "assignments"
    | "exams"
    | "tests"
    | "results"
    | "fees"
    | "announcements"
    | "resources"
    | "notifications"
    | "profile";
  label: string;
  mark: string;
  icon: StudentNavigationIconName;
  href: string;
};

export type StudentNavigationIconName =
  | "dashboard"
  | "courses"
  | "attendance"
  | "classes"
  | "timetable"
  | "assignments"
  | "exams"
  | "results"
  | "fees"
  | "announcements"
  | "resources"
  | "profile"
  | "notifications"
  | "information"
  | "school";

const STUDENT_NAVIGATION: StudentNavigationItem[] = [
  { id: "dashboard", label: "Dashboard", mark: "D", icon: "dashboard", href: "/student/dashboard#dashboard" },
  { id: "courses", label: "My Courses", mark: "C", icon: "courses", href: "/student/my-courses" },
  { id: "batches", label: "My Batches", mark: "B", icon: "courses", href: "/student/my-batches" },
  { id: "attendance", label: "Attendance", mark: "A", icon: "attendance", href: "/student/my-attendance" },
  { id: "classes", label: "Upcoming classes", mark: "T", icon: "classes", href: "/student/dashboard#classes" },
  { id: "timetable", label: "My Timetable", mark: "M", icon: "timetable", href: "/student/my-timetable" },
  { id: "assignments", label: "Assignments", mark: "W", icon: "assignments", href: "/student/homework-assignments" },
  { id: "liveClasses", label: "Live Classes", mark: "L", icon: "classes", href: "/student/live-classes" },
  { id: "exams", label: "Exams", mark: "E", icon: "exams", href: "/student/dashboard#exams" },
  { id: "tests", label: "Tests & Exams", mark: "T", icon: "exams", href: "/student/tests-exams" },
  { id: "results", label: "Test Results", mark: "R", icon: "results", href: "/student/my-results" },
  { id: "fees", label: "Fees & Receipts", mark: "₹", icon: "fees", href: "/student/fees-receipts" },
  { id: "announcements", label: "Announcements", mark: "N", icon: "announcements", href: "/student/dashboard#announcements" },
  { id: "resources", label: "Notes & Downloads", mark: "F", icon: "resources", href: "/student/study-materials" },
  { id: "notifications", label: "Notifications", mark: "N", icon: "notifications", href: "/student/notifications" },
  { id: "profile", label: "My Profile", mark: "P", icon: "profile", href: "/student/my-profile" },
];

export function getStudentNavigation(onDashboard = false) {
  return STUDENT_NAVIGATION.map((item) => ({
    ...item,
    href:
      onDashboard && item.href.startsWith("/student/dashboard#")
        ? item.href.slice("/student/dashboard".length)
        : item.href,
  }));
}
