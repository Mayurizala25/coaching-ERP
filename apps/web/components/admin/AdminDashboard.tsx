"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  ADMIN_DATA_STORAGE_KEY,
  ADMIN_ADMISSION_TREND_ACCOUNT_STATES,
  AdminDataError,
  getAdminAdmissionsTrend,
  getAdminDashboardSummary,
  type AccountState,
  type AttendanceRecord,
  type AttendanceSession,
  type BatchRecord,
  type CourseRecord,
  type FeeRecord,
  type InquiryRecord,
  type StudentRecord,
} from "@coaching-erp/shared";
import {
  ADMIN_DATA_CHANGE_EVENT,
  createBrowserAdminDataService,
} from "../../lib/admin-data";
import styles from "./admin.module.css";

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "Dashboard data could not be loaded.";
}

const quickActions = [
  {
    title: "Add New Student",
    description: "Register a new student",
    icon: "student",
    href: "/admin/students/new",
  },
  {
    title: "Review Attendance",
    description: "View monthly student records",
    icon: "attendance",
    href: "/admin/attendance",
  },
  {
    title: "Create Batch",
    description: "Start a new batch",
    icon: "batch",
    href: "/admin/batches/new",
  },
  {
    title: "Collect Fees",
    description: "Choose a student",
    icon: "payment",
    href: "/admin/students?quickAction=fees",
  },
  {
    title: "Batch Reports",
    description: "Enrollment and capacity",
    icon: "batch",
    href: "/admin/batches?view=report",
  },
] as const;

const admissionStatusStyles: Record<AccountState, string> = {
  active: "trendActive",
  invited: "trendInvited",
  suspended: "trendSuspended",
};

const iconContent = {
  students: (
    <>
      <path d="M16 20v-1.5a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3V20" />
      <circle cx="9.5" cy="8" r="3.5" />
      <path d="M17 11a3 3 0 1 0 0-6M17 15.5a3 3 0 0 1 4 3V20" />
    </>
  ),
  batches: (
    <>
      <path d="M4 5h16v14H4zM8 3v4M16 3v4M4 10h16" />
      <path d="m9 14 2 2 4-4" />
    </>
  ),
  courses: (
    <>
      <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22V5.5ZM4 6h16M8 10h8M8 14h6" />
    </>
  ),
  revenue: (
    <>
      <path d="M12 2v20M17 6.5c0-1.7-2.2-3-5-3S7 4.8 7 6.5 9.2 9.5 12 9.5s5 1.3 5 3-2.2 3-5 3-5 1.3-5 3" />
    </>
  ),
  student: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20v-1.5a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3V20M18 8v6M15 11h6" />
    </>
  ),
  attendance: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  batch: (
    <>
      <path d="m2 8 10-5 10 5-10 5L2 8Z" />
      <path d="M6 10v5c3.5 3 8.5 3 12 0v-5M22 8v7" />
    </>
  ),
  payment: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
} as const;

type DashboardIconName = keyof typeof iconContent;

function DashboardIcon({
  name,
  className,
}: {
  name: DashboardIconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
    >
      <g
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      >
        {iconContent[name]}
      </g>
    </svg>
  );
}

function getGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatRelativeDate(value: string) {
  const difference = Date.parse(value) - Date.now();
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const minutes = Math.round(difference / 60_000);
  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");

  const hours = Math.round(difference / 3_600_000);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");

  const days = Math.round(difference / 86_400_000);
  if (Math.abs(days) < 30) return formatter.format(days, "day");

  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return formatter.format(months, "month");
  return formatter.format(Math.round(months / 12), "year");
}

function getLocalDateKey(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatAdmissionsMonth(
  value: string,
  month: "short" | "long" = "short",
  includeYear = false,
) {
  const [year, monthNumber] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month,
    ...(includeYear ? { year: "numeric" as const } : {}),
  }).format(new Date(year, monthNumber - 1, 1));
}

