"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentProfileData,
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
    : "Unable to load your enrolled batches.";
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
  if (!value) return "Not provided";
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
}

function displayValue(value: string) {
  return value.trim() || "Not provided";
}

export default function StudentMyBatchesPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadBatches() {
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
        setProfile(buildStudentProfileData(service, session.studentId));
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }

    void loadBatches();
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

  const courses = profile
    ? Array.from(
        new Map(
          profile.enrollments.map(({ course }) => [course.id, course]),
        ).values(),
      )
    : [];
  const enrollments = profile
    ? profile.enrollments.filter(({ batch, course }) => {
        const matchesCourse = !courseId || course.id === courseId;
        const searchable = [
          batch.name,
          batch.code,
          course.name,
          course.code,
        ]
          .join(" ")
          .toLocaleLowerCase();
        return matchesCourse && searchable.includes(search.trim().toLocaleLowerCase());
      })
    : [];
  const selectedEnrollment =
    enrollments.find(({ batch }) => batch.id === selectedBatchId) ??
    enrollments[0];
  const enrolledCourseCount = courses.length;

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-batches-main">
        Skip to My Batches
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
            const isCurrent = item.id === "batches";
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
          <span>Only batches linked to your Student enrollments appear here.</span>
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
          {profile ? (
            <Link
              aria-label="Open My Profile"
              className={styles.topbarProfile}
              href="/student/my-profile"
            >
              <span aria-hidden="true" className={styles.profileAvatar}>
                {profile.student.photoDataUrl ? (
                  <img
                    alt=""
                    className={styles.topbarPhoto}
                    src={profile.student.photoDataUrl}
                  />
                ) : (
                  getInitials(profile.student.displayName)
                )}
              </span>
              <span className={styles.profileCopy}>
                <strong>{profile.student.displayName}</strong>
                <small>{profile.student.admissionNumber}</small>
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

        <main className={styles.content} id="student-batches-main" tabIndex={-1}>
          {profile ? (
            <>
              {error && <p className={styles.signOutError} role="alert">{error}</p>}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    My Batches
                  </p>
                  <p className={styles.eyebrow}>YOUR ENROLLMENTS</p>
                  <h1>My Batches</h1>
                  <p className={styles.pageDescription}>
                    Read-only batch details linked to your Student account.
                  </p>
                </div>
                <Link className={styles.courseDashboardLink} href="/student/dashboard">
                  Back to Dashboard
                </Link>
              </div>

              <section aria-label="Batch enrollment summary" className={styles.courseSummary}>
                <div>
                  <p className={styles.sectionEyebrow}>ENROLLMENT SUMMARY</p>
                  <h2>Your enrolled batches</h2>
                  <p>Only recorded enrollments for your Student account are included.</p>
                </div>
                <div className={styles.courseSummaryStats}>
                  <div>
                    <strong>{profile.enrollments.length}</strong>
                    <span>Enrolled batches</span>
                  </div>
                  <div>
                    <strong>{enrolledCourseCount}</strong>
                    <span>Enrolled courses</span>
                  </div>
                  <div>
                    <strong>Read-only</strong>
                    <span>Access mode</span>
                  </div>
                </div>
              </section>

              <section aria-label="Filter enrolled batches" className={styles.courseFilters}>
                <label className={styles.courseSearch}>
                  <span aria-hidden="true" className={styles.courseSearchMark}>⌕</span>
                  <span className={styles.visuallyHidden}>Search batches and courses</span>
                  <input
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search course, code, or batch"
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
                  {enrollments.length} of {profile.enrollments.length} batches
                </p>
              </section>

              <div className={styles.courseWorkspace}>
                <section
                  aria-labelledby="student-batch-list-title"
                  className={styles.courseListPanel}
                >
                  <div className={styles.coursePanelHeader}>
                    <div>
                      <h2 id="student-batch-list-title">Enrolled batches</h2>
                      <p>Batches linked to your account</p>
                    </div>
                    <span className={styles.courseCountBadge}>{enrollments.length}</span>
                  </div>
                  {profile.enrollments.length === 0 ? (
                    <EmptyState>
                      No batch enrollments are linked to your Student account yet.
                    </EmptyState>
                  ) : enrollments.length ? (
                    <div className={styles.courseCardList}>
                      {enrollments.map(({ batch, course }) => (
                        <button
                          aria-pressed={selectedEnrollment?.batch.id === batch.id}
                          className={`${styles.enrolledCourseCard} ${
                            selectedEnrollment?.batch.id === batch.id
                              ? styles.enrolledCourseCardSelected
                              : ""
                          }`}
                          key={batch.id}
                          onClick={() => setSelectedBatchId(batch.id)}
                          type="button"
                        >
                          <span aria-hidden="true" className={styles.courseMark}>
                            {course.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className={styles.enrolledCourseCopy}>
                            <strong>{batch.name}</strong>
                            <span>{course.name}</span>
                            <span className={styles.enrolledCourseBatches}>
                              {batch.code || "Batch code not provided"}
                            </span>
                          </span>
                          <span aria-hidden="true" className={styles.courseCardArrow}>›</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No batches match these filters. Try another search or course.
                    </EmptyState>
                  )}
                </section>

                {selectedEnrollment ? (
                  <section
                    aria-labelledby="student-batch-details-title"
                    className={styles.courseDetailPanel}
                  >
                    <div className={styles.courseDetailHeader}>
                      <div className={styles.courseDetailIcon}>
                        {selectedEnrollment.course.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className={styles.courseDetailTitle}>
                        <p className={styles.sectionEyebrow}>ENROLLED BATCH</p>
                        <h2 id="student-batch-details-title">
                          {selectedEnrollment.batch.name}
                        </h2>
                        <p>{selectedEnrollment.course.name}</p>
                      </div>
                    </div>
                    <div className={styles.courseFactGrid}>
                      <CourseFact
                        label="Course code"
                        value={displayValue(selectedEnrollment.course.code)}
                      />
                      <CourseFact
                        label="Batch code"
                        value={displayValue(selectedEnrollment.batch.code)}
                      />
                      <CourseFact
                        label="Start date"
                        value={displayDate(selectedEnrollment.batch.startDate)}
                      />
                      <CourseFact
                        label="End date"
                        value={displayDate(selectedEnrollment.batch.endDate)}
                      />
                    </div>
                    <div className={styles.courseDescription}>
                      <h3>Access</h3>
                      <p>
                        This view includes only your enrollment details. Batch rosters,
                        other Student records, and Teacher information are not shown.
                      </p>
                    </div>
                  </section>
                ) : (
                  <section className={styles.courseDetailPanel}>
                    <EmptyState>
                      Select an enrolled batch to view its recorded details.
                    </EmptyState>
                  </section>
                )}
              </div>
              <footer className={styles.footer}>
                Batch and course details are read from your local Student enrollments.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="batches-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>MY BATCHES</p>
              <h1 id="batches-error-title">Batches unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your batches…</strong>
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
