"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentDashboardData,
  filterStudentAssignments,
  type StudentDashboardData,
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
import StudentAssignmentDemo from "../../../components/student/StudentAssignmentDemo";
import styles from "../dashboard/student-foundation.module.css";
import type { StudentAssignmentScope } from "../../../lib/teacher-assignments";

const navigation = getStudentNavigation();

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load your assignments.";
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
  if (!value) return "Due date not provided";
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

export default function StudentAssignmentsPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [courseName, setCourseName] = useState("");
  const [batchName, setBatchName] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAssignments() {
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

    void loadAssignments();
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

  const assignments =
    dashboard?.assignments.filter(({ isDemo }) => !isDemo) ?? [];
  const courseOptions = dashboard
    ? Array.from(
        new Set(dashboard.courses.map(({ course }) => course.name)),
      ).sort((left, right) => left.localeCompare(right))
    : [];
  const batchOptions = dashboard
    ? Array.from(
        new Set(
          dashboard.courses
            .filter(({ course }) => !courseName || course.name === courseName)
            .flatMap(({ batches }) => batches.map(({ name }) => name)),
        ),
      ).sort((left, right) => left.localeCompare(right))
    : [];
  const filteredAssignments = filterStudentAssignments(assignments, {
    search,
    courseName,
    batchName,
    dueDate,
  });
  const selectedAssignment =
    filteredAssignments.find(({ id }) => id === selectedAssignmentId) ??
    filteredAssignments[0];
  const studentDemoScope = useMemo<StudentAssignmentScope>(() => ({
    courses: dashboard?.courses.map(({ course }) => ({
      id: course.id,
      name: course.name,
      subjects: course.subjects,
    })) ?? [],
    batches: dashboard?.courses.flatMap(({ course, batches }) =>
      batches.map((batch) => ({ id: batch.id, name: batch.name, courseId: course.id })),
    ) ?? [],
  }), [dashboard]);

  function clearFilters() {
    setSearch("");
    setCourseName("");
    setBatchName("");
    setDueDate("");
  }

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-assignments-main">
        Skip to Assignments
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
            const isCurrent = item.id === "assignments";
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
          <span>Only assignment records for your own enrollments appear here.</span>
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

        <main className={styles.content} id="student-assignments-main" tabIndex={-1}>
          {dashboard ? (
            <>
              {error && <p className={styles.signOutError} role="alert">{error}</p>}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    Assignments
                  </p>
                  <p className={styles.eyebrow}>YOUR ASSIGNMENTS</p>
                  <h1>Assignments</h1>
                  <p className={styles.pageDescription}>
                    View class work, download instructions, and submit completed files for your enrolled batches.
                  </p>
                </div>
                <Link className={styles.courseDashboardLink} href="/student/dashboard">
                  Back to Dashboard
                </Link>
              </div>

              <StudentAssignmentDemo
                admissionNumber={dashboard.student.admissionNumber}
                scope={studentDemoScope}
                studentId={dashboard.student.id}
                studentName={dashboard.student.displayName}
              />

              <details className={styles.legacyAssignmentDetails}>
                <summary>Older recorded assignment history</summary>
              <section aria-label="Assignment summary" className={styles.courseSummary}>
                <div>
                  <p className={styles.sectionEyebrow}>ASSIGNMENT RECORDS</p>
                  <h2>Coursework</h2>
                  <p>Only verified Student records are shown; Dashboard samples are excluded.</p>
                </div>
                <div className={styles.courseSummaryStats}>
                  <div>
                    <strong>{assignments.length}</strong>
                    <span>Recorded assignments</span>
                  </div>
                  <div>
                    <strong>{dashboard.courses.length}</strong>
                    <span>Enrolled courses</span>
                  </div>
                  <div>
                    <strong>Read-only</strong>
                    <span>Assignment access</span>
                  </div>
                </div>
              </section>

              <section
                aria-label="Filter assignments"
                className={styles.studentFilterPanel}
              >
                <div className={styles.studentFilterGrid}>
                  <label className={`${styles.studentFilterField} ${styles.studentFilterWide}`}>
                    <span>Search assignments</span>
                    <input
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search title, course, or batch"
                      type="search"
                      value={search}
                    />
                  </label>
                  <label className={styles.studentFilterField}>
                    <span>Course</span>
                    <select
                      onChange={(event) => {
                        setCourseName(event.target.value);
                        setBatchName("");
                      }}
                      value={courseName}
                    >
                      <option value="">All courses</option>
                      {courseOptions.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.studentFilterField}>
                    <span>Batch</span>
                    <select
                      onChange={(event) => setBatchName(event.target.value)}
                      value={batchName}
                    >
                      <option value="">All batches</option>
                      {batchOptions.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.studentFilterField}>
                    <span>Due date</span>
                    <input
                      aria-label="Filter by due date"
                      onChange={(event) => setDueDate(event.target.value)}
                      type="date"
                      value={dueDate}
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
                    {filteredAssignments.length} of {assignments.length} assignments
                  </p>
                </div>
              </section>

              <div className={styles.courseWorkspace}>
                <section
                  aria-labelledby="student-assignment-list-title"
                  className={styles.courseListPanel}
                >
                  <div className={styles.coursePanelHeader}>
                    <div>
                      <h2 id="student-assignment-list-title">Assignment list</h2>
                      <p>Recorded coursework for your enrollments</p>
                    </div>
                    <span className={styles.courseCountBadge}>
                      {filteredAssignments.length}
                    </span>
                  </div>
                  {assignments.length === 0 ? (
                    <EmptyState>
                      No Student assignment records are available for your enrolled courses.
                    </EmptyState>
                  ) : filteredAssignments.length ? (
                    <div className={styles.courseCardList}>
                      {filteredAssignments.map((assignment) => (
                        <button
                          aria-pressed={selectedAssignment?.id === assignment.id}
                          className={`${styles.enrolledCourseCard} ${
                            selectedAssignment?.id === assignment.id
                              ? styles.enrolledCourseCardSelected
                              : ""
                          }`}
                          key={assignment.id}
                          onClick={() => setSelectedAssignmentId(assignment.id)}
                          type="button"
                        >
                          <span aria-hidden="true" className={styles.courseMark}>
                            <StudentNavigationIcon name="assignments" size={16} />
                          </span>
                          <span className={styles.enrolledCourseCopy}>
                            <strong>{assignment.title}</strong>
                            <span>{assignment.courseName}</span>
                            <span className={styles.enrolledCourseBatches}>
                              {assignment.batchName} · Due {displayDate(assignment.dueDate)}
                            </span>
                          </span>
                          <span aria-hidden="true" className={styles.courseCardArrow}>›</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No assignments match these filters. Try changing or clearing the filters.
                    </EmptyState>
                  )}
                </section>

                {selectedAssignment ? (
                  <section
                    aria-labelledby="student-assignment-details-title"
                    className={styles.courseDetailPanel}
                  >
                    <div className={styles.courseDetailHeader}>
                      <div className={styles.courseDetailIcon}>
                        <StudentNavigationIcon name="assignments" size={21} />
                      </div>
                      <div className={styles.courseDetailTitle}>
                        <p className={styles.sectionEyebrow}>ASSIGNMENT DETAILS</p>
                        <h2 id="student-assignment-details-title">
                          {selectedAssignment.title}
                        </h2>
                        <p>
                          {selectedAssignment.courseName} · {selectedAssignment.batchName}
                        </p>
                      </div>
                    </div>
                    <div className={styles.courseFactGrid}>
                      <CourseFact
                        label="Due date"
                        value={displayDate(selectedAssignment.dueDate)}
                      />
                      <CourseFact label="Course" value={selectedAssignment.courseName} />
                      <CourseFact label="Batch" value={selectedAssignment.batchName} />
                      <CourseFact label="Access" value="Read-only" />
                    </div>
                    <div className={styles.courseDescription}>
                      <h3>Submission</h3>
                      <p>
                        Assignment uploads, submissions, and grading are not enabled
                        in this Student view.
                      </p>
                    </div>
                  </section>
                ) : (
                  <section className={styles.courseDetailPanel}>
                    <EmptyState>
                      Select a recorded assignment to view its available details.
                    </EmptyState>
                  </section>
                )}
              </div>
              <footer className={styles.footer}>
                Assignment data is read-only and scoped to your Student enrollments.
              </footer>
              </details>
            </>
          ) : error ? (
            <section aria-labelledby="assignments-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>ASSIGNMENTS</p>
              <h1 id="assignments-error-title">Assignments unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your assignments…</strong>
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
