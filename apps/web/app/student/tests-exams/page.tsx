"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentDashboardData,
  filterStudentUpcomingExams,
  type StudentDashboardData,
} from "@coaching-erp/shared";
import { createBrowserAdminDataService } from "../../../lib/admin-data";
import {
  getCurrentPortalSession,
  getPortalPath,
  signOutPortalUser,
} from "../../../lib/portal-auth";
import { getStudentNavigation } from "../../../lib/student-navigation";
import StudentNavigationIcon from "../../../components/student/StudentNavigationIcon";
import styles from "../dashboard/student-foundation.module.css";

const navigation = getStudentNavigation();

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load your scheduled tests.";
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

export default function StudentTestsExamsPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTests() {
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
        setDashboard(buildStudentDashboardData(service, session.studentId));
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }

    void loadTests();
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
  const actualUpcomingExams =
    dashboard?.upcomingExams.filter(({ isDemo }) => !isDemo) ?? [];
  const exams = filterStudentUpcomingExams(actualUpcomingExams, {
    search,
    courseId,
  });
  const selectedExam =
    exams.find(({ exam }) => exam.id === selectedExamId) ?? exams[0];

  return (
    <div className={styles.shell} data-open={isMobileOpen}>
      <a className={styles.skipLink} href="#student-tests-main">
        Skip to Tests &amp; Exams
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
            const isCurrent = item.id === "tests";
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
          <span>Only scheduled tests for your enrolled courses appear here.</span>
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

        <main className={styles.content} id="student-tests-main" tabIndex={-1}>
          {dashboard ? (
            <>
              {error && <p className={styles.signOutError} role="alert">{error}</p>}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    Tests &amp; Exams
                  </p>
                  <p className={styles.eyebrow}>YOUR SCHEDULED ASSESSMENTS</p>
                  <h1>Tests &amp; Exams</h1>
                  <p className={styles.pageDescription}>
                    Upcoming scheduled assessments for your enrolled courses. This
                    read-only page does not include test attempts or marks.
                  </p>
                </div>
                <Link className={styles.courseDashboardLink} href="/student/dashboard">
                  Back to Dashboard
                </Link>
              </div>

              <section aria-label="Scheduled test summary" className={styles.courseSummary}>
                <div>
                  <p className={styles.sectionEyebrow}>ASSESSMENT SCHEDULE</p>
                  <h2>Upcoming tests</h2>
                  <p>Only recorded assessments linked to your own enrollments.</p>
                </div>
                <div className={styles.courseSummaryStats}>
                  <div>
                    <strong>{actualUpcomingExams.length}</strong>
                    <span>Scheduled tests</span>
                  </div>
                  <div>
                    <strong>{courses.length}</strong>
                    <span>Enrolled courses</span>
                  </div>
                  <div>
                    <strong>Read-only</strong>
                    <span>Assessment access</span>
                  </div>
                </div>
              </section>

              <section aria-label="Filter scheduled tests" className={styles.courseFilters}>
                <label className={styles.courseSearch}>
                  <span aria-hidden="true" className={styles.courseSearchMark}>⌕</span>
                  <span className={styles.visuallyHidden}>Search tests and exams</span>
                  <input
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search test, course, or batch"
                    type="search"
                    value={search}
                  />
                </label>
                <label className={styles.courseCategoryFilter}>
                  <span className={styles.visuallyHidden}>Filter by course</span>
                  <select
                    onChange={(event) => setCourseId(event.target.value)}
                    value={courseId}
                  >
                    <option value="">All courses</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>{course.name}</option>
                    ))}
                  </select>
                </label>
                <p aria-live="polite" className={styles.courseFilterCount}>
                  {exams.length} of {actualUpcomingExams.length} tests
                </p>
              </section>

              <div className={styles.courseWorkspace}>
                <section
                  aria-labelledby="student-test-list-title"
                  className={styles.courseListPanel}
                >
                  <div className={styles.coursePanelHeader}>
                    <div>
                      <h2 id="student-test-list-title">Scheduled tests</h2>
                      <p>Upcoming assessments from enrolled courses</p>
                    </div>
                    <span className={styles.courseCountBadge}>{exams.length}</span>
                  </div>
                  {actualUpcomingExams.length === 0 ? (
                    <EmptyState>
                      No upcoming scheduled tests are recorded for your enrolled courses.
                    </EmptyState>
                  ) : exams.length ? (
                    <div className={styles.courseCardList}>
                      {exams.map((item) => (
                        <button
                          aria-pressed={selectedExam?.exam.id === item.exam.id}
                          className={`${styles.enrolledCourseCard} ${
                            selectedExam?.exam.id === item.exam.id
                              ? styles.enrolledCourseCardSelected
                              : ""
                          }`}
                          key={item.exam.id}
                          onClick={() => setSelectedExamId(item.exam.id)}
                          type="button"
                        >
                          <span aria-hidden="true" className={styles.courseMark}>
                            <StudentNavigationIcon name="exams" size={16} />
                          </span>
                          <span className={styles.enrolledCourseCopy}>
                            <strong>{item.exam.name || "Scheduled assessment"}</strong>
                            <span>{item.courseName}</span>
                            <span className={styles.enrolledCourseBatches}>
                              {displayDate(item.exam.examDate)}
                            </span>
                          </span>
                          <span aria-hidden="true" className={styles.courseCardArrow}>›</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No scheduled tests match these filters. Try another search or course.
                    </EmptyState>
                  )}
                </section>

                {selectedExam ? (
                  <section
                    aria-labelledby="student-test-details-title"
                    className={styles.courseDetailPanel}
                  >
                    <div className={styles.courseDetailHeader}>
                      <div className={styles.courseDetailIcon}>
                        <StudentNavigationIcon name="exams" size={21} />
                      </div>
                      <div className={styles.courseDetailTitle}>
                        <p className={styles.sectionEyebrow}>SCHEDULED ASSESSMENT</p>
                        <h2 id="student-test-details-title">
                          {selectedExam.exam.name || "Scheduled assessment"}
                        </h2>
                        <p>
                          {selectedExam.courseName} · {selectedExam.batchName}
                        </p>
                      </div>
                    </div>
                    <div className={styles.courseFactGrid}>
                      <CourseFact
                        label="Date"
                        value={displayDate(selectedExam.exam.examDate)}
                      />
                      <CourseFact
                        label="Start time"
                        value={displayTime(selectedExam.exam.startTime)}
                      />
                      <CourseFact label="Course" value={selectedExam.courseName} />
                      <CourseFact label="Batch" value={selectedExam.batchName} />
                    </div>
                    <div className={styles.courseDescription}>
                      <h3>Assessment access</h3>
                      <p>
                        Test-taking is not available here. Published marks, when
                        available, appear in{" "}
                        <Link href="/student/my-results">Test Results</Link>.
                      </p>
                    </div>
                  </section>
                ) : (
                  <section className={styles.courseDetailPanel}>
                    <EmptyState>
                      Select a scheduled test to view its recorded details.
                    </EmptyState>
                  </section>
                )}
              </div>
              <footer className={styles.footer}>
                Assessment data is read-only and scoped to your Student enrollments.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="tests-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>TESTS &amp; EXAMS</p>
              <h1 id="tests-error-title">Tests unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your scheduled tests…</strong>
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
