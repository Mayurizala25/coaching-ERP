"use client";

import { useEffect, useState, type FormEvent } from "react";
import { DEMO_ACCOUNT_EMAILS, validateLocalEmail } from "@coaching-erp/shared";
import styles from "../../app/login/login.module.css";
import {
  getCurrentPortalSession,
  getPortalPath,
  signInPortalUser,
} from "../../lib/portal-auth";

type FormErrors = {
  email?: string;
  password?: string;
  form?: string;
};

type LoginMode = "checking" | "login";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to sign in. Try again.";
}

export default function LocalLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<LoginMode>("checking");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const session = await getCurrentPortalSession();
        if (session) {
          window.location.replace(getPortalPath(session.role));
          return;
        }
        if (active) setMode("login");
      } catch (error) {
        if (active) {
          setMode("login");
          setErrors({ form: getErrorMessage(error) });
        }
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, []);

  function fillDemoCredentials(role: keyof typeof DEMO_ACCOUNT_EMAILS) {
    setEmail(DEMO_ACCOUNT_EMAILS[role]);
    const password =
      role === "admin"
        ? process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD
        : role === "student"
          ? process.env.NEXT_PUBLIC_DEMO_STUDENT_PASSWORD
          : process.env.NEXT_PUBLIC_DEMO_TEACHER_PASSWORD;
    if (password?.trim()) {
      setPassword(password.trim());
    } else {
      setPassword("");
    }
    setShowPassword(false);
    setErrors({});
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim();
    const nextErrors: FormErrors = {};
    const emailError = validateLocalEmail(normalizedEmail);
    if (emailError) nextErrors.email = emailError;
    if (!password) {
      nextErrors.password = "Enter your password.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const session = await signInPortalUser(normalizedEmail, password);
      window.location.assign(getPortalPath(session.role));
    } catch (error) {
      setErrors({ form: getErrorMessage(error) });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (mode === "checking") {
    return <p className={styles.formError} role="status">Checking Supabase sign-in…</p>;
  }

  return (
    <div className={styles.authStack}>
      <div className={styles.formIntro}>
        <p className={styles.eyebrow}>PORTAL ACCESS</p>
        <h2>Sign in</h2>
        <p>Use your account email and password to continue.</p>
      </div>
      <form
        id="local-login"
        className={styles.form}
        noValidate
        onSubmit={handleSubmit}
      >
        <div className={styles.field}>
          <label htmlFor="email">Email</label>
          <input
            autoComplete="email"
            aria-describedby={errors.email ? "email-error" : undefined}
            aria-invalid={Boolean(errors.email)}
            id="email"
            name="email"
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((current) => ({ ...current, email: undefined, form: undefined }));
            }}
            placeholder="you@example.com"
            type="email"
            value={email}
          />
          {errors.email && (
            <span className={styles.fieldError} id="email-error">
              {errors.email}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <div className={styles.passwordLabel}>
            <label htmlFor="local-password">Password</label>
          </div>
          <div className={styles.passwordInput}>
            <input
              autoComplete="current-password"
              aria-describedby={errors.password ? "password-error" : undefined}
              aria-invalid={Boolean(errors.password)}
              id="local-password"
              name="password"
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((current) => ({ ...current, password: undefined, form: undefined }));
              }}
              placeholder="Enter your password"
              type={showPassword ? "text" : "password"}
              value={password}
            />
            <button
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className={styles.visibilityButton}
              onClick={() => setShowPassword((visible) => !visible)}
              type="button"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M2.5 12s3.2-5 9.5-5 9.5 5 9.5 5-3.2 5-9.5 5-9.5-5-9.5-5Z"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
                <circle cx="12" cy="12" r="2.4" stroke="currentColor" strokeWidth="1.6" />
                {showPassword && (
                  <path
                    d="m4 4 16 16"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="1.6"
                  />
                )}
              </svg>
            </button>
          </div>
          {errors.password && (
            <span className={styles.fieldError} id="password-error">
              {errors.password}
            </span>
          )}
        </div>

        {errors.form && (
          <p className={styles.formError} role="alert">
            {errors.form}
          </p>
        )}

        <button
          className={styles.submitButton}
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Please wait…" : "Sign in"}
        </button>
      </form>

      <section className={styles.demoPanel} aria-label="Demo sign-in options">
        <div className={styles.demoPanelHeader}>
          <div>
            <h2 className={styles.demoHeading}>Demo accounts</h2>
            <p>Choose a role to fill its local demo credentials.</p>
          </div>
          <span className={styles.roleCount}>03 ROLES</span>
        </div>
        <button
          className={`${styles.demoCard} ${styles.adminCard}`}
          disabled={isSubmitting}
          onClick={() => fillDemoCredentials("admin")}
          type="button"
        >
          <span className={`${styles.demoIcon} ${styles.adminIcon}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M4.5 18.5v-1.2c0-1.5 1.2-2.8 2.8-2.8h2.1c1.5 0 2.8 1.2 2.8 2.8v1.2M8.3 11.6a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM15.2 7.1a2.4 2.4 0 0 1 0 4.7M15.9 14.6h1.2c1.5 0 2.4 1 2.4 2.4v1.5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </span>
          <span className={styles.demoText}>
            <strong>Admin</strong>
            <span>Full system access</span>
          </span>
          <span className={styles.demoAction}>
            Use email <span aria-hidden="true">→</span>
          </span>
        </button>
        <button
          className={`${styles.demoCard} ${styles.teacherCard}`}
          disabled={isSubmitting}
          onClick={() => fillDemoCredentials("teacher")}
          type="button"
        >
          <span className={`${styles.demoIcon} ${styles.teacherIcon}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="m3.5 9.2 8.5-4 8.5 4-8.5 4-8.5-4ZM6.5 10.7v4.1c3.5 2.5 7.5 2.5 11 0v-4.1M20.5 9.2v5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </span>
          <span className={styles.demoText}>
            <strong>Teacher</strong>
            <span>Attendance &amp; student records</span>
          </span>
          <span className={styles.demoAction}>
            Use email <span aria-hidden="true">→</span>
          </span>
        </button>
        <button
          aria-label="Use Student demo email"
          className={`${styles.demoCard} ${styles.studentCard}`}
          disabled={isSubmitting}
          onClick={() => fillDemoCredentials("student")}
          type="button"
        >
          <span className={`${styles.demoIcon} ${styles.studentIcon}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M5 20v-1.5a7 7 0 0 1 14 0V20H5Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </span>
          <span className={styles.demoText}>
            <strong>Student</strong>
            <span>STU-DEMO-001 · Student portal</span>
          </span>
          <span className={styles.demoAction}>
            Use email <span aria-hidden="true">→</span>
          </span>
        </button>
      </section>

      <p className={styles.footer}>
        Don’t have an account? <span>Contact us</span>
      </p>
    </div>
  );
}
