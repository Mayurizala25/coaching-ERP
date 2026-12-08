"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentDashboardData,
  filterStudentLiveClasses,
  type StudentDashboardData,
  type StudentLiveClass,
} from "@coaching-erp/shared";
import { createBrowserAdminDataService } from "../../../lib/admin-data";
import {
  getCurrentPortalSession,
  getPortalPath,
  signOutPortalUser,
} from "../../../lib/portal-auth";
import { getStudentNavigation } from "../../../lib/student-navigation";
import { loadStudentLiveClasses } from "../../../lib/teacher-data";
import StudentNavigationIcon from "../../../components/student/StudentNavigationIcon";
import styles from "../dashboard/student-foundation.module.css";

const navigation = getStudentNavigation();

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load your live classes.";
}

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function displayDate(value: string) {
  if (!value) return "Date not provided";
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
}

function displayTime(value: string) {
  if (!value) return "Time not listed";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

export default function StudentLiveClassesPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [liveClasses, setLiveClasses] = useState<StudentLiveClass[] | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLiveClasses() {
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
        const studentDashboard = buildStudentDashboardData(
          service,
          session.studentId,
        );
        const sessions = loadStudentLiveClasses(session.studentId);
        if (!active) return;
        setDashboard(studentDashboard);
        setLiveClasses(sessions);
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }

    void loadLiveClasses();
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

  const courses = dashboard
    ? Array.from(
        new Map(
          dashboard.courses.map(({ course }) => [course.id, course]),
        ).values(),
      )
    : [];
  const batches =
    dashboard?.courses
      .filter(({ course }) => !courseId || course.id === courseId)
      .flatMap(({ batches: enrolledBatches }) => enrolledBatches) ?? [];
  const filteredClasses = filterStudentLiveClasses(liveClasses ?? [], {
    search,
    courseId,
    batchId,
    date,
    startTime,
  });
  const selectedClass =
    filteredClasses.find(({ id }) => id === selectedClassId) ??
    filteredClasses[0];

  function clearFilters() {
    setSearch("");
    setCourseId("");
    setBatchId("");
    setDate("");
    setStartTime("");
  }

  return (
    <div className={styles.shell} data-open={isMobileOpen}>
      <a className={styles.skipLink} href="#student-live-classes-main">
        Skip to Live Classes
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
            const isCurrent = item.id === "liveClasses";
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
          <span>Only scheduled sessions for your enrolled Batches appear here.</span>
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
          {dashboard ? (
            <Link
              aria-label="Open My Profile"
              className={styles.topbarProfile}
              href="/student/my-profile"
            >
              <span aria-hidden="true" className={styles.profileAvatar}>
                {dashboard.student.photoDataUrl ? (
                  <img
                    alt=""
                    className={styles.topbarPhoto}
                    src={dashboard.student.photoDataUrl}
                  />
                ) : (
                  getInitials(dashboard.student.displayName)
                )}
              </span>
              <span className={styles.profileCopy}>
                <strong>{dashboard.student.displayName}</strong>
                <small>{dashboard.student.admissionNumber}</small>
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

        <main className={styles.content} id="student-live-classes-main" tabIndex={-1}>
          {dashboard && liveClasses ? (
            <>
              {error && <p className={styles.signOutError} role="alert">{error}</p>}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    Live Classes
                  </p>
                  <p className={styles.eyebrow}>YOUR CLASS SCHEDULE</p>
                  <h1>Live Classes</h1>
                  <p className={styles.pageDescription}>
                    Review recorded class schedules for your enrolled Batches.
                    Only an existing external link is shown; no in-app joining is enabled.
                  </p>
                </div>
                <Link className={styles.courseDashboardLink} href="/student/dashboard">
                  Back to Dashboard
                </Link>
              </div>

              <section aria-label="Live class summary" className={styles.courseSummary}>
                <div>
                  <p className={styles.sectionEyebrow}>RECORDED CLASS SCHEDULE</p>
                  <h2>Session details</h2>
                  <p>Session records remain read-only and enrollment-scoped.</p>
                </div>
                <div className={styles.courseSummaryStats}>
                  <div>
                    <strong>{liveClasses.length}</strong>
                    <span>Recorded sessions</span>
                  </div>
                  <div>
                    <strong>{dashboard.courses.length}</strong>
                    <span>Enrolled courses</span>
                  </div>
                  <div>
                    <strong>Read-only</strong>
                    <span>Class access</span>
                  </div>
                </div>
              </section>

              <section
                aria-label="Filter Live Classes"
                className={styles.studentFilterPanel}
              >
                <div className={styles.studentFilterGrid}>
                  <label className={`${styles.studentFilterField} ${styles.studentFilterWide}`}>
                    <span>Search sessions</span>
                    <input
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search title, course, batch, or time"
                      type="search"
                      value={search}
                    />
                  </label>
                  <label className={styles.studentFilterField}>
                    <span>Course</span>
                    <select
                      onChange={(event) => {
                        setCourseId(event.target.value);
                        setBatchId("");
                      }}
                      value={courseId}
                    >
                      <option value="">All courses</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>{course.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.studentFilterField}>
                    <span>Batch</span>
                    <select
                      onChange={(event) => setBatchId(event.target.value)}
                      value={batchId}
                    >
                      <option value="">All batches</option>
                      {batches.map(({ id, name }) => (
                        <option key={id} value={id}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.studentFilterField}>
                    <span>Session date</span>
                    <input
                      aria-label="Filter by session date"
                      onChange={(event) => setDate(event.target.value)}
                      type="date"
                      value={date}
                    />
                  </label>
                  <label className={styles.studentFilterField}>
                    <span>Start time</span>
                    <input
                      aria-label="Filter by start time"
                      onChange={(event) => setStartTime(event.target.value)}
                      type="time"
                      value={startTime}
                    />
                  </label>
                  <button
                    className={styles.studentFilterReset}
                    onClick={clearFilters}
                    type="button"
                  >
                    Clear filters
                  </button>
                  <p aria-live="polite" className={styles.studentFilterCount}>
                    {filteredClasses.length} of {liveClasses.length} sessions
                  </p>
                </div>
              </section>

              <div className={styles.courseWorkspace}>
                <section
                  aria-labelledby="student-live-class-list-title"
                  className={styles.courseListPanel}
                >
                  <div className={styles.coursePanelHeader}>
                    <div>
                      <h2 id="student-live-class-list-title">Scheduled sessions</h2>
                      <p>Ordered by recorded date and start time</p>
                    </div>
                    <span className={styles.courseCountBadge}>
                      {filteredClasses.length}
                    </span>
                  </div>
                  {liveClasses.length === 0 ? (
                    <EmptyState>
                      No live-class sessions are recorded for your enrolled Batches.
                    </EmptyState>
                  ) : filteredClasses.length ? (
                    <div className={styles.courseCardList}>
                      {filteredClasses.map((session) => (
                        <button
                          aria-pressed={selectedClass?.id === session.id}
                          className={`${styles.enrolledCourseCard} ${
                            selectedClass?.id === session.id
                              ? styles.enrolledCourseCardSelected
                              : ""
                          }`}
                          key={session.id}
                          onClick={() => setSelectedClassId(session.id)}
                          type="button"
                        >
                          <span aria-hidden="true" className={styles.courseMark}>
                            <StudentNavigationIcon name="classes" size={16} />
                          </span>
                          <span className={styles.enrolledCourseCopy}>
                            <strong>{session.title}</strong>
                            <span>{session.courseName} · {session.batchName}</span>
                            <span className={styles.enrolledCourseBatches}>
                              {displayDate(session.date)} · {displayTime(session.startTime)}
                            </span>
                          </span>
                          <span aria-hidden="true" className={styles.courseCardArrow}>›</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No sessions match these filters. Try changing or clearing the filters.
                    </EmptyState>
                  )}
                </section>

                {selectedClass ? (
                  <section
                    aria-labelledby="student-live-class-details-title"
                    className={styles.courseDetailPanel}
                  >
                    <div className={styles.courseDetailHeader}>
                      <div className={styles.courseDetailIcon}>
                        <StudentNavigationIcon name="classes" size={21} />
                      </div>
                      <div className={styles.courseDetailTitle}>
                        <p className={styles.sectionEyebrow}>SESSION DETAILS</p>
                        <h2 id="student-live-class-details-title">{selectedClass.title}</h2>
                        <p>{selectedClass.courseName} · {selectedClass.batchName}</p>
                      </div>
                    </div>
                    <div className={styles.courseFactGrid}>
                      <CourseFact label="Date" value={displayDate(selectedClass.date)} />
                      <CourseFact
                        label="Start time"
                        value={displayTime(selectedClass.startTime)}
                      />
                      <CourseFact
                        label="End time"
                        value={displayTime(selectedClass.endTime)}
                      />
                      <CourseFact label="Batch" value={selectedClass.batchName} />
                    </div>
                    <div className={styles.courseDescription}>
                      <h3>External class link</h3>
                      {selectedClass.joinUrl ? (
                        <a
                          className={styles.studentExternalLink}
                          href={selectedClass.joinUrl}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          Open recorded external link
                          <span aria-hidden="true">↗</span>
                        </a>
                      ) : (
                        <p>No external class link is recorded for this session.</p>
                      )}
                      <p>
                        The page does not create links, embed meetings, or determine
                        whether a session is currently joinable.
                      </p>
                    </div>
                  </section>
                ) : (
                  <section className={styles.courseDetailPanel}>
                    <EmptyState>
                      Select a session to view its recorded details.
                    </EmptyState>
                  </section>
                )}
              </div>
              <footer className={styles.footer}>
                Live-class data is read-only and limited to your enrolled Batches.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="live-classes-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>LIVE CLASSES</p>
              <h1 id="live-classes-error-title">Live Classes unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your live classes…</strong>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function CourseFact({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.courseFact}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.emptyState}>
      <span aria-hidden="true" className={styles.emptyMark}>···</span>
      <p>{children}</p>
    </div>
  );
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
