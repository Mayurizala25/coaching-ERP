import type { ReactNode } from "react";

export default function TeacherModuleIcon({ slug }: { slug: string }) {
  let shape: ReactNode;
  switch (slug) {
    case "dashboard":
      shape = (
        <>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </>
      );
      break;
    case "my-batches":
      shape = (
        <>
          <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
          <path d="m3 12 9 4.5 9-4.5M3 16.5l9 4.5 9-4.5" />
        </>
      );
      break;
    case "my-students":
      shape = (
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z" />
          <path d="M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.5V20h-3" />
        </>
      );
      break;
    case "my-timetable":
      shape = (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17h2" />
        </>
      );
      break;
    case "my-courses":
    case "my-courses-materials":
      shape = (
        <>
          <path d="m2.5 9 9.5-5 9.5 5-9.5 5-9.5-5Z" />
          <path d="M6 11v5c3.5 3 8.5 3 12 0v-5M21.5 9v6" />
        </>
      );
      break;
    case "course-content":
      shape = (
        <>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
          <path d="M4 6h12M8 9h8M8 13h7" />
        </>
      );
      break;
    case "attendance":
      shape = (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 2.5 2.5L16.5 9" />
        </>
      );
      break;
    case "study-materials":
      shape = (
        <>
          <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z" />
          <path d="M3 10h18" />
        </>
      );
      break;
    case "live-classes":
      shape = (
        <>
          <rect x="3" y="5" width="13" height="14" rx="2" />
          <path d="m16 10 5-3v10l-5-3" />
          <path d="m7 9 5 3-5 3V9Z" />
        </>
      );
      break;
    case "assignments":
      shape = (
        <>
          <rect x="5" y="5" width="14" height="16" rx="2" />
          <path d="M9 5V3h6v2M8 11h8M8 15h5" />
        </>
      );
      break;
    case "project-evaluation":
      shape = (
        <>
          <path d="M12 3 14.8 8.7 21 9.6l-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
          <path d="m9.5 12.5 1.7 1.7 3.5-3.5" />
        </>
      );
      break;
    case "tests-exams":
      shape = (
        <>
          <path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M14 3v5h5M8 12h7M8 16h7" />
        </>
      );
      break;
    case "results-performance":
      shape = (
        <>
          <path d="M4 20V11M10 20V4M16 20v-7M22 20H2" />
          <path d="m4 8 6-3 6 5 5-6" />
        </>
      );
      break;
    case "doubt-management":
      shape = (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9a2.6 2.6 0 1 1 4.7 1.5c-1.1 1.3-2.2 1.6-2.2 3.5M12 17.5h.01" />
        </>
      );
      break;
    case "announcements":
      shape = (
        <>
          <path d="M3 10v4h4l10 5V5L7 10H3Z" />
          <path d="m7 14 2 6h4l-2.5-4.5M20 9l2-1M20 15l2 1" />
        </>
      );
      break;
    case "notifications":
      shape = (
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
      );
      break;
    case "my-profile":
      shape = (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
          <circle cx="12" cy="12" r="10" />
        </>
      );
      break;
    default:
      shape = <circle cx="12" cy="12" r="8" />;
  }

  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {shape}
    </svg>
  );
}
