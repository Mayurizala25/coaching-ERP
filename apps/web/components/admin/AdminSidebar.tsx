import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "./admin.module.css";

type IconName =
  | "dashboard"
  | "inquiries"
  | "students"
  | "teachers"
  | "batches"
  | "courses"
  | "academic"
  | "exams"
  | "results"
  | "examTypes"
  | "templates";

const navigationGroups: Array<{
  label: string;
  items: Array<{ label: string; href: string; icon: IconName }>;
}> = [
  {
    label: "Main",
    items: [
      { label: "Dashboard", href: "/admin", icon: "dashboard" },
      { label: "Enquiries", href: "/admin/inquiries", icon: "inquiries" },
      { label: "Students", href: "/admin/students", icon: "students" },
      { label: "Teachers", href: "/admin/teachers", icon: "teachers" },
      { label: "Batches", href: "/admin/batches", icon: "batches" },
      { label: "Courses", href: "/admin/courses", icon: "courses" },
    ],
  },
  {
    label: "Academic",
    items: [
      {
        label: "Attendance",
        href: "/admin/attendance",
        icon: "academic",
      },
      { label: "Exams", href: "/admin/exams", icon: "exams" },
      { label: "Results", href: "/admin/results", icon: "results" },
      { label: "Exam Types", href: "/admin/exam-types", icon: "examTypes" },
    ],
  },
  {
    label: "Communication",
    items: [
      { label: "Message Templates", href: "/admin/notifications", icon: "templates" },
    ],
  },
];

const iconPaths: Record<IconName, string> = {
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  inquiries: "M4 5h16v12H8l-4 3V5ZM8 9h8M8 13h5",
  students:
    "M16 20v-1.5a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3V20M9.5 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM17 11a3 3 0 1 0 0-6",
  teachers:
    "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20a8 8 0 0 1 16 0M17 8h4M19 6v4",
  batches: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  courses: "M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22V5.5ZM4 6h16M8 10h8M8 14h6",
  academic:
    "M4 4h16v17H4zM8 2v4M16 2v4M4 9h16M8 13h3M8 17h3",
  exams: "M6 3h9l4 4v14H6zM15 3v5h5M9 12h7M9 16h7",
  results: "M5 19V5m0 14h15M9 15l3-4 3 2 4-6",
  examTypes: "M20 13 12 21H4V13l8-8 8 8ZM8 9h.01",
  templates: "M4 5h16M4 12h16M4 19h16M7 5v0M7 12v0M7 19v0",
};

interface AdminSidebarProps {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onNavigate: () => void;
}

function NavigationIcon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      className={styles.navigationIcon}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d={iconPaths[name]}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export default function AdminSidebar({
  isCollapsed,
  isMobileOpen,
  onNavigate,
}: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Admin sidebar"
      className={styles.sidebar}
      data-collapsed={isCollapsed}
      data-open={isMobileOpen}
      id="admin-navigation"
    >
      <Link aria-label="Coaching ERP home" className={styles.brand} href="/admin">
        <span aria-hidden="true" className={styles.brandMark}>
          <svg fill="none" viewBox="0 0 24 24">
            <path
              d="M3.5 6A4 4 0 0 1 7.5 2H21v17H7.5a4 4 0 0 0-4 4V6Z"
              stroke="currentColor"
              strokeLinejoin="round"
              strokeWidth="1.7"
            />
            <path
              d="M3.5 6A4 4 0 0 1 7.5 10H21M8 6h8m-8 4h8"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </svg>
        </span>
        <span className={styles.brandDetails}>
          <strong className={styles.brandName}>Coaching ERP</strong>
          <span className={styles.brandCaption}>Admin workspace</span>
        </span>
      </Link>

      <nav aria-label="Admin navigation" className={styles.navigation}>
        {navigationGroups.map((group) => (
          <div className={styles.navigationGroup} key={group.label}>
            <p className={styles.navigationCaption}>{group.label}</p>
            {group.items.map((item) => (
              <Link
                aria-current={
                  item.href === "/admin"
                    ? pathname === "/admin"
                      ? "page"
                      : undefined
                    : pathname === item.href || pathname.startsWith(`${item.href}/`)
                      ? "page"
                      : undefined
                }
                className={styles.navigationLink}
                href={item.href}
                key={item.href}
                onClick={onNavigate}
                prefetch={false}
                title={item.label}
              >
                <NavigationIcon name={item.icon} />
                <span className={styles.navigationLabel}>{item.label}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className={styles.sidebarFooter}>
        <span aria-hidden="true" className={styles.accountAvatar}>
          A
        </span>
        <span className={styles.accountDetails}>
          <strong>Admin</strong>
          <span>Administrator access</span>
        </span>
      </div>
    </aside>
  );
}