function sumExactAmounts(amounts: string[]) {
  const decimalPlaces = Math.max(
    0,
    ...amounts.map((amount) => amount.split(".")[1]?.length ?? 0),
  );
  const scale = BigInt(10) ** BigInt(decimalPlaces);
  const total = amounts.reduce((sum, amount) => {
    const [whole, fraction = ""] = amount.split(".");
    return (
      sum +
      BigInt(whole) * scale +
      BigInt(fraction.padEnd(decimalPlaces, "0") || "0")
    );
  }, BigInt(0));
  const whole = (total / scale).toString();
  const fraction = (total % scale)
    .toString()
    .padStart(decimalPlaces, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

export default function AdminDashboard() {
  const [greeting, setGreeting] = useState("Good morning");
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [attendanceSessions, setAttendanceSessions] = useState<
    AttendanceSession[]
  >([]);
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecord[]
  >([]);
  const [feeRecords, setFeeRecords] = useState<FeeRecord[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    setGreeting(getGreeting(new Date().getHours()));
  }, []);

  useEffect(() => {
    function reloadData() {
      try {
        const service = createBrowserAdminDataService();
        const nextStudents = service.students.list();
        const nextBatches = service.batches.list();
        const nextCourses = service.courses.list();
        const nextInquiries = service.inquiries.list();
        const nextAttendanceSessions = service.attendanceSessions.list();
        const nextAttendanceRecords = service.attendanceRecords.list();
        const nextFeeRecords = service.fees.list();
        setStudents(nextStudents);
        setBatches(nextBatches);
        setCourses(nextCourses);
        setInquiries(nextInquiries);
        setAttendanceSessions(nextAttendanceSessions);
        setAttendanceRecords(nextAttendanceRecords);
        setFeeRecords(nextFeeRecords);
        setDataError("");
      } catch (error) {
        setDataError(getErrorMessage(error));
      } finally {
        setIsDataLoading(false);
      }
    }

    function handleStorageChange(event: StorageEvent) {
      if (event.key === ADMIN_DATA_STORAGE_KEY || event.key === null) {
        reloadData();
      }
    }

    reloadData();
    window.addEventListener(ADMIN_DATA_CHANGE_EVENT, reloadData);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener(ADMIN_DATA_CHANGE_EVENT, reloadData);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const activeStudents = students.filter(
    (student) => student.accountState === "active",
  ).length;
  const recentInquiries = [...inquiries]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 5);
  const todayKey = getLocalDateKey(new Date());
  const currentMonthKey = todayKey.slice(0, 7);
  const monthRevenue = sumExactAmounts(
    feeRecords
      .filter(
        (fee) =>
          fee.status === "paid" &&
          fee.paidAt !== null &&
          getLocalDateKey(new Date(fee.paidAt)).slice(0, 7) === currentMonthKey,
      )
      .map((fee) => fee.amount),
  );
  const activeBatches = batches.filter(
    (batch) => !batch.endDate || batch.endDate >= todayKey,
  ).length;
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndKey = getLocalDateKey(weekEnd);
  const batchesStartingThisWeek = batches.filter(
    (batch) =>
      batch.startDate >= todayKey && batch.startDate <= weekEndKey,
  ).length;
  const todaysAttendanceSessions = attendanceSessions
    .filter((session) => session.date === todayKey)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  const batchName = (batchId: string) =>
    batches.find((batch) => batch.id === batchId)?.name ?? "Unknown batch";
  const summary = getAdminDashboardSummary({ feeRecords, attendanceRecords });
  const admissionsTrend = getAdminAdmissionsTrend(students);
  const maxMonthlyAdmissions = Math.max(
    1,
    ...admissionsTrend.map((month) => month.total),
  );
  const hasAdmissions = admissionsTrend.some((month) => month.total > 0);

  const kpis: Array<{
    label: string;
    value: string;
    note: string;
    icon: DashboardIconName;
  }> = [
    {
      label: "Total Students",
      value: isDataLoading ? "…" : dataError ? "—" : String(students.length),
      note: dataError ? "Unavailable" : `${activeStudents} active`,
      icon: "students",
    },
    {
      label: "Active Batches",
      value: isDataLoading ? "…" : dataError ? "—" : String(activeBatches),
      note: dataError
        ? "Unavailable"
        : `${batchesStartingThisWeek} starting this week`,
      icon: "batches",
    },
    {
      label: "Academic classes",
      value: isDataLoading ? "…" : dataError ? "—" : String(courses.length),
      note: dataError ? "Unavailable" : "Class offerings",
      icon: "courses",
    },
    {
      label: "This Month Revenue",
      value: isDataLoading ? "…" : dataError ? "—" : `₹${monthRevenue}`,
      note: dataError ? "Unavailable" : "All fees collected",
      icon: "revenue",
    },
  ];

  return (
    <div className={styles.dashboard}>
      <header className={styles.welcome}>
        <h1>
          {greeting}, <span>Admin!</span> <span aria-hidden="true">👋</span>
        </h1>
        <p>Here&apos;s what&apos;s happening with your tuition center today.</p>
      </header>

      {dataError && (
        <p className={styles.dataError} role="alert">
          {dataError}
        </p>
      )}

      <section aria-label="Key metrics" className={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <article className={styles.kpiCard} key={kpi.label}>
            <div className={styles.kpiIcon}>
              <DashboardIcon name={kpi.icon} />
            </div>
            <p>{kpi.label}</p>
            <strong>{kpi.value}</strong>
            <span>{kpi.note}</span>
          </article>
        ))}
      </section>

      <section aria-labelledby="quick-actions-heading" className={styles.quickSection}>
        <h2 id="quick-actions-heading">Quick Actions</h2>
        <div className={styles.quickGrid}>
          {quickActions.map((action) => (
            <Link
              className={styles.quickAction}
              href={action.href}
              key={action.title}
            >
              <span className={styles.quickIcon}>
                <DashboardIcon name={action.icon} />
              </span>
              <span className={styles.quickCopy}>
                <strong>{action.title}</strong>
                <span>{action.description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-label="Fee and attendance summaries"
        className={styles.summaryGrid}
      >
        <article className={styles.summaryCard}>
          <h2>Fee Collection</h2>
          <p>All recorded fee entries</p>
          <div className={styles.summaryValues}>
            {(["paid", "unpaid"] as const).map((status) => {
              const feeSummary = summary.fees[status];
              return (
                <div className={styles.summaryValue} key={status}>
                  <span>{status === "paid" ? "Paid" : "Unpaid"}</span>
                  <strong>
                    {isDataLoading
                      ? "…"
                      : dataError
                        ? "—"
                        : `₹${feeSummary.amount}`}
                  </strong>
                  <small>
                    {isDataLoading
                      ? "Loading"
                      : dataError
                        ? "Unavailable"
                        : `${feeSummary.count} fee ${feeSummary.count === 1 ? "record" : "records"}`}
                  </small>
                </div>
              );
            })}
          </div>
        </article>
        <article className={styles.summaryCard}>
          <h2>Attendance Summary</h2>
          <p>All recorded marks; unmarked sessions are excluded</p>
          <div className={styles.summaryValues}>
            {[
              { label: "Present", count: summary.attendance.presentCount },
              { label: "Absent", count: summary.attendance.absentCount },
            ].map(({ label, count }) => (
              <div className={styles.summaryValue} key={label}>
                <span>{label}</span>
                <strong>
                  {isDataLoading ? "…" : dataError ? "—" : count}
                </strong>
                <small>
                  {isDataLoading
                    ? "Loading"
                    : dataError
                      ? "Unavailable"
                      : `${count === 1 ? "record" : "records"}`}
                </small>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section
        aria-labelledby="admissions-trend-heading"
        className={styles.admissionsCard}
      >
        <div className={styles.admissionsHeading}>
          <div>
            <h2 id="admissions-trend-heading">Admissions Trend</h2>
            <p>
              Recorded Join Dates ·{" "}
              {formatAdmissionsMonth(admissionsTrend[0]?.month ?? "", "short", true)}
              {" – "}
              {formatAdmissionsMonth(
                admissionsTrend[admissionsTrend.length - 1]?.month ?? "",
                "short",
                true,
              )}
            </p>
          </div>
          <span>Grouped by current account state</span>
        </div>
        {isDataLoading ? (
          <p className={styles.panelEmpty} role="status">
            Loading admissions trend…
          </p>
        ) : dataError ? (
          <p className={styles.panelEmpty}>
            Admissions trend is unavailable until dashboard data can be loaded.
          </p>
        ) : hasAdmissions ? (
          <>
            <div aria-label="Current account state legend" className={styles.trendLegend}>
              {ADMIN_ADMISSION_TREND_ACCOUNT_STATES.map((status) => (
                <span className={styles.trendLegendItem} key={status}>
                  <span
                    className={`${styles.trendLegendDot} ${styles[admissionStatusStyles[status]]}`}
                  />
                  {status[0].toUpperCase() + status.slice(1)}
                </span>
              ))}
            </div>
            <div
              aria-label="Monthly recorded admissions, grouped by current account state"
              className={styles.trendViewport}
              role="region"
              tabIndex={0}
            >
              <div className={styles.trendChart}>
                {admissionsTrend.map((month) => (
                  <div
                    aria-label={`${formatAdmissionsMonth(month.month, "long", true)}: ${month.total} recorded admissions; ${ADMIN_ADMISSION_TREND_ACCOUNT_STATES.map((status) => `${status} ${month.statusCounts[status]}`).join(", ")}`}
                    className={styles.trendMonth}
                    key={month.month}
                    role="group"
                  >
                    <span className={styles.trendTotal}>{month.total}</span>
                    <div aria-hidden="true" className={styles.trendBarStack}>
                      {ADMIN_ADMISSION_TREND_ACCOUNT_STATES.map((status) => (
                        <span
                          className={`${styles.trendSegment} ${styles[admissionStatusStyles[status]]}`}
                          key={status}
                          style={{
                            height: `${(month.statusCounts[status] / maxMonthlyAdmissions) * 100}%`,
                          }}
                        />
                      ))}
                    </div>
                    <span className={styles.trendMonthLabel}>
                      {formatAdmissionsMonth(month.month, "short")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <p className={styles.trendNote}>
              Only Students with a valid, explicit Join Date through today are
              counted. Status is current account state; zero means no matching
              stored Student records.
            </p>
          </>
        ) : (
          <p className={styles.panelEmpty}>
            No recorded admissions with a valid Join Date in the last 12 months.
          </p>
        )}
      </section>

      <div className={styles.dashboardPanels}>
        <section
          aria-labelledby="recent-enquiries-heading"
          className={styles.panel}
        >
          <div className={styles.panelHeading}>
            <h2 id="recent-enquiries-heading">Recent Enquiries</h2>
            <p>Latest enquiries from prospective students</p>
          </div>
          {isDataLoading ? (
            <p className={styles.panelEmpty} role="status">
              Loading enquiries…
            </p>
          ) : dataError ? (
            <p className={styles.panelEmpty}>
              Enquiries are unavailable until dashboard data can be loaded.
            </p>
          ) : recentInquiries.length ? (
            <ul className={styles.enquiryList}>
              {recentInquiries.map((inquiry) => (
                <li className={styles.enquiryRow} key={inquiry.id}>
                  <span aria-hidden="true" className={styles.enquiryAvatar}>
                    {inquiry.contactName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className={styles.enquiryDetails}>
                    <strong>{inquiry.contactName}</strong>
                    <span>{inquiry.phone || inquiry.email || "—"}</span>
                  </span>
                  <span className={styles.enquiryMeta}>
                    <span
                      className={`${styles.enquiryStatus} ${
                        inquiry.studentId
                          ? styles.statusLinked
                          : styles.statusUnlinked
                      }`}
                    >
                      {inquiry.status.replaceAll("-", "_").toUpperCase()}
                    </span>
                    <time dateTime={inquiry.createdAt}>
                      {formatRelativeDate(inquiry.createdAt)}
                    </time>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.panelEmpty}>No enquiries recorded yet.</p>
          )}
        </section>

        <section
          aria-labelledby="schedule-heading"
          className={`${styles.panel} ${styles.schedulePanel}`}
        >
          <div className={styles.scheduleHeading}>
            <div className={styles.panelHeading}>
              <h2 id="schedule-heading">Today&apos;s Schedule</h2>
              <p>Classes scheduled for today</p>
            </div>
            <span className={styles.scheduleDayBadge}>TODAY</span>
          </div>
          {isDataLoading ? (
            <p className={styles.panelEmpty} role="status">
              Loading today&apos;s sessions…
            </p>
          ) : dataError ? (
            <p className={styles.panelEmpty}>
              Today&apos;s sessions are unavailable until dashboard data can be
              loaded.
            </p>
          ) : todaysAttendanceSessions.length ? (
            <ul className={styles.scheduleList}>
              {todaysAttendanceSessions.map((session) => (
                <li key={session.id}>
                  <time dateTime={session.date}>Today</time>
                  <strong>{batchName(session.batchId)}</strong>
                  <span>Attendance session</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.scheduleEmpty} role="status">
              <span className={styles.scheduleIconWrap}>
                <DashboardIcon className={styles.scheduleClock} name="clock" />
              </span>
              <div className={styles.scheduleEmptyCopy}>
                <span className={styles.scheduleEmptyEyebrow}>ALL CLEAR</span>
                <strong>No classes scheduled for today</strong>
                <p>New attendance sessions will appear here.</p>
              </div>
              <Link className={styles.scheduleAction} href="/admin/attendance">
                <span>Review student attendance</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
