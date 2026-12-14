"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentDashboardData,
  filterStudentCourses,
  buildStudentResources,
  type StudentDashboardData,
  type StudentResource,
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

type ContentTab = "modules" | "resources";

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load your enrolled courses.";
}

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function displayValue(value: string) {
  return value.trim() || "Not provided";
}

export default function StudentMyCoursesPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [contentTab, setContentTab] = useState<ContentTab>("modules");

  useEffect(() => {
    let active = true;

    async function loadCourses() {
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

    void loadCourses();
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

  const categories = dashboard
    ? [...new Set(dashboard.courses.map(({ course }) => course.category))]
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right))
    : [];
  const courses = dashboard
    ? filterStudentCourses(dashboard.courses, { search, category })
    : [];
  const selectedCourse =
    courses.find(({ course }) => course.id === selectedCourseId) ?? courses[0];
  const selectedBatch =
    selectedCourse?.batches.find((batch) => batch.id === selectedBatchId) ??
    selectedCourse?.batches[0];
  const selectedResources =
    dashboard && selectedCourse && selectedBatch
      ? buildStudentResources(
          dashboard.student,
          selectedCourse.course,
          selectedBatch,
        )
      : [];
  const enrolledBatchCount =
    dashboard?.courses.reduce((total, item) => total + item.batches.length, 0) ?? 0;

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-courses-main">
        Skip to My Courses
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
            const isCurrent = item.id === "courses";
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
          <span>Only courses and batches linked to your Student account appear here.</span>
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

        <main className={styles.content} id="student-courses-main" tabIndex={-1}>
          {dashboard ? (
            <>
              {error && (
                <p className={styles.signOutError} role="alert">{error}</p>
              )}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    My Courses
                  </p>
                  <p className={styles.eyebrow}>YOUR LEARNING</p>
                  <h1>My Courses</h1>
                  <p className={styles.pageDescription}>
                    Enrolled courses, connected batches, and available course content.
                  </p>
                </div>
                <Link className={styles.courseDashboardLink} href="/student/dashboard">
                  Back to Dashboard
                </Link>
              </div>

              <section aria-label="Course enrollment summary" className={styles.courseSummary}>
                <div>
                  <p className={styles.sectionEyebrow}>ENROLLMENT SUMMARY</p>
                  <h2>Your learning, in one place</h2>
                  <p>Only enrollments linked to your Student account are included.</p>
                </div>
                <div className={styles.courseSummaryStats}>
                  <div>
                    <strong>{dashboard.courses.length}</strong>
                    <span>Enrolled courses</span>
                  </div>
                  <div>
                    <strong>{enrolledBatchCount}</strong>
                    <span>Enrolled batches</span>
                  </div>
                  <div>
                    <strong>Not tracked</strong>
                    <span>Course progress</span>
                  </div>
                </div>
              </section>

              <section aria-label="Filter enrolled courses" className={styles.courseFilters}>
                <label className={styles.courseSearch}>
                  <span aria-hidden="true" className={styles.courseSearchMark}>⌕</span>
                  <span className={styles.visuallyHidden}>Search courses and batches</span>
                  <input
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search course, code, or batch"
                    type="search"
                    value={search}
                  />
                </label>
                <label className={styles.courseCategoryFilter}>
                  <span className={styles.visuallyHidden}>Filter by category</span>
                  <select
                    onChange={(event) => setCategory(event.target.value)}
                    value={category}
                  >
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <p className={styles.courseFilterCount}>
                  {courses.length} of {dashboard.courses.length} courses
                </p>
              </section>

              <div className={styles.courseWorkspace}>
                <section
                  aria-labelledby="enrolled-courses-title"
                  className={styles.courseListPanel}
                >
                  <div className={styles.coursePanelHeader}>
                    <div>
                      <h2 id="enrolled-courses-title">Enrolled courses</h2>
                      <p>Your courses and their linked batches</p>
                    </div>
                    <span className={styles.courseCountBadge}>{courses.length}</span>
                  </div>
                  {dashboard.courses.length === 0 ? (
                    <EmptyState>
                      No course enrollments are linked to your Student account yet.
                    </EmptyState>
                  ) : courses.length ? (
                    <div className={styles.courseCardList}>
                      {courses.map(({ course, batches: courseBatches }) => (
                        <button
                          aria-pressed={selectedCourse?.course.id === course.id}
                          className={`${styles.enrolledCourseCard} ${
                            selectedCourse?.course.id === course.id
                              ? styles.enrolledCourseCardSelected
                              : ""
                          }`}
                          key={course.id}
                          onClick={() => {
                            setSelectedCourseId(course.id);
                            setSelectedBatchId(courseBatches[0]?.id ?? "");
                          }}
                          type="button"
                        >
                          <span aria-hidden="true" className={styles.courseMark}>
                            {course.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className={styles.enrolledCourseCopy}>
                            <strong>{course.name}</strong>
                            <span>{course.code || course.category || "Enrolled course"}</span>
                            <span className={styles.enrolledCourseBatches}>
                              {courseBatches.map((batch) => batch.name).join(" · ")}
                            </span>
                          </span>
                          <span aria-hidden="true" className={styles.courseCardArrow}>›</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No courses match these filters. Try another search or category.
                    </EmptyState>
                  )}
                </section>

                {selectedCourse && selectedBatch ? (
                  <section
                    aria-labelledby="course-details-title"
                    className={styles.courseDetailPanel}
                  >
                    <div className={styles.courseDetailHeader}>
                      <div className={styles.courseDetailIcon}>
                        {selectedCourse.course.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className={styles.courseDetailTitle}>
                        <p className={styles.sectionEyebrow}>ENROLLED COURSE</p>
                        <h2 id="course-details-title">{selectedCourse.course.name}</h2>
                        <p>
                          {selectedCourse.course.code || "Course code not provided"}
                          {selectedCourse.course.category
                            ? ` · ${selectedCourse.course.category}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className={styles.courseFactGrid}>
                      <CourseFact
                        label="Duration"
                        value={displayValue(selectedCourse.course.duration)}
                      />
                      <CourseFact
                        label="Batches"
                        value={String(selectedCourse.batches.length)}
                      />
                      <CourseFact label="Progress" value="Not tracked" />
                    </div>

                    <div className={styles.courseDescription}>
                      <h3>About this course</h3>
                      <p>
                        {displayValue(selectedCourse.course.description)}
                      </p>
                    </div>

                    <div className={styles.courseBatchSection}>
                      <div className={styles.coursePanelHeader}>
                        <div>
                          <h3>Your batches</h3>
                          <p>Select an enrolled batch to view its course content.</p>
                        </div>
                      </div>
                      <div className={styles.courseBatchList}>
                        {selectedCourse.batches.map((batch) => (
                          <button
                            aria-pressed={selectedBatch.id === batch.id}
                            className={`${styles.courseBatchButton} ${
                              selectedBatch.id === batch.id
                                ? styles.courseBatchButtonSelected
                                : ""
                            }`}
                            key={batch.id}
                            onClick={() => setSelectedBatchId(batch.id)}
                            type="button"
                          >
                            <strong>{batch.name}</strong>
                            <span>{batch.code || "Batch code not provided"}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={styles.courseContentSection}>
                      <div className={styles.coursePanelHeader}>
                        <div>
                          <h3>Course content</h3>
                          <p>
                            Content for {selectedBatch.name}
                          </p>
                        </div>
                      </div>
                      <div aria-label="Course content sections" className={styles.courseContentTabs}>
                        {([
                          ["modules", "Modules & lessons"],
                          ["resources", "Learning resources"],
                        ] as const).map(([tab, label]) => (
                          <button
                            aria-pressed={contentTab === tab}
                            className={`${styles.courseContentTab} ${
                              contentTab === tab ? styles.courseContentTabActive : ""
                            }`}
                            key={tab}
                            onClick={() => setContentTab(tab)}
                            type="button"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {contentTab === "modules" ? (
                        <EmptyState>
                          Course modules and lessons are not available in the Student learning records yet.
                        </EmptyState>
                      ) : selectedResources.length ? (
                        <div className={styles.resourceList}>
                          {selectedResources.map((resource) => (
                            <CourseResourceCard key={resource.id} resource={resource} />
                          ))}
                        </div>
                      ) : (
                        <EmptyState>
                          No Student-accessible learning resources are present for this course and batch in the local records.
                        </EmptyState>
                      )}
                      {contentTab === "resources" && selectedResources.length > 0 ? (
                        <Link
                          className={styles.courseDashboardLink}
                          href="/student/study-materials"
                        >
                          View all notes and downloads
                        </Link>
                      ) : null}
                      <p className={styles.courseProgressNote}>
                        Course progress is not shown because lesson completion data is not available.
                      </p>
                    </div>
                  </section>
                ) : (
                  <section className={styles.courseDetailPanel}>
                    <EmptyState>
                      Select an enrolled course to view its details and available content.
                    </EmptyState>
                  </section>
                )}
              </div>
              <footer className={styles.footer}>
                Course and batch details are read from your local Student enrollments.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="courses-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>MY COURSES</p>
              <h1 id="courses-error-title">Courses unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your courses…</strong>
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

function CourseResourceCard({ resource }: { resource: StudentResource }) {
  return (
    <article className={styles.resourceCard}>
      <div className={styles.resourceCardMain}>
        <span aria-hidden="true" className={styles.resourceMark}>PDF</span>
        <div className={styles.resourceCopy}>
          <strong>{resource.name}</strong>
          <span>
            {resource.subject} / {resource.chapter} / {resource.topic}
          </span>
          <small>
            {resource.type} · {resource.size}
            {resource.isDemo ? " · Demo resource" : ""}
          </small>
        </div>
      </div>
      <div className={styles.resourceActions}>
        <a
          className={styles.resourceDownloadButton}
          download
          href={resource.webPath}
        >
          Download
        </a>
      </div>
    </article>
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
