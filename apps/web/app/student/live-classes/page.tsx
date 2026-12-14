"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentDashboardData,
  TEACHER_LIVE_CLASS_STORAGE_KEY,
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
import { getStudentThemeStyle } from "../../../lib/portal-theme";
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

export default function StudentLiveClassesPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [liveClasses, setLiveClasses] = useState<StudentLiveClass[] | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let currentStudentId = "";

    function refreshClasses() {
      if (!currentStudentId) return;
      try {
        setLiveClasses(
          loadStudentLiveClasses(currentStudentId).filter(({ joinUrl }) => Boolean(joinUrl)),
        );
      } catch (caught) {
        setError(getErrorMessage(caught));
      }
    }
    function handleStorage(event: StorageEvent) {
      if (event.key === TEACHER_LIVE_CLASS_STORAGE_KEY) refreshClasses();
    }
    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", refreshClasses);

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
        currentStudentId = session.studentId;
        const sessions = loadStudentLiveClasses(session.studentId);
        if (!active) return;
        setDashboard(studentDashboard);
        setLiveClasses(sessions.filter(({ joinUrl }) => Boolean(joinUrl)));
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }

    void loadLiveClasses();
    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", refreshClasses);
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

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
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
                  <p className={styles.eyebrow}>YOUR CLASSES</p>
                  <h1>Live Classes</h1>
                </div>
              </div>
              {liveClasses.length ? (
                <section aria-label="Published live classes" className={styles.courseCardList}>
                  {liveClasses.map((session) => (
                    <article className={styles.courseDetailPanel} key={session.id}>
                      <h2>{session.title}</h2>
                      <a
                        className={styles.studentExternalLink}
                        href={session.joinUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {session.joinUrl}
                        <span aria-hidden="true">↗</span>
                      </a>
                    </article>
                  ))}
                </section>
              ) : (
                <p className={styles.emptyState}>
                  No live class links have been shared with your enrolled batches.
                </p>
              )}
            </>          ) : error ? (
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
