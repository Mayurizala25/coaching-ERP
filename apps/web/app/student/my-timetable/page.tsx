"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentProfileData,
  buildStudentTimetableData,
  filterStudentTimetable,
  getStudentTimetableDateKey,
  getStudentTimetableDates,
  shiftStudentTimetableDate,
  type StudentTimetableClass,
  type StudentTimetableData,
  type StudentTimetableView,
  type StudentProfileData,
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

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load your timetable.";
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions = {}) {
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        ...options,
      }).format(parsed);
}

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

function formatWeekday(value: string) {
  const parsed = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(parsed);
}

function formatMonthDay(value: string) {
  const parsed = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function formatDateRange(dates: string[]) {
  if (dates.length === 0) return "";
  const first = new Date(`${dates[0]}T12:00:00`);
  const last = new Date(`${dates[dates.length - 1]}T12:00:00`);
  const formatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  });
  return `${formatter.format(first)} – ${formatter.format(last)}`;
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.emptyState}>
      <span aria-hidden="true" className={styles.emptyMark}>···</span>
      <p>{children}</p>
    </div>
  );
}

export default function StudentMyTimetablePage() {
  const router = useRouter();
  const [timetable, setTimetable] = useState<StudentTimetableData | null>(null);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [date, setDate] = useState("");
  const [view, setView] = useState<StudentTimetableView>("week");
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [selectedClass, setSelectedClass] = useState<StudentTimetableClass | null>(
    null,
  );

  useEffect(() => {
    setDate(getStudentTimetableDateKey(new Date()));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTimetable() {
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
        const service = createBrowserAdminDataService();
        const storage = {
          getItem: (key: string) => window.localStorage.getItem(key),
          setItem: (key: string, value: string) =>
            window.localStorage.setItem(key, value),
        };
        setProfile(buildStudentProfileData(service, session.studentId));
        setTimetable(
          buildStudentTimetableData(
            service,
            session.studentId,
            storage,
            new Date(),
            true,
          ),
        );
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }

    void loadTimetable();
    return () => {
      active = false;
    };
  }, [router]);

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

  const dates = date ? getStudentTimetableDates(date, view) : [];
  const courses = profile
    ? Array.from(
        new Map(
          profile.enrollments.map(({ course }) => [course.id, course]),
        ).values(),
      )
    : [];
  const availableBatches =
    profile?.enrollments.filter(
      ({ course }) => !courseId || course.id === courseId,
    ) ?? [];
  const classes =
    timetable && date
      ? filterStudentTimetable(timetable.classes, date, view, search, {
          courseId,
          batchId,
        })
      : [];
  const today = getStudentTimetableDateKey(new Date());
  const classesByDate = new Map<string, StudentTimetableClass[]>();
  for (const classItem of classes) {
    const records = classesByDate.get(classItem.date) ?? [];
    records.push(classItem);
    classesByDate.set(classItem.date, records);
  }

  function navigateDate(direction: -1 | 1) {
    if (!date) return;
    setDate(shiftStudentTimetableDate(date, direction * (view === "week" ? 7 : 1)));
  }

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-timetable-main">
        Skip to My Timetable
      </a>
      <aside
        aria-label="Student navigation"
        className={styles.sidebar}
        id="student-navigation"
      >
        <Link
          aria-label="Skillora Institute ERP"
          className={styles.brand}
          href="/student/dashboard"
        >
          <span aria-hidden="true" className={styles.brandMark}>S</span>
          <span className={styles.brandCopy}>
            <strong>Skillora</strong>
            <small>Institute ERP</small>
          </span>
        </Link>
        <p className={styles.workspaceLabel}>WORKSPACE</p>
        <div className={styles.identity}>
          <span aria-hidden="true" className={styles.identityAvatar}>S</span>
          <span>
            <strong>Student Portal</strong>
            <small>Learner access</small>
          </span>
        </div>
        <nav aria-label="Student portal" className={styles.navigation}>
          <p className={styles.navigationHeading}>MAIN MENU</p>
          {navigation.map((item) => {
            const isCurrent = item.id === "timetable";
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
          <span>Only classes linked to your enrolled batches appear here.</span>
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
            aria-label={
              isMobileOpen ? "Close Student navigation" : "Open Student navigation"
            }
            className={styles.menuButton}
            onClick={() => setIsMobileOpen((open) => !open)}
            type="button"
          >
            <MenuIcon />
          </button>
          {timetable ? (
            <Link
              aria-label="Open My Profile"
              className={styles.topbarProfile}
              href="/student/my-profile"
            >
              <span aria-hidden="true" className={styles.profileAvatar}>
                {getInitials(timetable.student.displayName)}
              </span>
              <span className={styles.profileCopy}>
                <strong>{timetable.student.displayName}</strong>
                <small>{timetable.student.admissionNumber}</small>
              </span>
            </Link>
          ) : (
            <span className={styles.topbarProfile} />
          )}
          <button
            className={styles.signOut}
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            type="button"
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </header>

        <main className={styles.content} id="student-timetable-main" tabIndex={-1}>
          {timetable ? (
            <>
              {error && (
                <p className={styles.signOutError} role="alert">{error}</p>
              )}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    My Timetable
                  </p>
                  <p className={styles.eyebrow}>YOUR SCHEDULE</p>
                  <h1>My Timetable</h1>
                  <p className={styles.pageDescription}>
                    Classes scheduled for your enrolled batches.
                  </p>
                </div>
                <Link
                  className={styles.courseDashboardLink}
                  href="/student/dashboard"
                >
                  Back to Dashboard
                </Link>
              </div>

              <section
                aria-label="Timetable controls"
                className={styles.timetableControls}
              >
                <div className={styles.timetableDateNavigation}>
                  <button
                    aria-label={view === "week" ? "Previous week" : "Previous day"}
                    className={styles.timetableIconButton}
                    onClick={() => navigateDate(-1)}
                    type="button"
                  >
                    ‹
                  </button>
                  <div className={styles.timetableDateLabel}>
                    <strong>
                      {view === "week"
                        ? formatDateRange(dates)
                        : date
                          ? formatDate(date, { weekday: "long" })
                          : ""}
                    </strong>
                    <span>
                      {view === "week" ? "Weekly schedule" : "Daily schedule"}
                    </span>
                  </div>
                  <button
                    aria-label={view === "week" ? "Next week" : "Next day"}
                    className={styles.timetableIconButton}
                    onClick={() => navigateDate(1)}
                    type="button"
                  >
                    ›
                  </button>
                  <button
                    className={styles.timetableTodayButton}
                    onClick={() => setDate(today)}
                    type="button"
                  >
                    Today
                  </button>
                </div>
                <div
                  aria-label="Timetable view"
                  className={styles.timetableViewSwitch}
                >
                  {(["day", "week"] as const).map((nextView) => (
                    <button
                      aria-pressed={view === nextView}
                      className={
                        view === nextView ? styles.timetableViewSelected : ""
                      }
                      key={nextView}
                      onClick={() => setView(nextView)}
                      type="button"
                    >
                      {nextView === "day" ? "Day" : "Week"}
                    </button>
                  ))}
                </div>
                <label className={styles.timetableSearch}>
                  <span aria-hidden="true" className={styles.courseSearchMark}>⌕</span>
                  <span className={styles.visuallyHidden}>
                    Search timetable by subject, batch, or teacher
                  </span>
                  <input
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search subject, batch, or teacher"
                    type="search"
                    value={search}
                  />
                </label>
                <div className={styles.timetableFilters}>
                  <label>
                    <span>Course</span>
                    <select
                      onChange={(event) => {
                        setCourseId(event.target.value);
                        setBatchId("");
                      }}
                      value={courseId}
                    >
                      <option value="">All enrolled courses</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Batch</span>
                    <select
                      onChange={(event) => setBatchId(event.target.value)}
                      value={batchId}
                    >
                      <option value="">All enrolled batches</option>
                      {availableBatches.map(({ batch }) => (
                        <option key={batch.id} value={batch.id}>
                          {batch.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p aria-live="polite">
                    Showing {classes.length} scheduled{" "}
                    {classes.length === 1 ? "class" : "classes"}
                  </p>
                </div>
              </section>

              {classes.length ? (
                <section
                  aria-label={`${view === "week" ? "Weekly" : "Daily"} class schedule`}
                  className={styles.timetableGrid}
                  data-view={view}
                >
                  {dates.map((day) => {
                    const dayClasses = classesByDate.get(day) ?? [];
                    return (
                      <section
                        aria-label={formatDate(day, { weekday: "long" })}
                        className={styles.timetableDay}
                        key={day}
                      >
                        <div className={styles.timetableDayHeader}>
                          <strong>{formatWeekday(day)}</strong>
                          <span data-today={day === today || undefined}>
                            {formatMonthDay(day)}
                          </span>
                        </div>
                        {dayClasses.length ? (
                          <div className={styles.timetableDayClasses}>
                            {dayClasses.map((classItem) => (
                              <button
                                aria-label={`${classItem.subject}, ${formatTime(classItem.startTime)} to ${formatTime(classItem.endTime)}. View details`}
                                className={styles.timetableClass}
                                key={classItem.id}
                                onClick={() => setSelectedClass(classItem)}
                                type="button"
                              >
                                <span className={styles.timetableClassTime}>
                                  {formatTime(classItem.startTime)} –{" "}
                                  {formatTime(classItem.endTime)}
                                </span>
                                <strong>{classItem.subject}</strong>
                                <span>
                                  {classItem.batchName}
                                  {classItem.isDemo ? " · Sample schedule" : ""}
                                </span>
                                <span
                                  className={styles.timetableStatus}
                                  data-status={classItem.status}
                                >
                                  {classItem.status}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className={styles.timetableNoClasses}>No classes</p>
                        )}
                      </section>
                    );
                  })}
                </section>
              ) : (
                <section aria-label="Timetable schedule" className={styles.timetableEmpty}>
                  <EmptyState>
                    {timetable.classes.length === 0
                      ? "No classes are scheduled for your enrolled batches yet."
                      : search.trim()
                        ? "No classes match your search in this date range."
                        : courseId || batchId
                          ? "No classes match the selected course or batch in this date range."
                          : "No classes are scheduled for this date range."}
                  </EmptyState>
                </section>
              )}

              <footer className={styles.footer}>
                Timetable records are read-only and scoped to your Student enrollments.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="timetable-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>MY TIMETABLE</p>
              <h1 id="timetable-error-title">Timetable unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your timetable…</strong>
            </div>
          )}
        </main>
      </div>

      {selectedClass && (
        <div
          className={styles.timetableOverlay}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedClass(null);
          }}
        >
          <section
            aria-labelledby="timetable-class-title"
            aria-modal="true"
            className={styles.timetableDialog}
            role="dialog"
          >
            <div className={styles.timetableDialogHeader}>
              <div>
                <p className={styles.eyebrow}>CLASS DETAILS</p>
                <h2 id="timetable-class-title">{selectedClass.subject}</h2>
              </div>
              <button
                aria-label="Close class details"
                className={styles.timetableIconButton}
                onClick={() => setSelectedClass(null)}
                type="button"
              >
                ×
              </button>
            </div>
            <div className={styles.timetableDetailGrid}>
              <Detail label="Date" value={formatDate(selectedClass.date, { year: "numeric" })} />
              <Detail
                label="Time"
                value={`${formatTime(selectedClass.startTime)} – ${formatTime(selectedClass.endTime)}`}
              />
              <Detail label="Course" value={selectedClass.courseName} />
              <Detail label="Batch" value={selectedClass.batchName} />
              <Detail label="Teacher" value={selectedClass.teacherName || "Not listed"} />
              <Detail label="Status" value={selectedClass.status} />
              <Detail
                label="Classroom"
                value={selectedClass.classroom || (selectedClass.onlineUrl ? "Online class" : "Not provided")}
              />
            </div>
            {selectedClass.onlineUrl && (
              <a
                className={styles.timetableJoinLink}
                href={selectedClass.onlineUrl}
                rel="noreferrer"
                target="_blank"
              >
                Open online class link
              </a>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.timetableDetail}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 6h16M4 12h16M4 18h16"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
