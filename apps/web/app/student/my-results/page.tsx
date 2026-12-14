"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildStudentResults,
  type PersonRecord,
  type StudentTestResult,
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
  return error instanceof Error ? error.message : "Unable to load your test results.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.emptyState}>
      <span aria-hidden="true" className={styles.emptyMark}>···</span>
      <p>{children}</p>
    </div>
  );
}

export default function StudentResultsPage() {
  const router = useRouter();
  const [student, setStudent] = useState<PersonRecord | null>(null);
  const [results, setResults] = useState<StudentTestResult[]>([]);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadResults() {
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
        setResults(buildStudentResults(service, session.studentId));
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }
    void loadResults();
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

  const average = results.length
    ? results.reduce((sum, result) => sum + result.percentage, 0) / results.length
    : null;
  const latest = results.at(-1);

  return (
    <div className={styles.shell} data-open={isMobileOpen}>
      <a className={styles.skipLink} href="#student-results-main">Skip to Test Results</a>
      <aside aria-label="Student navigation" className={styles.sidebar} id="student-navigation">
        <Link aria-label="Skillora Institute ERP" className={styles.brand} href="/student/dashboard">
          <span aria-hidden="true" className={styles.brandMark}>S</span>
          <span className={styles.brandCopy}><strong>Skillora</strong><small>Institute ERP</small></span>
        </Link>
        <p className={styles.workspaceLabel}>WORKSPACE</p>
        <div className={styles.identity}>
          <span aria-hidden="true" className={styles.identityAvatar}>S</span>
          <span><strong>Student Portal</strong><small>Learner access</small></span>
        </div>
        <nav aria-label="Student portal" className={styles.navigation}>
          <p className={styles.navigationHeading}>MAIN MENU</p>
          {navigation.map((item) => (
            <Link
              aria-current={item.id === "results" ? "page" : undefined}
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
        <div className={styles.sidebarFooter}>
          <strong>Personal learning space</strong>
          <span>Only published results for your own enrolled courses can appear here.</span>
        </div>
      </aside>
      {isMobileOpen && (
        <button aria-label="Close navigation" className={styles.scrim} onClick={() => setIsMobileOpen(false)} type="button" />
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
            <span aria-hidden="true">☰</span>
          </button>
          {student ? (
            <Link aria-label="Open My Profile" className={styles.topbarProfile} href="/student/my-profile">
              <span aria-hidden="true" className={styles.profileAvatar}>{student.displayName.slice(0, 1).toUpperCase()}</span>
              <span className={styles.profileCopy}><strong>{student.displayName}</strong><small>{student.admissionNumber}</small></span>
            </Link>
          ) : <span className={styles.topbarProfile} />}
          <button className={styles.signOut} disabled={isSigningOut} onClick={() => void handleSignOut()} type="button">
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </header>
        <main className={styles.content} id="student-results-main" tabIndex={-1}>
          {student ? (
            <>
              {error && <p className={styles.signOutError} role="alert">{error}</p>}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}><Link href="/student/dashboard">Student</Link><span>/</span>Test Results</p>
                  <p className={styles.eyebrow}>YOUR LEARNING</p>
                  <h1>Test Results</h1>
                  <p className={styles.pageDescription}>Review published marks and track your test performance.</p>
                </div>
                <Link className={styles.courseDashboardLink} href="/student/dashboard">Back to Dashboard</Link>
              </div>

              {results.length ? (
                <>
                  <section aria-label="Results summary" className={styles.courseSummary}>
                    <div>
                      <p className={styles.sectionEyebrow}>TEST PERFORMANCE</p>
                      <h2>Your results overview</h2>
                      <p>Published assessments from courses and batches linked to your enrollment.</p>
                    </div>
                    <div className={styles.courseSummaryStats}>
                      <div><strong>{results.length}</strong><span>Tests</span></div>
                      <div><strong>{average?.toFixed(1)}%</strong><span>Average score</span></div>
                      <div><strong>{latest?.totalMarks}/{latest?.maxMarks}</strong><span>Latest score</span></div>
                    </div>
                  </section>
                  {results.some(({ isDemo }) => isDemo) && (
                    <p className={styles.resultDemoNotice} role="note">
                      Demo results for STU-DEMO-001 · Fictional sample marks, shown for demonstration only.
                    </p>
                  )}
                  <section aria-labelledby="student-performance-title" className={styles.resultPanel}>
                    <div className={styles.coursePanelHeader}>
                      <div><h2 id="student-performance-title">Performance history</h2><p>Overall percentage by test</p></div>
                    </div>
                    <div className={styles.performanceChart}>
                      {results.map((result) => (
                        <div className={styles.performanceRow} key={result.id}>
                          <span>{formatDate(result.date)}</span>
                          <div
                            aria-label={`${result.name}: ${result.percentage}%`}
                            aria-valuemax={100}
                            aria-valuemin={0}
                            aria-valuenow={result.percentage}
                            className={styles.performanceTrack}
                            role="progressbar"
                          >
                            <span className={styles.performanceFill} style={{ width: `${result.percentage}%` }} />
                          </div>
                          <strong>{result.percentage}%</strong>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section aria-labelledby="student-test-history-title" className={styles.resultPanel}>
                    <div className={styles.coursePanelHeader}>
                      <div><h2 id="student-test-history-title">Test history</h2><p>Marks and total scores</p></div>
                      <span className={styles.courseCountBadge}>{results.length}</span>
                    </div>
                    <div className={styles.resultHistory}>
                      {results.slice().reverse().map((result) => (
                        <article className={styles.resultCard} key={result.id}>
                          <div className={styles.resultCardHeader}>
                            <div>
                              <p className={styles.sectionEyebrow}>{result.courseName} · {result.batchName}</p>
                              <h3>{result.name}</h3>
                              <time dateTime={result.date}>{formatDate(result.date)}</time>
                            </div>
                            <div className={styles.resultScore}>
                              <strong>{result.totalMarks}<small>/{result.maxMarks}</small></strong>
                              <span>{result.percentage}%</span>
                            </div>
                          </div>
                          <div className={styles.resultSubjectList}>
                            {result.subjects.map((subject) => (
                              <div className={styles.resultSubjectRow} key={subject.subject}>
                                <span>{subject.subject}</span><strong>{subject.marks}/{subject.maxMarks}</strong>
                              </div>
                            ))}
                          </div>
                          <span className={styles.resultPublished}>
                            {result.isDemo ? "Published · Demo" : "Published"}
                          </span>
                        </article>
                      ))}
                    </div>
                  </section>
                </>
              ) : (
                <section aria-label="No published results" className={styles.resultPanel}>
                  <div className={styles.coursePanelHeader}><div><h2>Your test results</h2><p>Published marks from enrolled courses</p></div></div>
                  <EmptyState>No published test results are available for your enrolled courses yet.</EmptyState>
                </section>
              )}
              <footer className={styles.footer}>Results appear here only after they are published for your Student account.</footer>
            </>
          ) : error ? (
            <section className={styles.statusCard}><p className={styles.eyebrow}>TEST RESULTS</p><h1>Results unavailable</h1><p className={styles.error} role="alert">{error}</p></section>
          ) : (
            <div className={styles.statusCard} role="status"><span aria-hidden="true" className={styles.loadingMark}>S</span><strong>Loading your test results…</strong></div>
          )}
        </main>
      </div>
    </div>
  );
}
