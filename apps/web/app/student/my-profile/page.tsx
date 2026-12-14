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
    : "Unable to load the Student profile.";
}

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(value: string) {
  if (!value) return "Not provided";
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(parsed);
}

function displayValue(value: string) {
  return value.trim() || "Not provided";
}

export default function StudentMyProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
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

    void loadProfile();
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

  const guardians = profile
    ? profile.student.guardians.length
      ? profile.student.guardians
      : profile.student.guardianName || profile.student.guardianEmail || profile.student.guardianPhone
        ? [{
            id: "primary-guardian",
            name: profile.student.guardianName,
            relation: "Guardian",
            phone: profile.student.guardianPhone,
            email: profile.student.guardianEmail,
            occupation: "",
            isPrimaryContact: true,
            canPickup: false,
          }]
        : []
    : [];

  return (
    <div
      className={styles.shell}
      data-open={isMobileOpen}
      style={getStudentThemeStyle()}
    >
      <a className={styles.skipLink} href="#student-profile-main">
        Skip to profile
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
            const isCurrent = item.id === "profile";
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
          <span>Only your own profile and enrollments are shown.</span>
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
              aria-label="Return to Student Dashboard"
              className={styles.topbarProfile}
              href="/student/dashboard"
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

        <main className={styles.content} id="student-profile-main" tabIndex={-1}>
          {profile ? (
            <>
              {error && (
                <p className={styles.signOutError} role="alert">{error}</p>
              )}
              <div className={styles.profileHeading}>
                <p className={styles.breadcrumb}>
                  <Link href="/student/dashboard">Student</Link>
                  <span>/</span>
                  My Profile
                </p>
                <p className={styles.eyebrow}>YOUR ACCOUNT</p>
                <h1>My Profile</h1>
                <p className={styles.pageDescription}>
                  Your personal, contact, education, admission, and enrollment details.
                </p>
              </div>

              <section
                aria-labelledby="student-profile-name"
                className={styles.profileHeroCard}
              >
                <div
                  aria-label={
                    profile.student.photoDataUrl
                      ? `${profile.student.displayName} profile photo`
                      : "No profile photo on file"
                  }
                  className={styles.profilePhoto}
                  role="img"
                >
                  {profile.student.photoDataUrl ? (
                    <img alt="" src={profile.student.photoDataUrl} />
                  ) : (
                    getInitials(profile.student.displayName)
                  )}
                </div>
                <div className={styles.profileHeroCopy}>
                  <span
                    className={styles.profileAccountTag}
                    data-state={profile.student.accountState}
                  >
                    <span aria-hidden="true" className={styles.profileAccountDot} />
                    {profile.student.accountState === "active"
                      ? "Active account"
                      : profile.student.accountState}
                  </span>
                  <h2 id="student-profile-name">{profile.student.displayName}</h2>
                  <p className={styles.profileHeroMeta}>
                    {profile.student.admissionNumber || "Admission number not provided"}
                    {profile.enrollments.length
                      ? ` · ${profile.enrollments
                          .map(({ course }) => course.name)
                          .filter((name, index, names) => names.indexOf(name) === index)
                          .join(", ")}`
                      : ""}
                  </p>
                  <p className={styles.profileHeroMeta}>
                    {profile.student.photoDataUrl
                      ? "Profile photo"
                      : "No profile photo on file"}
                  </p>
                </div>
                <Link
                  className={styles.quickLink}
                  href="/student/dashboard"
                >
                  Back to Dashboard
                </Link>
              </section>

              <p className={styles.profileReadOnlyNotice} role="status">
                Details come from your Student record. Contact your institute to correct information; login credentials are never displayed here.
              </p>

              <div className={styles.profileSections}>
                <ProfilePanel mark="P" title="Personal information">
                  <div className={styles.profileFieldGrid}>
                    <ProfileField label="Full name" value={profile.student.displayName} />
                    <ProfileField
                      label="Date of birth"
                      value={formatDate(profile.student.dateOfBirth)}
                    />
                    <ProfileField
                      label="Gender"
                      value={displayValue(profile.student.gender)}
                    />
                    <ProfileField
                      label="Blood group"
                      value={displayValue(profile.student.bloodGroup)}
                    />
                    <ProfileField
                      className={styles.profileFieldWide}
                      label="Address"
                      value={displayValue(profile.student.address)}
                    />
                    <ProfileField label="City" value={displayValue(profile.student.city)} />
                    <ProfileField label="State" value={displayValue(profile.student.state)} />
                    <ProfileField
                      label="Postal code"
                      value={displayValue(profile.student.pincode)}
                    />
                  </div>
                </ProfilePanel>

                <ProfilePanel mark="E" title="Education details">
                  <div className={styles.profileFieldGrid}>
                    <ProfileField label="School / institute" value={displayValue(profile.student.currentSchool)} />
                    <ProfileField label="Class / grade" value={displayValue(profile.student.currentClass)} />
                    <ProfileField label="Education board" value={displayValue(profile.student.educationBoard)} />
                    <ProfileField label="Medium of instruction" value={displayValue(profile.student.medium)} />
                    <ProfileField label="Academic stream" value={displayValue(profile.student.academicStream ?? "")} />
                    <ProfileField label="Primary course" value={profile.primaryCourse?.name ?? "Not provided"} />
                  </div>
                </ProfilePanel>

                <ProfilePanel mark="C" title="Contact details">
                  <div className={styles.profileFieldGrid}>
                    <ProfileField label="Email address" value={displayValue(profile.student.email)} />
                    <ProfileField label="Phone number" value={displayValue(profile.student.phone)} />
                  </div>
                </ProfilePanel>

                <ProfilePanel mark="G" title="Guardian contacts">
                  {guardians.length ? (
                    <div className={styles.profileGuardianList}>
                      {guardians.map((guardian) => (
                        <article className={styles.profileGuardian} key={guardian.id}>
                          <div className={styles.profileGuardianHeading}>
                            <strong>{displayValue(guardian.name)}</strong>
                            <span>{displayValue(guardian.relation)}</span>
                            {guardian.isPrimaryContact ? <small>Primary contact</small> : null}
                          </div>
                          <div className={styles.profileFieldGrid}>
                            <ProfileField label="Phone number" value={displayValue(guardian.phone)} />
                            <ProfileField label="Email address" value={displayValue(guardian.email)} />
                            <ProfileField label="Occupation" value={displayValue(guardian.occupation)} />
                            <ProfileField label="Pickup permission" value={guardian.canPickup ? "Authorized" : "Not authorized"} />
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className={styles.emptyState}>
                      <p>No guardian contact is recorded on your Student profile.</p>
                    </div>
                  )}
                </ProfilePanel>

                <ProfilePanel mark="A" title="Admission information">
                  <div className={styles.profileFieldGrid}>
                    <ProfileField
                      label="Admission number"
                      value={displayValue(profile.student.admissionNumber)}
                    />
                    <ProfileField label="Student since" value={formatDate(profile.student.joinDate)} />
                  </div>
                </ProfilePanel>

                <ProfilePanel mark="S" title="Account information">
                  <div className={styles.profileFieldGrid}>
                    <ProfileField
                      label="Account status"
                      value={
                        profile.student.accountState === "active"
                          ? "Active"
                          : profile.student.accountState
                      }
                    />
                    <ProfileField label="Portal access" value="Student" />
                    <ProfileField
                      label="Account created"
                      value={formatDate(profile.student.createdAt)}
                    />
                    <ProfileField label="Password and sessions" value="Protected" />
                  </div>
                </ProfilePanel>

                <ProfilePanel
                  className={styles.profileInfoPanelWide}
                  mark="E"
                  title="Courses and batches"
                >
                  {profile.enrollments.length ? (
                    <div className={styles.profileEnrollmentList}>
                      {profile.enrollments.map(({ batch, course }) => (
                        <article className={styles.profileEnrollment} key={batch.id}>
                          <span aria-hidden="true" className={styles.profileEnrollmentMark}>
                            {course.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className={styles.profileEnrollmentCopy}>
                            <strong>{course.name}</strong>
                            <span>
                              {batch.name}
                              {batch.startDate
                                ? ` · Starts ${formatDate(batch.startDate)}`
                                : ""}
                              {batch.endDate
                                ? ` · Ends ${formatDate(batch.endDate)}`
                                : ""}
                            </span>
                          </span>
                          <span className={styles.profileEnrollmentCode}>
                            {batch.code || course.code || "Enrolled"}
                          </span>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className={styles.emptyState}>
                      <p>No course or batch enrollments are linked to your profile.</p>
                    </div>
                  )}
                </ProfilePanel>
              </div>
              <footer className={styles.footer}>
                Your information is shown from your local Student record.
              </footer>
            </>
          ) : error ? (
            <section aria-labelledby="profile-error-title" className={styles.statusCard}>
              <p className={styles.eyebrow}>STUDENT PROFILE</p>
              <h1 id="profile-error-title">Profile unavailable</h1>
              <p className={styles.error} role="alert">{error}</p>
            </section>
          ) : (
            <div className={styles.statusCard} role="status">
              <span aria-hidden="true" className={styles.loadingMark}>S</span>
              <strong>Loading your profile…</strong>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function ProfilePanel({
  mark,
  title,
  children,
  className = "",
}: {
  mark: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={`profile-${title.toLowerCase().replaceAll(" ", "-")}`}
      className={`${styles.profileInfoPanel} ${className}`}
    >
      <div className={styles.profilePanelHeader}>
        <span aria-hidden="true" className={styles.profilePanelMark}>{mark}</span>
        <div>
          <h2 id={`profile-${title.toLowerCase().replaceAll(" ", "-")}`}>{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function ProfileField({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  const isEmpty = value === "Not provided";
  const emailLink = !isEmpty && label.toLowerCase().includes("email");
  const phoneLink = !isEmpty && label.toLowerCase().includes("phone");
  return (
    <div className={`${styles.profileField} ${className}`}>
      <span className={styles.profileFieldLabel}>{label}</span>
      {emailLink ? (
        <a className={styles.profileContactLink} href={`mailto:${value}`}>{value}</a>
      ) : phoneLink ? (
        <a className={styles.profileContactLink} href={`tel:${value.replace(/[^\d+]/g, "")}`}>{value}</a>
      ) : (
        <span className={styles.profileFieldValue} data-empty={isEmpty}>{value}</span>
      )}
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
