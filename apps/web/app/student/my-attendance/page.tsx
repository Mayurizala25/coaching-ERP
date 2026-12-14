"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentAttendanceData,
  getStudentAttendanceCalendarDays,
  getStudentAttendanceMonthKey,
  shiftStudentAttendanceMonth,
  type AdminDataService,
  type PersonRecord,
  type StudentAttendanceData,
  type StudentAttendanceDay,
  type StudentAttendanceStatus,
} from "@coaching-erp/shared";
import { createBrowserAdminDataService } from "../../../lib/admin-data";
import {
  getCurrentPortalSession,
  getPortalPath,
  signOutPortalUser,
} from "../../../lib/portal-auth";
import { getStudentNavigation } from "../../../lib/student-navigation";
import { getStudentThemeStyle } from "../../../lib/portal-theme";
import StudentNavigationIcon from "../../../components/student/StudentNavigationIcon";
import styles from "../dashboard/student-foundation.module.css";

const navigation = getStudentNavigation();

type AttendanceView = "daily" | "monthly";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load attendance.";
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions = {}) {
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...options,
      }).format(parsed);
}

function formatMonth(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}-01T12:00:00`));
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.emptyState}>
      <span aria-hidden="true" className={styles.emptyMark}>···</span>
      <p>{children}</p>
    </div>
  );
}

function AttendanceStatusBadge({
  status,
}: {
  status: StudentAttendanceStatus;
}) {
  const label = status === "mixed" ? "Mixed" : status === "present" ? "Present" : "Absent";
  return (
    <span className={styles.attendanceStatus} data-status={status}>
      {label}
    </span>
  );
}

function AttendanceDaySummary({
  day,
  selected,
  onSelect,
}: {
  day: StudentAttendanceDay;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      aria-pressed={selected}
      className={styles.attendanceDaySummary}
      data-selected={selected}
      onClick={onSelect}
      type="button"
    >
      <span>{formatDate(day.date)}</span>
      <AttendanceStatusBadge status={day.status} />
      <small>
        {day.entries.length} recorded session{day.entries.length === 1 ? "" : "s"}
      </small>
    </button>
  );
}

export default function StudentAttendancePage() {
  const router = useRouter();
  const [service, setService] = useState<AdminDataService | null>(null);
  const [student, setStudent] = useState<PersonRecord | null>(null);
  const [attendance, setAttendance] = useState<StudentAttendanceData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [month, setMonth] = useState(() => getStudentAttendanceMonthKey(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [view, setView] = useState<AttendanceView>("daily");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");

  useEffect(() => {
    let active = true;
    async function loadAttendance() {
      try {
        const session = await getCurrentPortalSession();
        if (!active) return;
        if (!session) {
          router.replace("/login");
          return;
        }
        if (session.role !== "student" || !session.studentId) {
          router.replace(getPortalPath(session.role));
          return;
        }
        const currentService = createBrowserAdminDataService();
        setStudent(currentService.students.get(session.studentId));
        setService(currentService);
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }
    void loadAttendance();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!service || !student) {
      setAttendance(null);
      return;
    }
    try {
      setAttendance(buildStudentAttendanceData(service, student.id, {
        month,
        courseId,
        batchId,
      }));
      setError("");
    } catch (caught) {
      setError(getErrorMessage(caught));
      setAttendance(null);
    }
  }, [service, student, month, courseId, batchId]);

  const selectedCourse = attendance?.courses.find(
    ({ course }) => course.id === courseId,
  );
  const availableBatches = courseId
    ? selectedCourse?.batches ?? []
    : attendance?.courses.flatMap(({ batches }) => batches) ?? [];
  const selectedDay = attendance?.days.find(({ date }) => date === selectedDate);
  const daysByDate = new Map(
    (attendance?.days ?? []).map((day) => [day.date, day]),
  );
  const calendarDays = useMemo(
    () => getStudentAttendanceCalendarDays(month),
    [month],
  );
  const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const summary = attendance?.summary;

  function changeMonth(direction: -1 | 1) {
    const nextMonth = shiftStudentAttendanceMonth(month, direction);
    setMonth(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
  }

  function changeCourse(nextCourseId: string) {
    setCourseId(nextCourseId);
    setBatchId("");
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    setError("");
    try {
      await signOutPortalUser();
      router.replace("/login");
    } catch (caught) {
      setError(getErrorMessage(caught));
      setIsSigningOut(false);
    }
  }

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-attendance-main">
        Skip to Attendance
      </a>
      <aside
        aria-label="Student navigation"
        className={styles.sidebar}
        id="student-navigation"
      >
        <Link aria-label="Skillora Institute ERP" className={styles.brand} href="/student/dashboard">
          <span aria-hidden="true" className={styles.brandMark}>S</span>
          <span className={styles.brandCopy}><strong>Skillora</strong><small>Institute ERP</small></span>
        </Link>
        <p className={styles.workspaceLabel}>WORKSPACE</p>
        <div className={styles.identity}>
          <span aria-hidden="true" className={styles.identityAvatar}>S</span>
          <span><strong>Student Portal</strong><small>Learner access</small></span>
        </div>
        <nav aria-label="Student portal" className={styles.navigation}>
          <p className={styles.navigationHeading}>MAIN MENU</p>
          {navigation.map((item) => {
            const isCurrent = item.id === "attendance";
            return (
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={styles.navigationLink}
                href={item.href}
                key={item.id}
                onClick={() => setIsMobileOpen(false)}
              >
                <span aria-hidden="true" className={styles.navigationMark}>
                  <StudentNavigationIcon name={item.icon} size={16} />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className={styles.sidebarFooter}>
          <strong>Personal learning space</strong>
          <span>Only attendance recorded for your enrolled courses and batches is shown.</span>
        </div>
      </aside>
      {isMobileOpen && (
        <button
          aria-label="Close navigation"
          className={styles.scrim}
          onClick={() => setIsMobileOpen(false)}
          type="button"
        />
      )}
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <button
            aria-controls="student-navigation"
            aria-expanded={isMobileOpen}
            aria-label={isMobileOpen ? "Close Student navigation" : "Open Student navigation"}
            className={styles.menuButton}
            onClick={() => setIsMobileOpen((open) => !open)}
            type="button"
          >
            <span aria-hidden="true">☰</span>
          </button>
          {student ? (
            <Link aria-label="Open My Profile" className={styles.topbarProfile} href="/student/my-profile">
              <span aria-hidden="true" className={styles.profileAvatar}>{student.displayName.slice(0, 1).toUpperCase()}</span>
              <span className={styles.profileCopy}><strong>{student.displayName}</strong><small>{student.admissionNumber}</small></span>
            </Link>
          ) : <span className={styles.topbarProfile} />}
          <button className={styles.signOut} disabled={isSigningOut} onClick={() => void handleSignOut()} type="button">
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </header>
        <main className={styles.content} id="student-attendance-main" tabIndex={-1}>
          {error && <p className={styles.signOutError} role="alert">{error}</p>}
          <div className={styles.pageHeading}>
            <div>
              <p className={styles.breadcrumb}><Link href="/student/dashboard">Student</Link><span>/</span>Attendance</p>
              <p className={styles.eyebrow}>YOUR LEARNING</p>
              <h1>Attendance</h1>
              <p className={styles.pageDescription}>
                Review attendance marks recorded for your enrolled courses and batches.
              </p>
            </div>
            <Link className={styles.courseDashboardLink} href="/student/dashboard">Back to Dashboard</Link>
          </div>

          <section aria-label="Attendance filters" className={styles.attendanceControls}>
            <label>
              <span>Course</span>
              <select
                aria-label="Filter by course"
                onChange={(event) => changeCourse(event.target.value)}
                value={courseId}
              >
                <option value="">All enrolled courses</option>
                {(attendance?.courses ?? []).map(({ course }) => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Batch</span>
              <select
                aria-label="Filter by batch"
                onChange={(event) => setBatchId(event.target.value)}
                value={batchId}
              >
                <option value="">All enrolled batches</option>
                {availableBatches.map((batch) => (
                  <option key={batch.id} value={batch.id}>{batch.name}</option>
                ))}
              </select>
            </label>
            <div className={styles.attendanceMonthControls}>
              <button aria-label="Previous month" onClick={() => changeMonth(-1)} type="button">‹</button>
              <strong>{formatMonth(month)}</strong>
              <button aria-label="Next month" onClick={() => changeMonth(1)} type="button">›</button>
            </div>
          </section>

          <div aria-label="Attendance views" className={styles.attendanceViewTabs} role="tablist">
            <button
              aria-selected={view === "daily"}
              className={view === "daily" ? styles.attendanceViewActive : ""}
              onClick={() => setView("daily")}
              role="tab"
              type="button"
            >
              Lecture-wise view
            </button>
            <button
              aria-selected={view === "monthly"}
              className={view === "monthly" ? styles.attendanceViewActive : ""}
              onClick={() => setView("monthly")}
              role="tab"
              type="button"
            >
              Monthly Calendar View
            </button>
          </div>

          {attendance ? (
            <section aria-label={`${formatMonth(month)} attendance summary`} className={styles.attendanceSummary}>
              <div><strong>{summary?.attendancePercentage == null ? "—" : `${summary.attendancePercentage}%`}</strong><span>Monthly attendance</span></div>
              <div><strong>{summary?.markedSessions ?? 0}</strong><span>Marked lectures</span></div>
              <div><strong>{summary?.presentDays ?? 0}</strong><span>Present days</span></div>
              <div><strong>{summary?.absentDays ?? 0}</strong><span>Absent days</span></div>
              {summary?.mixedDays ? <div><strong>{summary.mixedDays}</strong><span>Mixed-status days</span></div> : null}
            </section>
          ) : (
            <p aria-live="polite" className={styles.attendanceSummaryLoading}>
              {error ? "Attendance is unavailable." : "Loading attendance…"}
            </p>
          )}
          <p className={styles.attendanceMethodNote}>
            Percentage uses recorded session marks only. Unmarked sessions are excluded and are not counted as absences.
          </p>
          {attendance?.isDemo ? (
            <p className={styles.attendanceMethodNote} role="status">
              Sample demo attendance for the Mathematics batch. Illustrative weekday lectures do not change saved attendance records.
            </p>
          ) : null}

          {view === "daily" ? (
            <section aria-labelledby="student-attendance-daily-title" className={styles.attendancePanel}>
              <div className={styles.attendancePanelHeader}>
                <div>
                  <h2 id="student-attendance-daily-title">Lecture-wise attendance</h2>
                  <p>Review each class by exact date, subject, timetable, and status.</p>
                </div>
                <label className={styles.attendanceDatePicker}>
                  <span className={styles.visuallyHidden}>Select attendance date</span>
                  <input
                    aria-label="Select attendance date"
                    onChange={(event) => {
                      if (event.target.value) {
                        setSelectedDate(event.target.value);
                        setMonth(event.target.value.slice(0, 7));
                      }
                    }}
                    type="date"
                    value={selectedDate}
                  />
                </label>
              </div>
              <h3 className={styles.attendanceSelectedDate}>{formatDate(selectedDate)}</h3>
              {attendance ? (
                selectedDay ? (
                  <div className={styles.attendanceSessionList}>
                    {selectedDay.entries.map((entry) => (
                      <article className={styles.attendanceSessionCard} key={entry.id}>
                        <div className={styles.attendanceSessionHeading}>
                          <div>
                            <h3>{entry.topic || "Class session"}</h3>
                            <p>{entry.courseName} · {entry.batchName}</p>
                          </div>
                          <AttendanceStatusBadge status={entry.status} />
                        </div>
                        <p className={styles.attendanceSessionTime}>
                          {entry.startTime || "Start time not recorded"}
                          {entry.endTime ? ` – ${entry.endTime}` : ""}
                        </p>
                        {entry.notes ? <p className={styles.attendanceSessionNotes}>{entry.notes}</p> : null}
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState>No attendance mark is recorded for this date and filter. Unmarked sessions are not treated as absent.</EmptyState>
                )
              ) : (
                <p aria-live="polite" className={styles.attendanceMethodNote}>Loading attendance…</p>
              )}
            </section>
          ) : (
            <section aria-labelledby="student-attendance-calendar-title" className={styles.attendancePanel}>
              <div className={styles.attendancePanelHeader}>
                <div>
                  <h2 id="student-attendance-calendar-title">{formatMonth(month)}</h2>
                  <p>Select a marked date to review its lectures.</p>
                </div>
                <div aria-label="Attendance status legend" className={styles.attendanceLegend}>
                  <AttendanceStatusBadge status="present" />
                  <AttendanceStatusBadge status="absent" />
                  {summary?.mixedDays ? <AttendanceStatusBadge status="mixed" /> : null}
                </div>
              </div>
              <div aria-label={`${formatMonth(month)} attendance calendar`} className={styles.attendanceCalendar} role="grid">
                {weekdayLabels.map((label) => (
                  <div aria-label={label} className={styles.attendanceWeekday} key={label} role="columnheader">{label}</div>
                ))}
                {calendarDays.map(({ date, inMonth }) => {
                  const day = daysByDate.get(date);
                  const dayNumber = Number(date.slice(-2));
                  return (
                    <button
                      aria-label={`${formatDate(date, { weekday: "long" })}: ${day ? day.status === "mixed" ? "mixed attendance" : day.status : "no recorded attendance"}`}
                      aria-pressed={selectedDate === date}
                      className={styles.attendanceCalendarDay}
                      data-status={day?.status ?? "unmarked"}
                      data-selected={selectedDate === date}
                      disabled={!inMonth}
                      key={date}
                      onClick={() => {
                        setSelectedDate(date);
                        setView("daily");
                      }}
                      role="gridcell"
                      type="button"
                    >
                      <span>{dayNumber}</span>
                      {day ? <AttendanceStatusBadge status={day.status} /> : null}
                    </button>
                  );
                })}
              </div>
              {attendance ? (
                selectedDay ? (
                  <AttendanceDaySummary
                    day={selectedDay}
                    onSelect={() => setView("daily")}
                    selected={selectedDate === selectedDay.date}
                  />
                ) : (
                  <p className={styles.attendanceMethodNote}>No recorded attendance marks for the selected date.</p>
                )
              ) : (
                <p aria-live="polite" className={styles.attendanceMethodNote}>Loading attendance…</p>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
