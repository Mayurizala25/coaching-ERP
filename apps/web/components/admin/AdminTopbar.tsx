import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import type {
  BatchRecord,
  CourseRecord,
  StudentRecord,
} from "@coaching-erp/shared";
import {
  ADMIN_DATA_CHANGE_EVENT,
  createBrowserAdminDataService,
} from "../../lib/admin-data";

import styles from "./admin.module.css";

type AdminTheme = "dark" | "light";
type SearchKind = "Student" | "Batch" | "Academic class";
type SearchPath = "/admin/students" | "/admin/batches" | "/admin/courses";

interface SearchRecord {
  id: string;
  kind: SearchKind;
  label: string;
  detail: string;
  searchableText: string;
  path: SearchPath;
}

interface AdminTopbarProps {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  logoutError: string;
  theme: AdminTheme;
  themeError: string;
  onLogout: () => void;
  onMobileMenuToggle: () => void;
  onSidebarToggle: () => void;
  onThemeToggle: () => void;
}

export default function AdminTopbar({
  isCollapsed,
  isMobileOpen,
  logoutError,
  theme,
  themeError,
  onLogout,
  onMobileMenuToggle,
  onSidebarToggle,
  onThemeToggle,
}: AdminTopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchRecords, setSearchRecords] = useState<SearchRecord[]>([]);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    function loadSearchRecords() {
      try {
        const service = createBrowserAdminDataService();
        const courses: CourseRecord[] = service.courses.list();
        const courseNames = new Map(
          courses.map((course) => [course.id, course.name]),
        );
        const students: StudentRecord[] = service.students.list();
        const batches: BatchRecord[] = service.batches.list();

        setSearchRecords([
          ...students.map((student) => ({
            id: student.id,
            kind: "Student" as const,
            label: student.displayName,
            detail: student.email || student.phone || "Student record",
            searchableText: [
              student.displayName,
              student.email,
              student.phone,
              student.admissionNumber,
            ].join(" "),
            path: "/admin/students" as const,
          })),
          ...batches.map((batch) => ({
            id: batch.id,
            kind: "Batch" as const,
            label: batch.name,
            detail: courseNames.get(batch.courseId) ?? "No academic class assigned",
            searchableText: [
              batch.name,
              batch.code,
              courseNames.get(batch.courseId) ?? "",
            ].join(" "),
            path: "/admin/batches" as const,
          })),
          ...courses.map((course) => ({
            id: course.id,
            kind: "Academic class" as const,
            label: course.name,
            detail: course.code || course.category || "Academic class record",
            searchableText: [
              course.name,
              course.code,
              course.category,
            ].join(" "),
            path: "/admin/courses" as const,
          })),
        ]);
        setSearchError("");
      } catch (error) {
        setSearchError(
          error instanceof Error ? error.message : "Admin search is unavailable.",
        );
      }
    }

    loadSearchRecords();
    window.addEventListener(ADMIN_DATA_CHANGE_EVENT, loadSearchRecords);
    return () =>
      window.removeEventListener(ADMIN_DATA_CHANGE_EVENT, loadSearchRecords);
  }, []);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    }

    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const searchResults = useMemo(() => {
    const searchTerm = search.trim().toLocaleLowerCase();
    if (!searchTerm) return [];

    return searchRecords
      .filter((record) =>
        record.searchableText.toLocaleLowerCase().includes(searchTerm),
      )
      .slice(0, 8);
  }, [search, searchRecords]);

  function navigateToResult(record: SearchRecord) {
    const href = `${record.path}?search=${encodeURIComponent(record.label)}`;
    setSearch("");
    setSearchOpen(false);

    if (pathname === record.path) {
      window.location.assign(href);
      return;
    }

    router.push(href);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstResult = searchResults[0];
    if (firstResult) navigateToResult(firstResult);
  }

  return (
    <header
      className={styles.topbar}
      data-mobile-open={isMobileOpen ? "true" : "false"}
    >
      <div className={styles.topbarLeading}>
        <button
          aria-controls="admin-navigation"
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={styles.collapseButton}
          onClick={onSidebarToggle}
          type="button"
        >
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            <path
              d="M4 6h16M4 12h16M4 18h16"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.8"
            />
          </svg>
        </button>
        <button
          aria-controls="admin-navigation"
          aria-expanded={isMobileOpen}
          aria-label={isMobileOpen ? "Close admin navigation" : "Open admin navigation"}
          className={styles.mobileMenuButton}
          onClick={onMobileMenuToggle}
          type="button"
        >
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            <path
              d="M4 6h16M4 12h16M4 18h16"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.8"
            />
          </svg>
        </button>
        <form className={styles.searchContainer} onSubmit={submitSearch}>
          <label className={styles.searchBox}>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle
                cx="10.8"
                cy="10.8"
                r="6.8"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path
                d="m16 16 4.2 4.2"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.7"
              />
            </svg>
            <input
              aria-autocomplete="list"
              aria-controls="admin-global-search-results"
              aria-expanded={searchOpen && search.trim().length > 0}
              aria-label="Search students, batches, and academic classes"
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSearchOpen(false);
              }}
              placeholder="Search students, batches, academic classes..."
              ref={searchInputRef}
              role="combobox"
              type="search"
              value={search}
            />
            <kbd aria-hidden="true">Ctrl K</kbd>
          </label>
          {searchOpen && search.trim() && (
            <div
              className={styles.searchResults}
              id="admin-global-search-results"
              role="listbox"
            >
              {searchError ? (
                <p className={styles.searchMessage} role="alert">
                  {searchError}
                </p>
              ) : searchResults.length ? (
                searchResults.map((result) => {
                  const href = `${result.path}?search=${encodeURIComponent(result.label)}`;
                  return (
                    <Link
                      aria-selected="false"
                      className={styles.searchResult}
                      href={href}
                      key={`${result.kind}:${result.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        navigateToResult(result);
                      }}
                      prefetch={false}
                      role="option"
                    >
                      <span className={styles.searchResultCopy}>
                        <strong>{result.label}</strong>
                        <small>{result.detail}</small>
                      </span>
                      <span className={styles.searchResultKind}>
                        {result.kind}
                      </span>
                    </Link>
                  );
                })
              ) : (
                <p className={styles.searchMessage}>
                  No matching students, batches, or academic classes.
                </p>
              )}
            </div>
          )}
        </form>
      </div>

      <div className={styles.topbarActions}>
        <details className={styles.actionMenu}>
          <summary aria-label="Notifications" title="Notifications">
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path
                d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.6"
              />
            </svg>
          </summary>
          <span className={styles.actionPopover} role="status">
            You’re all caught up.
          </span>
        </details>
        <button
          aria-label={
            theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
          }
          aria-pressed={theme === "dark"}
          className={styles.themeIcon}
          onClick={onThemeToggle}
          title={theme === "dark" ? "Dark theme enabled" : "Light theme enabled"}
          type="button"
        >
          {theme === "dark" ? (
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
              <path
                d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.7"
              />
            </svg>
          ) : (
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path
                d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          )}
        </button>
        {themeError && (
          <span className={styles.themeStatus} role="status">
            {themeError}
          </span>
        )}
        <details className={styles.profileMenu}>
          <summary className={styles.profileButton} aria-label="Admin profile menu">
            <span aria-hidden="true" className={styles.profileAvatar}>
              A
            </span>
            <svg aria-hidden="true" className={styles.chevron} viewBox="0 0 20 20">
              <path
                d="m5 7.5 5 5 5-5"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </summary>
          <div className={styles.profileDropdown}>
            <span>Signed in as</span>
            <strong>Administrator</strong>
            {logoutError && (
              <p className={styles.logoutError} role="alert">
                {logoutError}
              </p>
            )}
            <button className={styles.logoutButton} onClick={onLogout} type="button">
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
              Log out
            </button>
          </div>
        </details>
      </div>
    </header>
  );
}
