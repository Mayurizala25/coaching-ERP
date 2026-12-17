"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";
import {
  getCurrentPortalSession,
  getPortalPath,
  signOutPortalUser,
} from "../../lib/portal-auth";
import { getAdminThemeStyle } from "../../lib/portal-theme";
import styles from "./admin.module.css";

const THEME_STORAGE_KEY = "coaching-erp-admin-theme";

type SessionState =
  | "checking"
  | "authorized"
  | "shared-data-unavailable"
  | "unavailable";
type AdminTheme = "dark" | "light";

export default function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [sessionState, setSessionState] = useState<SessionState>("checking");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [theme, setTheme] = useState<AdminTheme>("dark");
  const [themeError, setThemeError] = useState("");

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
      }
    } catch {
      setThemeError("Unable to load your saved theme preference.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const session = await getCurrentPortalSession();
        if (!active) return;
        if (!session) {
          router.replace("/login");
          return;
        }
        if (session.role !== "admin") {
          router.replace(getPortalPath(session.role));
          return;
        }
        if (session.authSource === "supabase") {
          setSessionState("shared-data-unavailable");
          return;
        }
        setSessionState("authorized");
      } catch {
        if (active) setSessionState("unavailable");
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    try {
      await signOutPortalUser();
    } catch {
      setLogoutError("Unable to sign out. Please try again.");
      return;
    }

    window.location.assign("/login");
  }

  function handleThemeToggle() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      setThemeError("");
    } catch {
      setThemeError("Theme changed, but this browser could not save the preference.");
    }
  }

  if (sessionState === "unavailable") {
    return (
      <main className={styles.sessionMessage} role="alert">
        Supabase session or role verification failed. Sign in again.
      </main>
    );
  }

  if (sessionState === "shared-data-unavailable") {
    return (
      <main className={styles.sessionMessage} role="status">
        <h1>Account verified</h1>
        <p>
          Shared ERP records are not connected yet. This account cannot open
          the local demo data.
        </p>
        {logoutError && <p role="alert">{logoutError}</p>}
        <button className={styles.primaryButton} onClick={handleLogout} type="button">
          Sign out
        </button>
      </main>
    );
  }

  if (sessionState !== "authorized") {
    return (
      <main className={styles.sessionMessage} role="status">
        Checking Admin session…
      </main>
    );
  }

  return (
    <div
      className={`${styles.shell}${isCollapsed ? ` ${styles.collapsed}` : ""}`}
      data-theme={theme}
      style={getAdminThemeStyle(theme)}
    >
      <AdminSidebar
        isCollapsed={isCollapsed}
        isMobileOpen={isMobileOpen}
        onNavigate={() => setIsMobileOpen(false)}
      />
      {isMobileOpen && (
        <button
          aria-label="Close navigation"
          className={styles.scrim}
          onClick={() => setIsMobileOpen(false)}
          type="button"
        />
      )}
      <div className={styles.workspace}>
        <AdminTopbar
          isCollapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          logoutError={logoutError}
          theme={theme}
          themeError={themeError}
          onLogout={handleLogout}
          onMobileMenuToggle={() => setIsMobileOpen((open) => !open)}
          onSidebarToggle={() => setIsCollapsed((collapsed) => !collapsed)}
          onThemeToggle={handleThemeToggle}
        />
        <main className={styles.content} id="admin-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
