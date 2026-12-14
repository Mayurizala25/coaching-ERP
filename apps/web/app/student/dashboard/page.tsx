"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentDashboardData,
  buildStudentTimetableData,
  getStudentResultNotifications,
  type StudentResultNotification,
  type StudentDashboardData,
  type StudentTimetableClass,
} from "@coaching-erp/shared";

import { createBrowserAdminDataService } from "../../../lib/admin-data";
import {
  getCurrentPortalSession,
  getPortalPath,
  signOutPortalUser,
} from "../../../lib/portal-auth";
import { getStudentNavigation } from "../../../lib/student-navigation";
import StudentNavigationIcon from "../../../components/student/StudentNavigationIcon";
import styles from "./student-foundation.module.css";

const navigation = getStudentNavigation(true);

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load the Student dashboard.";
}

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatTime(value: string) {
  if (!value) return "Time to be announced";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(new Date(`${value}T12:00:00`));
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.emptyState}>
      <span aria-hidden="true" className={styles.emptyMark}>
        <StudentNavigationIcon name="information" size={16} />
      </span>
      <p>{children}</p>
    </div>
  );
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [classSchedule, setClassSchedule] = useState<StudentTimetableClass[]>([]);
  const [classScheduleError, setClassScheduleError] = useState("");
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [resultNotifications, setResultNotifications] = useState<StudentResultNotification[]>([]);

  useEffect(() => {
    let active = true;

    async function checkStudentSession() {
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
        setDashboard(
          buildStudentDashboardData(service, session.studentId, new Date(), storage),
        );
        setResultNotifications(
          getStudentResultNotifications(
            service.examResults.listPublishedForStudent(session.studentId),
          ),
        );
        try {
          const timetable = buildStudentTimetableData(
            service,
            session.studentId,
            storage,
          );
          setClassSchedule(timetable.classes);
        } catch (caught) {
          if (active) {
            setClassScheduleError(getErrorMessage(caught));
          }
        }
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }

    void checkStudentSession();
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

  const upcomingClasses = classSchedule.filter(
    ({ status }) => status === "Scheduled" || status === "In progress",
  );
  const verifiedUpcomingClassCount = upcomingClasses.filter(
    ({ isDemo }) => !isDemo,
  ).length;
  const verifiedUpcomingExamCount =
    dashboard?.upcomingExams.filter(({ isDemo }) => !isDemo).length ?? 0;

  return (
    <div className={styles.shell} data-open={isMobileOpen}>
      <a className={styles.skipLink} href="#student-main">
        Skip to dashboard
      </a>
      <aside
        aria-label="Student navigation"
        className={styles.sidebar}
        id="student-navigation"
      >
        <a aria-label="Skillora Institute ERP" className={styles.brand} href="#dashboard">
          <span aria-hidden="true" className={styles.brandMark}>
            <StudentNavigationIcon name="school" size={22} />
          </span>
          <span className={styles.brandCopy}>
            <strong>Skillora</strong>
            <small>Institute ERP</small>
          </span>
        </a>
        <p className={styles.workspaceLabel}>WORKSPACE</p>
        <div className={styles.identity}>
          <span aria-hidden="true" className={styles.identityAvatar}>
            <StudentNavigationIcon name="profile" size={18} />
          </span>
          <span>
            <strong>Student Portal</strong>
            <small>Learner access</small>
          </span>
        </div>
        <nav aria-label="Dashboard sections" className={styles.navigation}>
          <p className={styles.navigationHeading}>MAIN MENU</p>
          {navigation.map((item) => (
            <a
              aria-current={item.id === "dashboard" ? "page" : undefined}
              className={styles.navigationLink}
              href={item.href}
              key={item.id}
              onClick={() => setIsMobileOpen(false)}
            >
              <span aria-hidden="true" className={styles.navigationMark}>
                <StudentNavigationIcon name={item.icon} size={16} />
              </span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
        <div className={styles.sidebarFooter}>
          <strong>Personal learning space</strong>
          <span>Only your enrolled records are shown.</span>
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
            <MenuIcon />
          </button>
          {dashboard && (
            <a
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
            </a>
          )}
          <details className={styles.notificationMenu}>
            <summary aria-label="Notifications" className={styles.notificationButton}>
              <StudentNavigationIcon name="notifications" size={19} />
            </summary>
            <div className={styles.notificationPopover} role="status">
              <strong>Notifications</strong>
              {resultNotifications.length ? (
                resultNotifications.map((notification) => (
                  <p key={notification.id}>
                    <strong>{notification.title}</strong>: {notification.message}
                    <small>In-app update · Available</small>
                  </p>
                ))
              ) : (
                <p>No published result updates are available.</p>
              )}
            </div>
          </details>
          <button
            className={styles.signOut}
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            type="button"
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </header>

        <main className={styles.content} id="student-main" tabIndex={-1}>
          {dashboard ? (
            <>
              {error && (
                <p className={styles.signOutError} role="alert">
                  {error}
                </p>
              )}
              <div className={styles.pageHeading} id="dashboard">
                <div>
                  <p className={styles.breadcrumb}>Student <span>/</span> Dashboard</p>
                  <p className={styles.eyebrow}>Your learning overview</p>
                  <h1>Welcome, {dashboard.student.displayName}</h1>
                  <p className={styles.pageDescription}>
                    Your courses, progress, and upcoming learning activity.
                  </p>
                </div>
                <div className={styles.todayLabel}>
                  {new Intl.DateTimeFormat("en-IN", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  }).format(new Date())}
                </div>
              </div>

              <section
                aria-labelledby="profile-summary-title"
                className={styles.profileSummary}
              >
                <span aria-hidden="true" className={styles.profileSummaryAvatar}>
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
                <div className={styles.profileSummaryCopy}>
                  <p className={styles.sectionEyebrow}>PROFILE SUMMARY</p>
                  <h2 id="profile-summary-title">{dashboard.student.displayName}</h2>
                  <p>
                    {dashboard.student.currentClass || "Student"}
                    {dashboard.student.currentSchool
                      ? ` · ${dashboard.student.currentSchool}`
                      : ""}
                  </p>
                </div>
                <div className={styles.profileSummaryMeta}>
                  <span>Admission number</span>
                  <strong>{dashboard.student.admissionNumber}</strong>
                </div>
                {dashboard.courses[0] && (
                  <div className={styles.profileSummaryMeta}>
                    <span>Enrolled course</span>
                    <strong>{dashboard.courses[0].course.name}</strong>
                  </div>
                )}
              </section>

              <section aria-label="Student overview" className={styles.metrics}>
                <MetricCard
                  icon="attendance"
                  label="Overall attendance"
                  value={
                    dashboard.attendance.presentPercentage === null
                      ? "—"
                      : `${dashboard.attendance.presentPercentage}%`
                  }
                  detail={
                    dashboard.attendance.markedCount
                      ? dashboard.attendance.isDemo
                        ? `${dashboard.attendance.presentCount} of ${dashboard.attendance.markedCount} local demo records`
                        : `${dashboard.attendance.presentCount} of ${dashboard.attendance.markedCount} marked sessions`
                      : "No attendance recorded"
                  }
                  tone="purple"
                />
                <MetricCard
                  icon="courses"
                  label="Enrolled courses"
                  value={String(dashboard.courses.length)}
                  detail={`${dashboard.courses.reduce((count, item) => count + item.batches.length, 0)} enrolled batches`}
                  tone="blue"
                />
                <MetricCard
                  icon="classes"
                  label="Upcoming classes"
                  value={String(verifiedUpcomingClassCount)}
                  detail="Recorded sessions only"
                  tone="green"
                />
                <MetricCard
                  icon="exams"
                  label="Upcoming exams"
                  value={String(verifiedUpcomingExamCount)}
                  detail="Recorded exams only"
                  tone="amber"
                />
              </section>

              <div className={styles.dashboardGrid}>
                <DashboardSection
                  id="courses"
                  title="Enrolled courses"
                  subtitle="Courses and batches linked to your Student account"
                >
                  {dashboard.courses.length ? (
                    <div className={styles.courseList}>
                      {dashboard.courses.map(({ course, batches }) => (
                        <article className={styles.courseCard} key={course.id}>
                          <span aria-hidden="true" className={styles.courseMark}>
                            {course.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div className={styles.courseCopy}>
                            <strong>{course.name}</strong>
                            <span>{course.code || course.category || "Enrolled course"}</span>
                            <div className={styles.batchList}>
                              {batches.map((batch) => (
                                <span className={styles.batchTag} key={batch.id}>
                                  {batch.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No courses are linked to your Student account yet.
                    </EmptyState>
                  )}
                </DashboardSection>

                <DashboardSection
                  id="attendance"
                  title="Attendance"
                  subtitle="Your attendance summary"
                >
                  {dashboard.attendance.markedCount ? (
                    <div className={styles.attendanceSummary}>
                      <div className={styles.attendanceHeadline}>
                        <strong>{dashboard.attendance.presentPercentage}%</strong>
                        <span>
                          {dashboard.attendance.presentCount} present ·{" "}
                          {dashboard.attendance.absentCount} absent
                        </span>
                      </div>
                      <div
                        aria-label={`${dashboard.attendance.presentPercentage}% attendance`}
                        aria-valuemax={100}
                        aria-valuemin={0}
                        aria-valuenow={dashboard.attendance.presentPercentage ?? 0}
                        className={styles.progressTrack}
                        role="progressbar"
                      >
                        <span
                          className={styles.progressFill}
                          style={{
                            width: `${dashboard.attendance.presentPercentage}%`,
                          }}
                        />
                      </div>
                      <p className={styles.helperText}>
                        {dashboard.attendance.isDemo
                          ? "Sample figures from local demo data; not actual attendance."
                          : `Based on ${dashboard.attendance.markedCount} recorded sessions.`}
                      </p>
                    </div>
                  ) : (
                    <EmptyState>
                      Attendance will appear here after a session is recorded for
                      your enrolled batch.
                    </EmptyState>
                  )}
                </DashboardSection>

                <DashboardSection
                  id="classes"
                  title="Upcoming classes"
                  subtitle="Scheduled sessions for your enrolled batches"
                >
                  {classScheduleError ? (
                    <p className={styles.error} role="alert">
                      Timetable unavailable: {classScheduleError}
                    </p>
                  ) : upcomingClasses.length ? (
                    <div className={styles.activityList}>
                      {upcomingClasses.map((classItem) => (
                        <article className={styles.activityItem} key={classItem.id}>
                          <span aria-hidden="true" className={styles.dateBadge}>
                            <strong>{classItem.date.slice(8, 10)}</strong>
                            <small>
                              {new Intl.DateTimeFormat("en-IN", {
                                month: "short",
                              }).format(new Date(`${classItem.date}T00:00:00`))}
                            </small>
                          </span>
                          <span className={styles.activityCopy}>
                            <strong>{classItem.subject || classItem.courseName}</strong>
                            <small>
                              {classItem.courseName} · {classItem.batchName}
                              {classItem.isDemo ? " · Local demo data" : ""}
                            </small>
                          </span>
                          <time className={styles.activityTime}>
                            {formatTime(classItem.startTime)}
                          </time>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No upcoming classes are scheduled for your enrolled batches.
                    </EmptyState>
                  )}
                </DashboardSection>

                <DashboardSection
                  id="assignments"
                  title="Assignments"
                  subtitle="Assignments for your enrolled batches"
                >
                  {dashboard.assignments.length ? (
                    <div className={styles.activityList}>
                      {dashboard.assignments.map((assignment) => (
                        <article className={styles.activityItem} key={assignment.id}>
                          <span aria-hidden="true" className={styles.dateBadge}>
                            <strong>{assignment.dueDate.slice(8, 10)}</strong>
                            <small>
                              {new Intl.DateTimeFormat("en-IN", {
                                month: "short",
                              }).format(new Date(`${assignment.dueDate}T00:00:00`))}
                            </small>
                          </span>
                          <span className={styles.activityCopy}>
                            <strong>{assignment.title}</strong>
                            <small>
                              {assignment.courseName} · {assignment.batchName}
                              {assignment.isDemo ? " · Local demo data" : ""}
                            </small>
                          </span>
                          <time className={styles.activityTime}>
                            Due {formatShortDate(assignment.dueDate)}
                          </time>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No assignments are available for your enrolled batches.
                    </EmptyState>
                  )}
                </DashboardSection>

                <DashboardSection
                  id="exams"
                  title="Upcoming exams"
                  subtitle="Scheduled for your enrolled courses or batches"
                >
                  {dashboard.upcomingExams.length ? (
                    <div className={styles.activityList}>
                      {dashboard.upcomingExams.map(({ exam, courseName, batchName, isDemo }) => (
                        <article className={styles.activityItem} key={exam.id}>
                          <span aria-hidden="true" className={`${styles.dateBadge} ${styles.examDateBadge}`}>
                            <strong>{exam.examDate.slice(8, 10)}</strong>
                            <small>
                              {new Intl.DateTimeFormat("en-IN", {
                                month: "short",
                              }).format(new Date(`${exam.examDate}T00:00:00`))}
                            </small>
                          </span>
                          <span className={styles.activityCopy}>
                            <strong>{exam.name}</strong>
                            <small>
                              {courseName}
                              {batchName ? ` · ${batchName}` : ""}
                              {isDemo ? " · Local demo data" : ""}
                            </small>
                          </span>
                          <time className={styles.activityTime}>
                            {formatTime(exam.startTime)}
                          </time>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No upcoming exams are scheduled for your enrolled courses.
                    </EmptyState>
                  )}
                </DashboardSection>

                <DashboardSection
                  id="announcements"
                  title="Announcements"
                  subtitle="Updates for your learning community"
                  wide
                >
                  {dashboard.announcements.length ? (
                    <div className={styles.activityList}>
                      {dashboard.announcements.map((announcement) => (
                        <article className={styles.activityItem} key={announcement.id}>
                          <span aria-hidden="true" className={styles.dateBadge}>
                            <strong>{announcement.publishedAt.slice(8, 10)}</strong>
                            <small>
                              {new Intl.DateTimeFormat("en-IN", {
                                month: "short",
                              }).format(new Date(`${announcement.publishedAt}T00:00:00`))}
                            </small>
                          </span>
                          <span className={styles.activityCopy}>
                            <strong>{announcement.title}</strong>
                            <small>{announcement.message}</small>
                            <small>
                              {announcement.courseName} · {announcement.batchName}
                              {announcement.isDemo ? " · Local demo data" : ""}
                            </small>
                          </span>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>
                      No announcements are available for your enrolled batches.
                    </EmptyState>
                  )}
                </DashboardSection>

                <section
                  aria-labelledby="quick-links-title"
                  className={`${styles.panel} ${styles.quickLinksPanel}`}
                  id="quick-links"
                >
                  <div className={styles.panelHeader}>
                    <div>
                      <h2 id="quick-links-title">Quick links</h2>
                      <p>Jump to a section of your dashboard</p>
                    </div>
                  </div>
                  <div className={styles.quickLinks}>
                    {navigation.slice(1).map((item) => (
                      <a className={styles.quickLink} href={item.href} key={item.id}>
                        <span aria-hidden="true">
                          <StudentNavigationIcon name={item.icon} size={15} />
                        </span>
                        {item.label}
                        <span aria-hidden="true" className={styles.quickArrow}>→</span>
                      </a>
                    ))}
                  </div>
                </section>
              </div>

              <footer className={styles.footer}>
                Skillora Institute ERP · Student records are scoped to your
                account; local demo records are labelled.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="dashboard-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>Student Dashboard</p>
              <h1 id="dashboard-error-title">Dashboard unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your Student dashboard…</strong>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: "attendance" | "courses" | "classes" | "exams";
  label: string;
  value: string;
  detail: string;
  tone: "purple" | "blue" | "green" | "amber";
}) {
  return (
    <article className={styles.metricCard}>
      <span className={`${styles.metricIcon} ${styles[tone]}`} aria-hidden="true">
        <StudentNavigationIcon name={icon} size={20} />
      </span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function DashboardSection({
  id,
  title,
  subtitle,
  children,
  wide = false,
}: {
  id: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`${styles.panel} ${wide ? styles.widePanel : ""}`}
      id={id}
    >
      <div className={styles.panelHeader}>
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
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
