"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentResources,
  buildStudentDashboardData,
  filterStudentResources,
  type StudentResource,
  type StudentResourceType,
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
import styles from "../dashboard/student-foundation.module.css";

const navigation = getStudentNavigation();

const resourceTypes = ["PDF notes", "DPPs", "Worksheets", "Study materials"];

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load your enrolled courses and resources.";
}

export default function StudentStudyMaterialsPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [previewResource, setPreviewResource] = useState<StudentResource | null>(null);

  useEffect(() => {
    let active = true;

    async function loadResources() {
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

    void loadResources();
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

  const selectedCourse =
    dashboard?.courses.find(({ course }) => course.id === selectedCourseId) ??
    dashboard?.courses[0];
  const selectedBatch =
    selectedCourse?.batches.find((batch) => batch.id === selectedBatchId) ??
    selectedCourse?.batches[0];
  const enrolledBatchCount =
    dashboard?.courses.reduce((total, item) => total + item.batches.length, 0) ?? 0;
  const hasFilters = Boolean(search.trim() || resourceType);
  const allResources =
    selectedCourse && selectedBatch
      ? buildStudentResources(
          dashboard?.student ?? { admissionNumber: "" },
          selectedCourse.course,
          selectedBatch,
        )
      : [];
  const filteredResources = filterStudentResources(allResources, {
    search,
    type: resourceType as StudentResourceType | "",
    courseId: selectedCourse?.course.id,
    batchId: selectedBatch?.id,
  });

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-resources-main">
        Skip to Notes & Downloads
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
            const isCurrent = item.id === "resources";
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
          <span>Only resources for your enrolled courses and batches can appear here.</span>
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
                {dashboard.student.displayName.slice(0, 1).toUpperCase()}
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

        <main className={styles.content} id="student-resources-main" tabIndex={-1}>
          {dashboard ? (
            <>
              {error && <p className={styles.signOutError} role="alert">{error}</p>}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    Notes &amp; Downloads
                  </p>
                  <p className={styles.eyebrow}>YOUR LEARNING</p>
                  <h1>Notes &amp; Downloads</h1>
                  <p className={styles.pageDescription}>
                    Find published learning resources for your enrolled courses and batches.
                  </p>
                </div>
                <Link className={styles.courseDashboardLink} href="/student/dashboard">
                  Back to Dashboard
                </Link>
              </div>

              <section aria-label="Learning resources summary" className={styles.courseSummary}>
                <div>
                  <p className={styles.sectionEyebrow}>LEARNING RESOURCES</p>
                  <h2>Your course materials</h2>
                  <p>Only records linked to your Student enrollments are included.</p>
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
                    <strong>{allResources.length}</strong>
                    <span>Available files</span>
                  </div>
                </div>
              </section>

              <section aria-label="Search and filter resources" className={styles.courseFilters}>
                <label className={styles.courseSearch}>
                  <span aria-hidden="true" className={styles.courseSearchMark}>⌕</span>
                  <span className={styles.visuallyHidden}>
                    Search notes, subjects, chapters, or topics
                  </span>
                  <input
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search notes, subject, chapter, or topic"
                    type="search"
                    value={search}
                  />
                </label>
                <label className={styles.courseCategoryFilter}>
                  <span className={styles.visuallyHidden}>Filter by resource type</span>
                  <select
                    onChange={(event) => setResourceType(event.target.value)}
                    value={resourceType}
                  >
                    <option value="">All resource types</option>
                    {resourceTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <p className={styles.courseFilterCount}>
                  {filteredResources.length} Student-accessible{" "}
                  {filteredResources.length === 1 ? "file" : "files"}
                </p>
              </section>

              <div className={styles.courseWorkspace}>
                <section
                  aria-labelledby="enrolled-courses-title"
                  className={styles.courseListPanel}
                >
                  <div className={styles.coursePanelHeader}>
                    <div>
                      <h2 id="enrolled-courses-title">Your enrolled courses</h2>
                      <p>Select a course to see its resource availability</p>
                    </div>
                    <span className={styles.courseCountBadge}>{dashboard.courses.length}</span>
                  </div>
                  {dashboard.courses.length ? (
                    <div className={styles.courseCardList}>
                      {dashboard.courses.map(({ course, batches }) => (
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
                            setSelectedBatchId(batches[0]?.id ?? "");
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
                              {batches.map((batch) => batch.name).join(" · ")}
                            </span>
                          </span>
                          <span aria-hidden="true" className={styles.courseCardArrow}>›</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No course or batch enrollments are linked to your Student account yet.
                    </EmptyState>
                  )}
                </section>

                <section
                  aria-label="Course resources"
                  className={styles.courseDetailPanel}
                >
                  {selectedCourse && selectedBatch ? (
                    <>
                      <div className={styles.courseDetailHeader}>
                        <div className={styles.courseDetailIcon}>
                          {selectedCourse.course.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div className={styles.courseDetailTitle}>
                          <p className={styles.sectionEyebrow}>ENROLLED COURSE</p>
                          <h2 id="resource-results-title">{selectedCourse.course.name}</h2>
                          <p>{selectedBatch.name}</p>
                        </div>
                      </div>
                      <div className={styles.courseBatchSection}>
                        <div className={styles.coursePanelHeader}>
                          <div>
                            <h3>Your batches</h3>
                            <p>Resources are restricted to your enrolled batches.</p>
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
                            <h3>Course resources</h3>
                            <p>Organized by Course, Subject, Chapter, and Topic.</p>
                          </div>
                        </div>
                        {filteredResources.length ? (
                          <div className={styles.resourceList}>
                            {filteredResources.map((resource) => (
                              <article className={styles.resourceCard} key={resource.id}>
                                <div className={styles.resourceCardMain}>
                                  <span aria-hidden="true" className={styles.resourceMark}>PDF</span>
                                  <div className={styles.resourceCopy}>
                                    <strong>{resource.name}</strong>
                                    <span>
                                      {resource.subject} / {resource.chapter} / {resource.topic}
                                    </span>
                                    <small>
                                      {resource.format} · {resource.size} · Uploaded {resource.uploadDate}
                                    </small>
                                  </div>
                                </div>
                                <div className={styles.resourceActions}>
                                  <button
                                    className={styles.resourcePreviewButton}
                                    onClick={() => setPreviewResource(resource)}
                                    type="button"
                                  >
                                    Preview
                                  </button>
                                  <a
                                    className={styles.resourceDownloadButton}
                                    download
                                    href={resource.webPath}
                                  >
                                    Download
                                  </a>
                                </div>
                              </article>
                            ))}
                          </div>
                        ) : (
                          <EmptyState>
                            {hasFilters
                              ? "No published Student resources are available to match these filters."
                              : "No Student-published notes or downloads are available for this course and batch."}
                          </EmptyState>
                        )}
                      </div>
                    </>
                  ) : (
                    <EmptyState>
                      Select an enrolled course to view its published resources.
                    </EmptyState>
                  )}
                </section>
              </div>
              {previewResource && (
                <div
                  aria-label={`${previewResource.name} preview`}
                  aria-modal="true"
                  className={styles.resourcePreviewModal}
                  role="dialog"
                >
                  <div className={styles.resourcePreviewDialog}>
                    <div className={styles.resourcePreviewHeader}>
                      <div>
                        <strong>{previewResource.name}</strong>
                        <small>
                          {previewResource.subject} · {previewResource.chapter}
                        </small>
                      </div>
                      <button
                        aria-label="Close preview"
                        className={styles.resourcePreviewClose}
                        onClick={() => setPreviewResource(null)}
                        type="button"
                      >
                        ×
                      </button>
                    </div>
                    <iframe
                      className={styles.resourcePreviewFrame}
                      src={previewResource.webPath}
                      title={previewResource.name}
                    />
                  </div>
                </div>
              )}
              <footer className={styles.footer}>
                File details and actions are limited to verified Student-accessible PDFs.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="resources-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>NOTES &amp; DOWNLOADS</p>
              <h1 id="resources-error-title">Resources unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your learning resources…</strong>
            </div>
          )}
        </main>
      </div>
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
    <svg
      aria-hidden="true"
      fill="none"
      height="18"
      viewBox="0 0 20 20"
      width="18"
    >
      <path
        d="M3.5 5.5h13m-13 4.5h13m-13 4.5h13"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}
