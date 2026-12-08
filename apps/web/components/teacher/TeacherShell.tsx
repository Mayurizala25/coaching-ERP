"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { TEACHER_MODULES } from "../../lib/teacher-modules";
import {
  listTeacherDemoIdentities,
  type TeacherDemoIdentity,
} from "../../lib/teacher-data";
import {
  getCurrentPortalSession,
  getPortalPath,
  signOutPortalUser,
} from "../../lib/portal-auth";
import { ActiveTeacherIdentityContext } from "./TeacherIdentityContext";
import TeacherModuleIcon from "./TeacherModuleIcon";
import styles from "./teacher.module.css";

const THEME_STORAGE_KEY = "coaching-erp-teacher-theme";

type Theme = "dark" | "light";

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function TeacherShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>("dark");
  const [themeError, setThemeError] = useState("");
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIdentity, setActiveIdentity] =
    useState<TeacherDemoIdentity | null>(null);
  const [identityReady, setIdentityReady] = useState(false);
  const [identityError, setIdentityError] = useState("");
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    } catch {
      setThemeError("Unable to load the saved theme preference.");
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
        if (session.role !== "teacher") {
          router.replace(getPortalPath(session.role));
          return;
        }
        const identity = listTeacherDemoIdentities().find(
          (item) => item.id === session.teacherId,
        );
        if (!identity) {
          setIdentityError("The signed-in Teacher identity is unavailable.");
          setIdentityReady(true);
          return;
        }
        setActiveIdentity(identity);
        setIdentityError("");
        setIdentityReady(true);
        if (pathname === "/teacher") router.replace("/teacher/dashboard");
      } catch (error) {
        if (!active) return;
        setIdentityError(
          error instanceof Error
            ? error.message
            : "Unable to validate the Teacher session.",
        );
        setIdentityReady(true);
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [pathname, router]);

  useEffect(() => {
    setIsMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const searchResults = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query
      ? TEACHER_MODULES.filter((module) =>
          module.label.toLocaleLowerCase().includes(query),
        ).slice(0, 5)
      : [];
  }, [search]);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      setThemeError("");
    } catch {
      setThemeError("Theme changed, but browser storage could not save it.");
    }
  }

  async function handleLogout() {
    try {
      await signOutPortalUser();
      window.location.assign("/login");
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to clear the local session.",
      );
    }
  }

  if (!identityReady || !activeIdentity) {
    return (
      <div className={styles.shell} data-theme={theme}>
        <main className={styles.identityLoading} role="status">
          {identityError || "Checking Teacher sign-in…"}
          {identityReady && (
            <button
              className={styles.primaryButton}
              onClick={handleLogout}
              type="button"
            >
              Sign out
            </button>
          )}
        </main>
      </div>
    );
  }

  const activeModule = TEACHER_MODULES.find(
    (module) => module.slug === pathname.split("/").at(-1),
  );
  const name = activeIdentity.displayName;

  return (
    <ActiveTeacherIdentityContext.Provider value={activeIdentity}>
      <div className={styles.shell} data-theme={theme}>
      <aside
        aria-label="Teacher sidebar"
        className={styles.sidebar}
        data-open={isMobileOpen}
        id="teacher-navigation"
      >
        <Link aria-label="Skillora Institute ERP" className={styles.brand} href="/teacher/dashboard">
          <span aria-hidden="true" className={styles.brandMark}>S</span>
          <span className={styles.brandCopy}>
            <strong>Skillora</strong>
            <small>Institute ERP</small>
          </span>
        </Link>

        <div className={styles.workspaceLabel}>WORKSPACE</div>
        <div className={styles.identity}>
          <span aria-hidden="true" className={styles.identityAvatar}>T</span>
          <span>
            <strong>{activeIdentity.displayName}</strong>
            <small>Faculty access</small>
          </span>
        </div>

        <nav aria-label="Teacher modules" className={styles.navigation}>
          <p className={styles.navigationHeading}>MAIN MENU</p>
          {TEACHER_MODULES.map((module) => (
            <Link
              aria-current={activeModule?.slug === module.slug ? "page" : undefined}
              className={styles.navigationLink}
              href={`/teacher/${module.slug}`}
              key={module.slug}
              prefetch={false}
              title={module.label}
            >
              <span aria-hidden="true" className={styles.navigationIcon}>
                <TeacherModuleIcon slug={module.slug} />
              </span>
              <span>{module.label}</span>
              {module.access === "blocked" && (
                <span aria-label="Access restricted" className={styles.navLock}>•</span>
              )}
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <strong>Assigned scope</strong>
          <span>
            Local demo · {activeIdentity.assignedBatchNames.length} assigned
            batches
          </span>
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
          <div className={styles.topbarLeading}>
            <button
              aria-controls="teacher-navigation"
              aria-expanded={isMobileOpen}
              aria-label={isMobileOpen ? "Close teacher navigation" : "Open teacher navigation"}
              className={styles.menuButton}
              onClick={() => setIsMobileOpen((open) => !open)}
              type="button"
            >
              <MenuIcon />
            </button>
          </div>

          <div className={styles.topbarActions}>
            <div className={styles.searchWrap}>
              <label className={styles.searchBox}>
                <SearchIcon />
                <input
                  aria-label="Search Teacher modules"
                  aria-expanded={searchOpen && search.length > 0}
                  onChange={(event) => {
                    setSearch(event.currentTarget.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setSearchOpen(false);
                  }}
                  placeholder="Search modules..."
                  type="search"
                  value={search}
                />
              </label>
              {searchOpen && search.trim() && (
                <div className={styles.searchResults} role="listbox">
                  {searchResults.length ? (
                    searchResults.map((module) => (
                      <Link
                        className={styles.searchResult}
                        href={`/teacher/${module.slug}`}
                        key={module.slug}
                        onClick={() => {
                          setSearch("");
                          setSearchOpen(false);
                        }}
                        role="option"
                      >
                        {module.label}
                        {module.access === "blocked" && <span>Restricted</span>}
                      </Link>
                    ))
                  ) : (
                    <p className={styles.searchEmpty}>No matching Teacher modules.</p>
                  )}
                </div>
              )}
            </div>
            <Link
              aria-label="Notifications"
              className={styles.iconButton}
              href="/teacher/notifications"
              title="Notifications"
            >
              <BellIcon />
            </Link>
            <button
              aria-label="Sign out"
              className={styles.identitySwitch}
              onClick={handleLogout}
              type="button"
            >
              Sign out
            </button>
            <button
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              aria-pressed={theme === "dark"}
              className={styles.iconButton}
              onClick={toggleTheme}
              title={theme === "dark" ? "Dark theme enabled" : "Light theme enabled"}
              type="button"
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
            <Link aria-label={`${name} profile`} className={styles.profileButton} href="/teacher/my-profile">
              <span aria-hidden="true" className={styles.profileAvatar}>{getInitials(name)}</span>
              <span className={styles.profileCopy}>
                <strong>{name}</strong>
                <small>Faculty access</small>
              </span>
            </Link>
          </div>
        </header>

        {themeError && (
          <p className={styles.themeStatus} role="status">{themeError}</p>
        )}
        {logoutError && (
          <p className={styles.themeStatus} role="alert">{logoutError}</p>
        )}
        <main className={styles.content} id="teacher-main" tabIndex={-1}>
          {children}
          <footer className={styles.pageFooter}>
            Skillora Institute ERP · Local Teacher demo records
          </footer>
        </main>
      </div>
      </div>
    </ActiveTeacherIdentityContext.Provider>
  );
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" />
      <path d="m16 16 4.2 4.2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}
