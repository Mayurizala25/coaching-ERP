import type { StudentNavigationIconName } from "../../lib/student-navigation";

const iconPaths: Record<StudentNavigationIconName, string> = {
  dashboard:
    "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
  courses:
    "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20",
  attendance:
    "M8 3v4 M16 3v4 M4 9h16 M6 5h12a2 2 0 0 1 2 2v12H4V7a2 2 0 0 1 2-2z M8 14l2.5 2.5L16 11",
  classes: "M12 8v4l3 2 M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0z",
  timetable:
    "M8 3v4 M16 3v4 M4 9h16 M6 5h12a2 2 0 0 1 2 2v12H4V7a2 2 0 0 1 2-2z M8 13h2 M14 13h2 M8 16h2",
  assignments:
    "M9 4h6l1 2h3v14H5V6h3z M9 4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2H9z M8 12h8 M8 16h5",
  exams:
    "M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M14 3v5h5 M9 13h6 M9 17h6",
  results:
    "M4 19V5 M4 19h17 M8 15l4-4 3 2 5-6 M16 7h4v4",
  fees:
    "M4 7h16v13H4z M4 7l2-4h12l2 4 M15 13h5 M15 13a2 2 0 1 0 0 4",
  announcements:
    "M4 11v4h4l9 5V6l-9 5z M8 15l2 6h4l-3-7 M19 10a3 3 0 0 1 0 6",
  resources:
    "M12 3v12 M7 10l5 5 5-5 M5 19v2h14v-2",
  profile:
    "M20 21a8 8 0 0 0-16 0 M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
  notifications:
    "M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  information:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 11v5 M12 8h.01",
  school:
    "M3 9l9-5 9 5-9 5z M6 11v5c3 2 9 2 12 0v-5 M21 9v7",
};

export default function StudentNavigationIcon({
  name,
  size = 17,
}: {
  name: StudentNavigationIconName;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width={size}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}
