"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getStudentResultNotifications,
  type PersonRecord,
  type StudentResultNotification,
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

export default function StudentNotificationsPage() {
  const router = useRouter();
  const [student, setStudent] = useState<PersonRecord | null>(null);
  const [notifications, setNotifications] = useState<StudentResultNotification[]>([]);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadNotifications() {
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
        setStudent(service.students.get(session.studentId));
        setNotifications(
          getStudentResultNotifications(
            service.examResults.listPublishedForStudent(session.studentId),
          ),
        );
      } catch (caught) {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Unable to load notifications.");
        }
      }
    }
    void loadNotifications();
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
      setError(caught instanceof Error ? caught.message : "Unable to sign out.");
      setIsSigningOut(false);
    }
  }

  return (
    <div className={styles.shell} data-open={isMobileOpen}>
      <aside aria-label="Student navigation" className={styles.sidebar} id="student-navigation">
        <Link aria-label="Skillora Institute ERP" className={styles.brand} href="/student/dashboard">
          <span aria-hidden="true" className={styles.brandMark}>S</span>
          <span className={styles.brandCopy}><strong>Skillora</strong><small>Institute ERP</small></span>
        </Link>
        <p className={styles.workspaceLabel}>WORKSPACE</p>
        <nav aria-label="Student portal" className={styles.navigation}>
          {navigation.map((item) => (
            <Link
              aria-current={item.id === "notifications" ? "page" : undefined}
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
          ))}
        </nav>
      </aside>
      {isMobileOpen && (
        <button aria-label="Close navigation" className={styles.scrim} onClick={() => setIsMobileOpen(false)} type="button" />
      )}
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <button
            aria-controls="student-navigation"
            aria-expanded={isMobileOpen}
            aria-label="Open Student navigation"
            className={styles.menuButton}
            onClick={() => setIsMobileOpen((open) => !open)}
            type="button"
          >
            ☰
          </button>
          {student && (
            <Link aria-label="Open My Profile" className={styles.topbarProfile} href="/student/my-profile">
              <span aria-hidden="true" className={styles.profileAvatar}>{student.displayName.slice(0, 1).toUpperCase()}</span>
              <span className={styles.profileCopy}><strong>{student.displayName}</strong><small>{student.admissionNumber}</small></span>
            </Link>
          )}
          <button className={styles.signOut} disabled={isSigningOut} onClick={() => void handleSignOut()} type="button">
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </header>
        <main className={styles.content} id="student-notifications-main">
          <div className={styles.pageHeading}>
            <div>
              <p className={styles.eyebrow}>COMMUNICATION</p>
              <h1>Notification Center</h1>
              <p className={styles.pageDescription}>In-app updates derived from your own published records.</p>
            </div>
          </div>
          {error && <p className={styles.signOutError} role="alert">{error}</p>}
          <section className={styles.coursePanel}>
            <div className={styles.coursePanelHeader}>
              <div><h2>Published results</h2><p>Student-only in-app updates</p></div>
              <span className={styles.courseCountBadge}>{notifications.length}</span>
            </div>
            {notifications.length ? notifications.map((notification) => (
              <article className={styles.courseCard} key={notification.id}>
                <strong>{notification.title}</strong>
                <p>{notification.message}</p>
                <small>In-app · Available · {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(notification.publishedAt))}</small>
              </article>
            )) : (
              <div className={styles.emptyState}><span aria-hidden="true">···</span><p>No published result updates are available.</p></div>
            )}
          </section>
          <section className={styles.coursePanel}>
            <h2>External notification status</h2>
            <p className={styles.pageDescription}>Fee reminders, attendance alerts, Parent result notices, WhatsApp delivery, and template sends remain unavailable until their approval and provider configuration are completed. No external message is sent by this application.</p>
          </section>
        </main>
      </div>
    </div>
  );
}
