"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildFeeReceiptHtml,
  buildStudentFees,
  type PersonRecord,
  type StudentFeeView,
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
  return error instanceof Error ? error.message : "Unable to load your fee records.";
}

function formatDate(value: string) {
  const parsed = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.emptyState}>
      <span aria-hidden="true" className={styles.emptyMark}>···</span>
      <p>{children}</p>
    </div>
  );
}

export default function StudentFeesReceiptsPage() {
  const router = useRouter();
  const [student, setStudent] = useState<PersonRecord | null>(null);
  const [fees, setFees] = useState<StudentFeeView[] | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadFees() {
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
        const profile = service.students.get(session.studentId);
        const studentFees = buildStudentFees(service, session.studentId);
        setStudent(profile);
        setFees(studentFees);
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      }
    }

    void loadFees();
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

  function printReceipt(fee: StudentFeeView) {
    if (!student || !fee.receiptReference || !fee.paidAt) {
      setError("A receipt is available only after payment is confirmed.");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setError("Allow pop-ups to open and print your receipt.");
      return;
    }

    try {
      printWindow.opener = null;
      printWindow.document.write(
        buildFeeReceiptHtml({
          studentName: student.displayName,
          description: fee.description,
          amount: fee.paidAmount.toFixed(2),
          paidAt: fee.paidAt,
          receiptReference: fee.receiptReference,
        }),
      );
      printWindow.document.close();
      printWindow.focus();
      setError("");
      window.setTimeout(() => {
        if (!printWindow.closed) printWindow.print();
      }, 100);
    } catch (caught) {
      printWindow.close();
      setError(
        `Unable to open receipt: ${
          caught instanceof Error ? caught.message : "Please try again."
        }`,
      );
    }
  }

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-fees-main">
        Skip to Fees & Receipts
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
          {navigation.map((item) => (
            <Link
              aria-current={item.id === "fees" ? "page" : undefined}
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
          <span>Only fee records linked to your Student account are shown.</span>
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
            <span aria-hidden="true">☰</span>
          </button>
          {student ? (
            <Link
              aria-label="Open My Profile"
              className={styles.topbarProfile}
              href="/student/my-profile"
            >
              <span aria-hidden="true" className={styles.profileAvatar}>
                {student.displayName.slice(0, 1).toUpperCase()}
              </span>
              <span className={styles.profileCopy}>
                <strong>{student.displayName}</strong>
                <small>{student.admissionNumber}</small>
              </span>
            </Link>
          ) : <span className={styles.topbarProfile} />}
          <button
            className={styles.signOut}
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            type="button"
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </header>
        <main className={styles.content} id="student-fees-main" tabIndex={-1}>
          {student ? (
            <>
              {error && <p className={styles.signOutError} role="alert">{error}</p>}
              <div className={styles.pageHeading}>
                <div>
                  <p className={styles.breadcrumb}>
                    <Link href="/student/dashboard">Student</Link>
                    <span>/</span>
                    Fees &amp; Receipts
                  </p>
                  <p className={styles.eyebrow}>YOUR ACCOUNT</p>
                  <h1>Fees &amp; Receipts</h1>
                  <p className={styles.pageDescription}>
                    View your fee records and confirmed payment receipts.
                  </p>
                </div>
                <Link
                  className={styles.courseDashboardLink}
                  href="/student/dashboard"
                >
                  Back to Dashboard
                </Link>
              </div>

              {fees ? (
                <section aria-labelledby="student-fees-title" className={styles.resultPanel}>
                  <div className={styles.coursePanelHeader}>
                    <div>
                      <h2 id="student-fees-title">Your fee records</h2>
                      <p>Only fees linked to your Student account are shown.</p>
                    </div>
                    <span className={styles.courseCountBadge}>{fees.length}</span>
                  </div>
                  {fees.length ? (
                    <div className={styles.resultHistory}>
                      {fees.map((fee) => (
                        <article className={styles.resultCard} key={fee.id}>
                          <div className={styles.resultCardHeader}>
                            <div>
                              <p className={styles.sectionEyebrow}>ONE-TIME FEE</p>
                              <h3>{fee.description}</h3>
                              <time dateTime={fee.createdAt}>
                                Recorded {formatDate(fee.createdAt)}
                              </time>
                            </div>
                            <div className={styles.resultScore}>
                              <strong>₹{fee.netAmount.toFixed(2)}</strong>
                              <span>{fee.outstandingAmount === 0 && fee.paidAmount > 0 ? "Paid" : fee.paidAmount > 0 ? "Partially paid" : "Outstanding"}</span>
                            </div>
                          </div>
                          <div className={styles.resultSubjectList}>
                            <div className={styles.resultSubjectRow}><span>Paid</span><strong>₹{fee.paidAmount.toFixed(2)}</strong></div>
                            <div className={styles.resultSubjectRow}><span>Outstanding</span><strong>₹{fee.outstandingAmount.toFixed(2)}</strong></div>
                          </div>
                          {fee.receiptReference && fee.paidAt ? (
                            <>
                              <div className={styles.resultSubjectList}>
                                <div className={styles.resultSubjectRow}>
                                  <span>Payment confirmed</span>
                                  <strong>{formatDate(fee.paidAt)}</strong>
                                </div>
                                <div className={styles.resultSubjectRow}>
                                  <span>Receipt reference</span>
                                  <strong style={{ overflowWrap: "anywhere" }}>
                                    {fee.receiptReference}
                                  </strong>
                                </div>
                              </div>
                              <button
                                className={styles.courseDashboardLink}
                                onClick={() => printReceipt(fee)}
                                type="button"
                              >
                                Print receipt
                              </button>
                            </>
                          ) : fee.status === "paid" ? (
                            <p className={styles.signOutError} role="alert">
                              Receipt details are unavailable for this payment record.
                            </p>
                          ) : (
                            <p className={styles.resultPublished}>
                              A receipt is available after payment is confirmed.
                            </p>
                          )}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState>No fee records are available for your account yet.</EmptyState>
                  )}
                </section>
              ) : (
                <section className={styles.statusCard} role="status">
                  <span aria-hidden="true" className={styles.loadingMark}>S</span>
                  <strong>Loading your fee records…</strong>
                </section>
              )}
              <footer className={styles.footer}>
                Fee records are read-only. Contact the institute if you have a
                question about a payment.
              </footer>
            </>
          ) : error ? (
            <section className={styles.statusCard}>
              <p className={styles.eyebrow}>FEES &amp; RECEIPTS</p>
              <h1>Fees unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your fee records…</strong>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
