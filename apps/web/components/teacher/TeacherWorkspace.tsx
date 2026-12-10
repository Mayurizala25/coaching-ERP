"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { TeacherRecord } from "@coaching-erp/shared";

import {
  buildTeacherDashboardSummary,
  createTeacherLiveClass,
  filterTeacherAttendanceSessions,
  filterTeacherMyBatches,
  filterTeacherExams,
  filterTeacherLiveClasses,
  filterTeacherCourseContentLessons,
  filterTeacherCourseContentModules,
  filterTeacherCourseContentResources,
  filterTeacherMyCourses,
  filterTeacherProjects,
  filterTeacherTimetableSessions,
  filterTeacherMyStudents,
  getTeacherTimetableDateKey,
  getTeacherTimetableDates,
  loadTeacherDemoWorkspace,
  saveTeacherAttendance,
  shiftTeacherTimetableDate,
  updateTeacherLiveClass,
  type TeacherDemoWorkspace,
  type TeacherLiveClass,
  type TeacherLiveClassInput,
  type TeacherMyBatchFilters,
  type TeacherTimetableView,
} from "../../lib/teacher-data";
import type { TeacherModule } from "../../lib/teacher-modules";
import { createBrowserAdminDataService } from "../../lib/admin-data";
import {
  getTeacherAttendanceForDate,
  markTeacherSelfAttendance,
  type TeacherAdminAttendance,
  type TeacherWorkStatus,
} from "../../lib/teacher-management";
import { useActiveTeacherIdentity } from "./TeacherIdentityContext";
import {
  createTeacherMaterial,
  IndexedDbTeacherMaterialRepository,
  listTeacherManagedMaterials,
  seedTeacherDemoMaterials,
  setTeacherMaterialArchived,
  subjectsForCourse,
  updateTeacherMaterial,
  type TeacherManagedMaterial,
  type TeacherMaterialDraft,
  type TeacherMaterialKind,
  type TeacherMaterialScope,
} from "../../lib/teacher-materials";
import {
  createTeacherAssignment,
  IndexedDbTeacherAssignmentRepository,
  listTeacherAssignmentSubmissions,
  listTeacherAssignments,
  publishTeacherAssignment,
  reviewTeacherSubmission,
  seedTeacherDemoAssignments,
  subscribeTeacherAssignmentChanges,
  type TeacherAssignmentDraft,
  type TeacherAssignmentRecord,
  type TeacherAssignmentScope,
  type StudentAssignmentSubmission,
} from "../../lib/teacher-assignments";
import TeacherModuleIcon from "./TeacherModuleIcon";
import styles from "./teacher.module.css";

interface TeacherWorkspaceProps {
  module: TeacherModule;
}

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : "The local Teacher demo is unavailable.";
}

function formatDate(value: string) {
  if (!value) return "Not set";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function formatAttendanceMonth(value: string) {
  const date = new Date(`${value}-01T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(date);
}

function formatTime(value: string) {
  if (!value) return "Not set";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

function getTodayKey() {
  return getTeacherTimetableDateKey(new Date());
}

function getPreferredAttendanceSessionId(
  sessions: Array<{ id: string; date: string }>,
) {
  const today = getTodayKey();
  return (
    sessions.find((session) => session.date === today)?.id ??
    sessions.find((session) => session.date > today)?.id ??
    sessions[sessions.length - 1]?.id ??
    ""
  );
}

function formatTimetableDay(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

export default function TeacherWorkspace({ module }: TeacherWorkspaceProps) {
  const { id: teacherId } = useActiveTeacherIdentity();
  const [workspace, setWorkspace] = useState<TeacherDemoWorkspace | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherRecord | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(module.access !== "blocked");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (module.access === "blocked" || module.slug === "notifications") {
      setWorkspace(null);
      setLoadError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      if (module.slug === "my-profile") {
        setTeacherProfile(createBrowserAdminDataService().teachers.get(teacherId));
        setWorkspace(null);
      } else {
        setWorkspace(loadTeacherDemoWorkspace(teacherId));
      }
      setLoadError("");
    } catch (error) {
      setWorkspace(null);
      setLoadError(messageFromError(error));
    } finally {
      setLoading(false);
    }
  }, [module.access, module.slug, refreshKey, teacherId]);

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <div className={styles.breadcrumb}>
            <span>Teacher</span>
            <ChevronIcon />
            <span>{module.label}</span>
          </div>
          <h1>{module.label}</h1>
          <p>{module.description}</p>
        </div>
        {module.slug === "live-classes" && workspace?.batches.length ? (
          <LiveClassLauncher
            batches={workspace.batches}
            onSaved={() => setRefreshKey((key) => key + 1)}
          />
        ) : module.slug === "attendance" && workspace?.sessions.length ? (
          <a className={styles.primaryButton} href="#attendance-marking">
            <PlusIcon />
            Mark attendance
          </a>
        ) : null}
      </header>

      {module.access !== "blocked" && (
        <div className={styles.demoNotice}>
          <InfoIcon />
          <span>Local demo records · access is limited to your assigned batches.</span>
        </div>
      )}

      {module.access === "limited" && (
        <div className={styles.scopeNotice} role="note">
          <LockIcon />
          <span>{module.accessNote}</span>
        </div>
      )}

      {module.access === "blocked" ? (
        <AccessGate module={module} />
      ) : module.slug === "notifications" ? (
        <NotificationsPage />
      ) : module.slug === "my-profile" ? (
        loading ? (
          <div className={styles.panel} role="status">Loading your demo profile…</div>
        ) : loadError ? (
          <div className={styles.errorPanel} role="alert">{loadError}</div>
        ) : (
          teacherProfile ? <ProfilePage teacher={teacherProfile} onSaved={setTeacherProfile} /> : <div className={styles.errorPanel}>Your teacher profile could not be loaded.</div>
        )
      ) : loading ? (
        <div className={styles.panel} role="status">Loading assigned demo data…</div>
      ) : loadError ? (
        <div className={styles.errorPanel} role="alert">{loadError}</div>
      ) : !workspace ? (
        <div className={styles.errorPanel} role="alert">Teacher demo data could not be loaded.</div>
      ) : (
        <ModuleContent
          key={module.slug}
          module={module}
          teacherId={teacherId}
          workspace={workspace}
          onDataChanged={() => setRefreshKey((key) => key + 1)}
        />
      )}
    </div>
  );
}

function ModuleContent({
  module,
  teacherId,
  workspace,
  onDataChanged,
}: {
  module: TeacherModule;
  teacherId: string;
  workspace: TeacherDemoWorkspace;
  onDataChanged: () => void;
}) {
  switch (module.slug) {
    case "dashboard":
      return <Dashboard teacherId={teacherId} workspace={workspace} />;
    case "my-batches":
      return <BatchesPage workspace={workspace} />;
    case "my-students":
      return <StudentsPage workspace={workspace} />;
    case "my-timetable":
      return <TimetablePage workspace={workspace} />;
    case "my-courses":
      return <CoursesPage workspace={workspace} />;
    case "my-courses-materials":
      return <CoursesMaterialsPage teacherId={teacherId} workspace={workspace} />;
    case "course-content":
      return <CourseContentPage workspace={workspace} />;
    case "attendance":
      return <AttendancePage workspace={workspace} onDataChanged={onDataChanged} />;
    case "study-materials":
      return <StudyMaterialsPage teacherId={teacherId} workspace={workspace} />;
    case "live-classes":
      return <LiveClassesPage workspace={workspace} onDataChanged={onDataChanged} />;
    case "assignments":
      return <AssignmentsPage teacherId={teacherId} workspace={workspace} />;
    case "project-evaluation":
      return <ProjectEvaluationPage workspace={workspace} />;
    case "doubt-management":
      return <DoubtsMessagesPage />;
    case "tests-exams":
      return <ExamsPage workspace={workspace} />;
    default:
      return <AccessGate module={module} />;
  }
}

function TeacherSelfAttendance({ teacherId }: { teacherId: string }) {
  const [now, setNow] = useState(() => new Date());
  const [attendance, setAttendance] = useState<TeacherAdminAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const today = getTeacherTimetableDateKey(now);

  useEffect(() => {
    const refreshDate = () => setNow(new Date());
    window.addEventListener("focus", refreshDate);
    const interval = window.setInterval(refreshDate, 60_000);
    return () => {
      window.removeEventListener("focus", refreshDate);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    setLoading(true);
    setLoadError("");
    setError("");
    setMessage("");
    try {
      setAttendance(getTeacherAttendanceForDate(teacherId, today));
    } catch (loadError) {
      setAttendance(null);
      setLoadError(messageFromError(loadError));
    } finally {
      setLoading(false);
    }
  }, [teacherId, today]);

  function recordAttendance(status: Extract<TeacherWorkStatus, "present" | "absent">) {
    const markedAt = new Date();
    setNow(markedAt);
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = markTeacherSelfAttendance(teacherId, status, markedAt);
      setAttendance(result.attendance);
      if (result.alreadyRecorded) {
        setMessage("Attendance was already recorded today; the existing mark was kept.");
      }
    } catch (saveError) {
      setError(messageFromError(saveError));
    } finally {
      setSaving(false);
    }
  }

  const todayLabel = new Intl.DateTimeFormat("en", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(now);
  const statusLabel = attendance
    ? attendance.status === "present"
      ? "Present"
      : attendance.status === "absent"
        ? "Absent"
        : "On leave"
    : "";
  const markedAt = attendance?.markedAt ? new Date(attendance.markedAt) : null;
  const recordedTime = markedAt && Number.isFinite(markedAt.getTime())
    ? new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(markedAt)
    : "";

  return (
    <section aria-label="Teacher attendance" className={styles.panel}>
      <PanelHeader title="Teacher Attendance" subtitle={todayLabel} />
      {loading ? (
        <p className={styles.teacherAttendanceMessage}>Loading today's attendance...</p>
      ) : loadError ? (
        <p className={styles.teacherAttendanceError} role="alert">{loadError}</p>
      ) : attendance ? (
        <div className={styles.teacherAttendance}>
          <div className={styles.teacherAttendanceStatus} data-status={attendance.status}>
            <span>Today's status</span>
            <strong>{statusLabel}</strong>
          </div>
          <p className={styles.teacherAttendanceMessage}>
            {recordedTime ? `First marked at ${recordedTime}` : "Already recorded for today."}
          </p>
          <p className={styles.teacherAttendanceMessage}>This mark cannot be changed by you today.</p>
        </div>
      ) : (
        <div className={styles.teacherAttendance}>
          <p className={styles.teacherAttendanceMessage}>Mark your attendance for today. You can record it once.</p>
          <div className={styles.teacherAttendanceActions}>
            <button
              className={styles.teacherAttendanceButton}
              data-status="present"
              disabled={saving}
              onClick={() => recordAttendance("present")}
              type="button"
            >
              Present
            </button>
            <button
              className={styles.teacherAttendanceButton}
              data-status="absent"
              disabled={saving}
              onClick={() => recordAttendance("absent")}
              type="button"
            >
              Absent
            </button>
          </div>
        </div>
      )}
      {message ? <p className={styles.teacherAttendanceMessage} role="status">{message}</p> : null}
      {error ? <p className={styles.teacherAttendanceError} role="alert">{error}</p> : null}
    </section>
  );
}

function Dashboard({
  workspace,
  teacherId,
}: {
  workspace: TeacherDemoWorkspace;
  teacherId: string;
}) {
  const summary = buildTeacherDashboardSummary(workspace);
  const kpis = [
    {
      icon: "course" as const,
      label: "Assigned courses",
      value: workspace.courses.length,
      detail: "Linked to your assigned batches",
      href: "/teacher/my-courses-materials",
    },
    {
      icon: "students" as const,
      label: "Assigned learners",
      value: workspace.roster.length,
      detail: "Anonymized roster count",
      href: "/teacher/my-students",
    },
    {
      icon: "calendar" as const,
      label: "Today's classes",
      value: summary.todaySessions.length,
      detail: summary.nextTodaySession
        ? `Next at ${formatTime(summary.nextTodaySession.startTime)}`
        : summary.todaySessions.length
          ? "No later classes today"
          : "No sessions scheduled",
      href: "/teacher/my-timetable",
    },
    {
      icon: "attendance" as const,
      label: "Pending attendance",
      value: summary.pendingAttendance.length,
      detail: "Existing sessions only",
      href: "/teacher/attendance",
    },
  ];

  return (
    <div className={styles.dashboard}>
      <div className={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <Link
            aria-label={`${kpi.label}: ${kpi.value}. Open ${kpi.label.toLocaleLowerCase()}.`}
            className={styles.kpiLink}
            href={kpi.href}
            key={kpi.label}
          >
            <KpiCard
              icon={kpi.icon}
              label={kpi.label}
              value={kpi.value}
              detail={kpi.detail}
            />
          </Link>
        ))}
      </div>

      <div className={styles.dashboardGrid}>
        <TeacherSelfAttendance teacherId={teacherId} />

        <section className={styles.panel}>
          <PanelHeader title="Attendance overview" subtitle="Assigned-batch marks only" />
          <div className={styles.dashboardAttendance}>
            <div className={styles.attendancePercent}>
              <strong>{summary.attendance.markedCount ? `${summary.attendance.presentPercentage}%` : "—"}</strong>
              <span>present among {summary.attendance.markedCount} recorded marks</span>
            </div>
            <div
              aria-label={`${summary.attendance.presentPercentage}% present among recorded attendance marks`}
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={summary.attendance.presentPercentage}
              className={styles.attendanceBar}
              role="meter"
            >
              <span style={{ width: `${summary.attendance.presentPercentage}%` }} />
            </div>
            <div className={styles.attendanceLegend}>
              <span><i data-status="present" />{summary.attendance.presentCount} present</span>
              <span><i data-status="absent" />{summary.attendance.absentCount} absent</span>
            </div>
            <p className={styles.dashboardFootnote}>Aggregate attendance only; no individual status or performance details are shown.</p>
          </div>
        </section>

        <section className={styles.panel}>
          <PanelHeader title="Today's schedule" subtitle={new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(new Date())} />
          {summary.todaySessions.length ? (
            <div className={styles.scheduleList}>
              {summary.todaySessions.map((session) => (
                <ScheduleItem key={session.id} session={session} />
              ))}
            </div>
          ) : (
            <EmptyState title="No classes scheduled today" detail="Only sessions linked to your assigned batches appear here." />
          )}
        </section>

        <section className={styles.panel}>
          <PanelHeader title="Pending tasks" subtitle="Attendance for existing sessions" />
          {summary.pendingAttendance.length ? (
            <div className={styles.activityList}>
              {summary.pendingAttendance.slice(0, 4).map((item) => (
                <Link href="/teacher/attendance" key={item.session.id}>
                  <span className={styles.activityDot} />
                  <span>
                    <strong>{item.session.topic || "Complete attendance"}</strong>
                    <small>{item.markedCount} of {item.rosterCount} assigned learners marked · {formatDate(item.session.date)}</small>
                  </span>
                  <ChevronIcon />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No pending attendance" detail="No current or past assigned session needs additional marks." />
          )}
        </section>

        <section className={styles.panel}>
          <PanelHeader title="Notifications" subtitle="Read-only reminders from your assigned schedule" />
          {summary.notices.length ? (
            <div className={styles.activityList}>
              {summary.notices.map((notice) => (
                <Link href={`/teacher/${notice.moduleSlug}`} key={notice.id}>
                  <span className={styles.activityDot} />
                  <span><strong>{notice.title}</strong><small>{notice.detail}</small></span>
                  <ChevronIcon />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="You're up to date" detail="No schedule or attendance reminders are available." />
          )}
        </section>
      </div>

      <div className={styles.dashboardGrid}>
        <section className={styles.panel}>
          <PanelHeader title="AI insights" subtitle="Local summaries from assigned schedule and attendance totals" />
          <div className={styles.insightList}>
            {summary.insights.map((insight) => (
              <article className={styles.insightCard} key={insight.title}>
                <span className={styles.insightMark}>AI</span>
                <span><strong>{insight.title}</strong><small>{insight.detail}</small></span>
              </article>
            ))}
          </div>
          <p className={styles.dashboardFootnote}>Generated locally from permitted aggregates; no external AI service is used.</p>
        </section>

        <section className={styles.panel}>
          <PanelHeader title="Upcoming sessions" subtitle="Schedule metadata for assigned batches" />
          {summary.upcomingSessions.length ? (
          <div className={styles.scheduleList}>
            {summary.upcomingSessions.map((session) => (
              <ScheduleItem key={session.id} session={session} />
            ))}
          </div>
        ) : (
          <EmptyState title="No session details available" detail="Sessions from assigned batches will appear here." />
        )}
        </section>
      </div>

      <section className={styles.panel}>
        <PanelHeader title="Quick actions" subtitle="Open permitted Teacher workflows" />
        <div className={styles.academicShortcuts}>
          {[
            {
              label: "My Batches",
              detail: `${workspace.batches.length} assigned batch${workspace.batches.length === 1 ? "" : "es"}`,
              href: "/teacher/my-batches",
              iconSlug: "my-batches",
            },
            {
              label: "Mark attendance",
              detail: `${summary.pendingAttendance.length} existing session${summary.pendingAttendance.length === 1 ? "" : "s"} need marks`,
              href: "/teacher/attendance",
              iconSlug: "attendance",
            },
            {
              label: "My Timetable",
              detail: `${workspace.sessions.length} existing sessions`,
              href: "/teacher/my-timetable",
              iconSlug: "my-timetable",
            },
            {
              label: "Live Classes",
              detail: "Manage assigned-batch session details",
              href: "/teacher/live-classes",
              iconSlug: "live-classes",
            },
          ].map((item) => (
            <Link className={styles.academicShortcut} href={item.href} key={item.href}>
              <span className={styles.academicShortcutIcon}>
                <TeacherModuleIcon slug={item.iconSlug} />
              </span>
              <strong>{item.label}</strong>
              <span>{item.detail}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function BatchesPage({ workspace }: { workspace: TeacherDemoWorkspace }) {
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [scheduleFilter, setScheduleFilter] =
    useState<TeacherMyBatchFilters["schedule"]>("");
  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [view, setView] = useState<"table" | "grid">("table");
  const filtered = filterTeacherMyBatches(workspace, {
    search,
    courseId: courseFilter,
    schedule: scheduleFilter,
    startsOnOrAfter: startDateFilter,
    endsOnOrBefore: endDateFilter,
  });
  const selectedBatch = filtered.find((batch) => batch.id === selectedBatchId);
  const selectedSessions = selectedBatch
    ? workspace.sessions
        .filter((session) => session.batchId === selectedBatch.id)
        .sort((left, right) =>
          `${left.date} ${left.startTime}`.localeCompare(
            `${right.date} ${right.startTime}`,
          ),
        )
    : [];
  const selectedLearners = selectedBatch
    ? workspace.roster.filter(
        (student) =>
          student.batchId === selectedBatch.id &&
          student.isDashboardDemoStudent,
      )
    : [];

  function clearFilters() {
    setSearch("");
    setCourseFilter("");
    setScheduleFilter("");
    setStartDateFilter("");
    setEndDateFilter("");
  }

  return (
    <div className={styles.stack}>
      <div className={styles.kpiGrid}>
        <KpiCard icon="calendar" label="Assigned batches" value={workspace.batches.length} detail="Current teaching scope" />
        <KpiCard icon="course" label="Linked courses" value={workspace.courses.length} detail="From assigned batches" />
        <KpiCard icon="students" label="Enrolled learners" value={workspace.roster.length} detail="Anonymized assigned roster" />
        <KpiCard icon="attendance" label="Scheduled sessions" value={workspace.sessions.length} detail="Existing assigned-batch sessions" />
      </div>
      <section className={styles.panel}>
        <PanelHeader title="My Batches" subtitle={`${filtered.length} of ${workspace.batches.length} assigned batches`} />
        <div className={styles.filterBar}>
          <SearchField label="Search assigned batches" value={search} onChange={setSearch} placeholder="Search batch or course..." />
          <label className={styles.selectLabel}>
            <span className={styles.srOnly}>Filter batches by course</span>
            <select onChange={(event) => setCourseFilter(event.currentTarget.value)} value={courseFilter}>
              <option value="">All assigned courses</option>
              {workspace.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}
            </select>
          </label>
          <span className={styles.scopePill}><LockIcon /> Assigned scope</span>
          <button
            aria-expanded={filtersExpanded}
            className={styles.secondaryButton}
            onClick={() => setFiltersExpanded((expanded) => !expanded)}
            type="button"
          >
            {filtersExpanded ? "Hide filters" : "More filters"}
          </button>
          <button className={styles.textButton} onClick={clearFilters} type="button">
            Clear filters
          </button>
        </div>
        {filtersExpanded && (
          <div className={styles.filterBar} aria-label="Batch filters">
            <label className={styles.selectLabel}>
              <span className={styles.srOnly}>Filter by existing schedule</span>
              <select
                aria-label="Filter by existing schedule"
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (
                    value === "" ||
                    value === "scheduled" ||
                    value === "unscheduled"
                  ) {
                    setScheduleFilter(value);
                  }
                }}
                value={scheduleFilter}
              >
                <option value="">Any schedule</option>
                <option value="scheduled">Has scheduled sessions</option>
                <option value="unscheduled">No scheduled sessions</option>
              </select>
            </label>
            <label className={styles.dateFilter}>
              <span>Starts on or after</span>
              <input
                aria-label="Filter batches starting on or after"
                onChange={(event) => setStartDateFilter(event.currentTarget.value)}
                type="date"
                value={startDateFilter}
              />
            </label>
            <label className={styles.dateFilter}>
              <span>Ends on or before</span>
              <input
                aria-label="Filter batches ending on or before"
                onChange={(event) => setEndDateFilter(event.currentTarget.value)}
                type="date"
                value={endDateFilter}
              />
            </label>
          </div>
        )}
        <div className={styles.recordsToolbar}>
          <span>{filtered.length} assigned {filtered.length === 1 ? "batch" : "batches"}</span>
          <div className={styles.viewControls} aria-label="Batch record layout">
            <button
              aria-pressed={view === "table"}
              className={view === "table" ? styles.viewButtonActive : styles.viewButton}
              onClick={() => setView("table")}
              type="button"
            >
              Table view
            </button>
            <button
              aria-pressed={view === "grid"}
              className={view === "grid" ? styles.viewButtonActive : styles.viewButton}
              onClick={() => setView("grid")}
              type="button"
            >
              Grid view
            </button>
          </div>
        </div>
        {filtered.length ? view === "table" ? (
          <DataTable
            columns={["Batch", "Course", "Schedule", "Learners"]}
            emptyTitle="No batches match these filters"
            emptyDetail="Only batches assigned to this Teacher demo account are shown."
            rows={filtered.map((batch) => {
              const sessions = workspace.sessions
                .filter((session) => session.batchId === batch.id)
                .sort((left, right) =>
                  `${left.date} ${left.startTime}`.localeCompare(
                    `${right.date} ${right.startTime}`,
                  ),
                );
              const nextSession = sessions.find(
                (session) => session.date >= getTodayKey(),
              );
              return [
                <button
                  aria-label={`View details for ${batch.name}`}
                  aria-pressed={selectedBatchId === batch.id}
                  className={styles.tableRowButton}
                  key="batch"
                  onClick={() => setSelectedBatchId(batch.id)}
                  type="button"
                >
                  <strong>{batch.name}</strong>
                  {batch.code && <small className={styles.cellSub}>{batch.code}</small>}
                </button>,
                batch.courseName,
                nextSession
                  ? `${formatDate(nextSession.date)} · ${formatTime(nextSession.startTime)}`
                  : `${sessions.length} existing session${sessions.length === 1 ? "" : "s"}`,
                batch.studentCount,
              ];
            })}
          />
        ) : (
          <div className={styles.batchGrid}>
            {filtered.map((batch) => {
              const sessions = workspace.sessions.filter(
                (session) => session.batchId === batch.id,
              );
              const nextSession = [...sessions]
                .sort((left, right) =>
                  `${left.date} ${left.startTime}`.localeCompare(
                    `${right.date} ${right.startTime}`,
                  ),
                )
                .find((session) => session.date >= getTodayKey());
              return (
                <article className={styles.batchTile} key={batch.id}>
                  <button
                    aria-label={`View details for ${batch.name}`}
                    aria-pressed={selectedBatchId === batch.id}
                    className={selectedBatchId === batch.id ? styles.batchTileSelected : styles.batchTileButton}
                    onClick={() => setSelectedBatchId(batch.id)}
                    type="button"
                  >
                    <span className={styles.batchTileHeading}>
                      <strong>{batch.name}</strong>
                      <small>{batch.code || "Assigned batch"}</small>
                    </span>
                    <span>{batch.courseName}</span>
                    {batch.startDate || batch.endDate ? (
                      <span>{formatDate(batch.startDate)} – {formatDate(batch.endDate)}</span>
                    ) : null}
                    <span>{nextSession ? `Next: ${formatDate(nextSession.date)} · ${formatTime(nextSession.startTime)}` : `${sessions.length} existing sessions`}</span>
                    <span>{batch.studentCount} enrolled learners</span>
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title={workspace.batches.length ? "No batches match these filters" : "No batches assigned"}
            detail="Only batches assigned to this Teacher demo account are shown."
          />
        )}
        {selectedBatch && (
          <section aria-label="Selected batch details" className={styles.selectedDetail}>
            <PanelHeader title={selectedBatch.name} subtitle="Assigned batch details · read only" />
            <div className={styles.detailGrid}>
              <DetailItem label="Course" value={selectedBatch.courseName} />
              <DetailItem label="Enrolled learners" value={String(selectedBatch.studentCount)} />
              {selectedBatch.code ? <DetailItem label="Batch code" value={selectedBatch.code} /> : null}
              {selectedBatch.startDate || selectedBatch.endDate ? (
                <DetailItem
                  label="Batch date range"
                  value={`${formatDate(selectedBatch.startDate)} – ${formatDate(selectedBatch.endDate)}`}
                />
              ) : null}
            </div>
            <div className={styles.batchDetailSection}>
              <h3>Schedule</h3>
              {selectedSessions.length ? (
                <div className={styles.sessionDetailList}>
                  {selectedSessions.map((session) => (
                    <div className={styles.sessionDetailRow} key={session.id}>
                      <strong>{session.topic || session.courseName}</strong>
                      <span>{formatDate(session.date)} · {formatTime(session.startTime)}–{formatTime(session.endTime)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.panelFootnote}>No existing schedule sessions are linked to this batch.</p>
              )}
              <p className={styles.panelFootnote}>Schedule details come from existing assigned-batch sessions; no recurring schedule is inferred.</p>
            </div>
            <div className={styles.batchDetailSection}>
              <h3>Assigned learners</h3>
              {selectedLearners.length ? (
                <>
                  <div className={styles.learnerChips}>
                    {selectedLearners.map((learner) => (
                      <span className={styles.learnerChip} key={learner.studentId}>{learner.label}</span>
                    ))}
                  </div>
                  <p className={styles.panelFootnote}>
                    Five fictional demo learners shown from this assigned batch. One pre-existing demo enrollment is preserved in the total of {selectedBatch.studentCount}; student IDs, names, contact, fee, and account details are hidden.
                  </p>
                </>
              ) : (
                <p className={styles.panelFootnote}>No enrolled learners are linked to this assigned batch.</p>
              )}
            </div>
            <div className={styles.detailActions}>
              <Link className={styles.secondaryButton} href="/teacher/my-timetable">View timetable</Link>
              <Link className={styles.secondaryButton} href="/teacher/attendance">Open attendance</Link>
            </div>
          </section>
        )}
      </section>
    </div>
  );
}

function AttendanceMeter({
  percentage,
  present,
  absent,
}: {
  percentage: number | null;
  present: number;
  absent: number;
}) {
  return (
    <div className={styles.attendanceMeter}>
      <div className={styles.attendanceMeterHeader}>
        <strong>{percentage === null ? "—" : `${percentage}%`}</strong>
      </div>
      <div
        aria-label={percentage === null ? "No attendance marks yet" : `${present} present, ${absent} absent`}
        className={styles.attendanceCountSummary}
      >
        {percentage === null ? (
          <span className={styles.attendanceNoMarks}>No marks yet</span>
        ) : (
          <>
            <span className={styles.attendancePresentCount}><strong>{present}</strong> present</span>
            <span className={styles.attendanceAbsentCount}><strong>{absent}</strong> absent</span>
          </>
        )}
      </div>
      <div
        aria-label={percentage === null ? "Attendance not recorded" : `Attendance ${percentage}%`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={percentage ?? 0}
        className={styles.attendanceMeterTrack}
        role="meter"
      >
        <span style={{ width: `${percentage ?? 0}%` }} />
      </div>
    </div>
  );
}

function StudentsPage({ workspace }: { workspace: TeacherDemoWorkspace }) {
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [selectedRosterKey, setSelectedRosterKey] = useState("");
  const [view, setView] = useState<"table" | "grid">("table");
  const groupRoster = (entries: ReturnType<typeof filterTeacherMyStudents>) => {
    const groups = new Map<string, typeof entries>();
    for (const entry of entries) groups.set(entry.studentId, [...(groups.get(entry.studentId) ?? []), entry]);
    return [...groups.values()].map((records) => ({
      ...records[0],
      batchIds: [...new Set(records.map(({ batchId }) => batchId))],
      batchNames: [...new Set(records.map(({ batchName }) => batchName))],
      courseNames: [...new Set(records.map(({ courseName }) => courseName))],
    }));
  };
  const roster = groupRoster(filterTeacherMyStudents(workspace));
  const filtered = groupRoster(filterTeacherMyStudents(workspace, {
    search,
    batchId: batchFilter,
    courseId: courseFilter,
  }));
  const uniqueStudentCount = roster.length;
  const rosterKey = (student: (typeof roster)[number]) => student.studentId;
  const selectedStudent = filtered.find((student) => rosterKey(student) === selectedRosterKey);
  const hasActiveFilters = Boolean(search.trim() || batchFilter || courseFilter);
  const attendanceFor = (studentId: string, batchIds: string[]) => {
    const sessionsById = new Map(workspace.sessions.map((session) => [session.id, session]));
    const records = workspace.attendance
      .filter((record) => record.studentId === studentId && batchIds.includes(sessionsById.get(record.sessionId)?.batchId ?? ""))
      .map((record) => ({ record, session: sessionsById.get(record.sessionId) }))
      .sort((left, right) => (right.session?.date ?? "").localeCompare(left.session?.date ?? ""));
    const present = records.filter(({ record }) => record.status === "present").length;
    return { records, present, absent: records.length - present, percentage: records.length ? Math.round((present / records.length) * 100) : null };
  };
  const clearFilters = () => {
    setSearch("");
    setBatchFilter("");
    setCourseFilter("");
    setSelectedRosterKey("");
  };

  return (
    <div className={styles.page}>
      <div className={styles.studentSummary}>
        <KpiCard icon="students" label="Assigned learners" value={uniqueStudentCount} detail="Across your assigned batches" />
        <KpiCard icon="course" label="Linked courses" value={workspace.courses.length} detail="From assigned batches" />
        <KpiCard icon="calendar" label="Assigned batches" value={workspace.batches.length} detail="Current teaching scope" />
        <KpiCard icon="attendance" label="Attendance marks" value={workspace.attendance.length} detail="Records in assigned batches" />
      </div>
      <section className={`${styles.panel} ${styles.studentRosterPanel}`}>
      <PanelHeader title="My Students" subtitle={`${filtered.length} of ${roster.length} assigned students`} />
      <div className={styles.studentFilters}>
        <div className={styles.studentFiltersHeading}>
          <div>
            <strong>Find your students</strong>
            <span>Search and filter the roster in your assigned batches.</span>
          </div>
          <span className={styles.studentScopeBadge}>{workspace.batches.length} assigned batches</span>
        </div>
      <div className={`${styles.filterBar} ${styles.studentFilterBar}`}>
        <SearchField label="Search assigned students" value={search} onChange={setSearch} placeholder="Search learner, class, course, or batch..." />
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter by assigned batch</span>
          <select onChange={(event) => setBatchFilter(event.currentTarget.value)} value={batchFilter}>
            <option value="">All assigned batches</option>
            {workspace.batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}
          </select>
        </label>
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter students by course</span>
          <select onChange={(event) => setCourseFilter(event.currentTarget.value)} value={courseFilter}>
            <option value="">All assigned courses</option>
            {workspace.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}
          </select>
        </label>
        <button className={styles.secondaryButton} disabled={!hasActiveFilters} onClick={clearFilters} type="button">
          Clear filters
        </button>
      </div>
      </div>
      <div className={styles.studentRosterToolbar}>
        <div className={styles.studentRosterCount} aria-live="polite">
          <strong>{filtered.length} student{filtered.length === 1 ? "" : "s"}</strong>
          <span>{hasActiveFilters ? "matching your filters" : "in your assigned roster"}</span>
        </div>
        <div aria-label="Student record layout" className={styles.viewControls}>
          <button
            aria-pressed={view === "table"}
            className={view === "table" ? styles.viewButtonActive : styles.viewButton}
            onClick={() => setView("table")}
            type="button"
          >
            Table view
          </button>
          <button
            aria-pressed={view === "grid"}
            className={view === "grid" ? styles.viewButtonActive : styles.viewButton}
            onClick={() => setView("grid")}
            type="button"
          >
            Grid view
          </button>
        </div>
      </div>
      {filtered.length ? (
        view === "table" ? (
          <DataTable
            columns={["Learner", "Class · board · medium", "Course", "Batch", "Attendance"]}
            emptyTitle="No learners in this scope"
            emptyDetail="Students appear here when they are enrolled in one of your assigned batches."
            rows={filtered.map((student) => {
              const key = rosterKey(student);
              const attendance = attendanceFor(student.studentId, student.batchIds);
              return [
              <button
                aria-label={`View academic and attendance details for ${student.label}`}
                aria-pressed={selectedRosterKey === key}
                className={styles.tableRowButton}
                key={key}
                onClick={() => setSelectedRosterKey(key)}
                type="button"
              >
                <span aria-hidden="true" className={styles.studentAvatar}>{student.label.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
                <span className={styles.studentIdentityCopy}>
                  <strong>{student.label}</strong>
                  {student.admissionNumber && <small>{student.admissionNumber}</small>}
                </span>
              </button>,
              [student.currentClass, student.educationBoard, student.medium].filter(Boolean).join(" · ") || "Academic details not added",
              student.courseNames.join("; "),
              student.batchNames.join("; "),
              <AttendanceMeter absent={attendance.absent} present={attendance.present} percentage={attendance.percentage} />,
            ];
            })}
          />
        ) : (
          <div className={styles.studentGrid}>
            {filtered.map((student) => {
              const key = rosterKey(student);
              const attendance = attendanceFor(student.studentId, student.batchIds);
              return <article className={styles.studentCard} key={key}>
                <button
                  aria-label={`View academic and attendance details for ${student.label}`}
                  aria-pressed={selectedRosterKey === key}
                  className={selectedRosterKey === key ? styles.studentCardSelected : styles.studentCardButton}
                  onClick={() => setSelectedRosterKey(key)}
                  type="button"
                >
                  <span className={styles.studentCardIdentity}>
                    <span aria-hidden="true" className={styles.studentAvatar}>{student.label.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
                    <span><strong className={styles.studentCardTitle}>{student.label}</strong>{student.admissionNumber && <small>{student.admissionNumber}</small>}</span>
                  </span>
                  <span className={styles.studentCardAcademic}>{[student.currentClass, student.educationBoard, student.medium].filter(Boolean).join(" · ") || "Class details not added"}</span>
                  <span className={styles.studentCardMeta}><small>COURSE</small>{student.courseNames.join("; ")}</span>
                  <span className={styles.studentCardMeta}><small>BATCH</small>{student.batchNames.join("; ")}</span>
                  <AttendanceMeter absent={attendance.absent} present={attendance.present} percentage={attendance.percentage} />
                  <span className={styles.studentCardAction}>Open student summary <span aria-hidden="true">→</span></span>
                </button>
              </article>;
            })}
          </div>
        )
      ) : (
        <EmptyState
          title={roster.length ? "No learners match these filters" : "No learners in this scope"}
          detail="Try another search or choose a different assigned batch or course."
        />
      )}
      {selectedStudent && (
        <section aria-label="Selected student academic summary" className={styles.selectedDetail}>
          <div className={styles.studentProfileHero}>
            <span aria-hidden="true" className={`${styles.studentAvatar} ${styles.studentProfileAvatar}`}>{selectedStudent.label.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
            <div>
              <span className={styles.studentProfileEyebrow}>ASSIGNED STUDENT</span>
              <h3>{selectedStudent.label}</h3>
              <p>{selectedStudent.admissionNumber || "Admission number not provided"}</p>
            </div>
            <span className={styles.studentScopeBadge}>Read only</span>
          </div>
          {(() => {
            const attendance = attendanceFor(selectedStudent.studentId, selectedStudent.batchIds);
            return <>
          <div className={styles.detailGrid}>
            <DetailItem label="Class · board · medium" value={[selectedStudent.currentClass, selectedStudent.educationBoard, selectedStudent.medium].filter(Boolean).join(" · ") || "Not provided"} />
            <DetailItem label="Course" value={selectedStudent.courseNames.join("; ")} />
            <DetailItem label="Assigned batches" value={selectedStudent.batchNames.join("; ")} />
            <DetailItem label="Attendance rate" value={attendance.percentage === null ? "No attendance recorded" : `${attendance.percentage}%`} />
            <DetailItem label="Present sessions" value={String(attendance.present)} />
            <DetailItem label="Absent sessions" value={String(attendance.absent)} />
          </div>
          <h3 className={styles.sectionHeading}>Recent attendance</h3>
          <p className={styles.studentAttendanceNote}>Attendance percentage is calculated from marked sessions in the selected assigned batches.</p>
          {attendance.records.length ? (
            <DataTable
              columns={["Date", "Session", "Status"]}
              emptyTitle="No attendance history"
              emptyDetail="Attendance records will appear after a session is marked."
              rows={attendance.records.slice(0, 8).map(({ record, session }) => [
                session ? formatDate(session.date) : "Session unavailable",
                session?.topic || "Class session",
                <span className={record.status === "present" ? styles.statusSuccess : styles.statusWarning} key={record.id}>{record.status === "present" ? "Present" : "Absent"}</span>,
              ])}
            />
          ) : (
            <p className={styles.panelFootnote}>Attendance has not been marked for this student in this batch yet.</p>
          )}
          <div className={styles.detailActions}>
            <Link className={styles.secondaryButton} href="/teacher/my-batches">View assigned batches</Link>
            <Link className={styles.secondaryButton} href="/teacher/attendance">Open attendance</Link>
            <button className={styles.secondaryButton} onClick={() => setSelectedRosterKey("")} type="button">
              Close profile
            </button>
          </div>
            </>;
          })()}
        </section>
      )}
      </section>
    </div>
  );
}

function TimetablePage({ workspace }: { workspace: TeacherDemoWorkspace }) {
  const [batchFilter, setBatchFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [search, setSearch] = useState("");
  const [date, setDate] = useState(getTodayKey);
  const [view, setView] = useState<TeacherTimetableView>("week");
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const dates = getTeacherTimetableDates(date, view);
  const sessions = filterTeacherTimetableSessions(workspace, {
    date,
    view,
    batchId: batchFilter,
    courseId: courseFilter,
    search,
  });
  const selectedSession = sessions.find(
    (session) => session.id === selectedSessionId,
  );
  const rangeLabel =
    view === "day"
      ? formatDate(date)
      : `${formatTimetableDay(dates[0])} – ${formatTimetableDay(dates[dates.length - 1])}`;
  const days = dates.map((day) => ({
    date: day,
    sessions: sessions.filter((session) => session.date === day),
  }));
  const changeDate = (direction: -1 | 1) =>
    setDate(shiftTeacherTimetableDate(date, direction * (view === "week" ? 7 : 1)));
  const renderSession = (session: TeacherDemoWorkspace["sessions"][number]) => (
    <button
      aria-pressed={selectedSessionId === session.id}
      className={`${styles.timetableSession}${selectedSessionId === session.id ? ` ${styles.timetableSessionSelected}` : ""}`}
      key={session.id}
      onClick={() => setSelectedSessionId(session.id)}
      type="button"
    >
      <span className={styles.timetableSessionTime}>
        {formatTime(session.startTime)}–{formatTime(session.endTime)}
      </span>
      <strong>{session.topic || "Class session"}</strong>
      <span>{session.courseName} · {session.batchName}</span>
    </button>
  );

  return (
    <section className={styles.panel}>
      <PanelHeader title="My Timetable" subtitle={`${sessions.length} existing assigned session${sessions.length === 1 ? "" : "s"} · read only`} />
      <div className={styles.timetableToolbar}>
        <div aria-label="Timetable view" className={styles.timetableViewToggle} role="group">
          {(["day", "week"] as const).map((option) => (
            <button
              aria-pressed={view === option}
              className={view === option ? styles.timetableViewActive : ""}
              key={option}
              onClick={() => setView(option)}
              type="button"
            >
              {option === "day" ? "Day" : "Week"}
            </button>
          ))}
        </div>
        <div aria-label="Timetable date navigation" className={styles.timetableDateNavigation}>
          <button
            aria-label={`Previous ${view}`}
            onClick={() => changeDate(-1)}
            type="button"
          >
            ‹
          </button>
          <button onClick={() => setDate(getTodayKey())} type="button">Today</button>
          <button
            aria-label={`Next ${view}`}
            onClick={() => changeDate(1)}
            type="button"
          >
            ›
          </button>
          <strong aria-live="polite">{rangeLabel}</strong>
          <label className={styles.timetableDateInput}>
            <span className={styles.srOnly}>Choose timetable date</span>
            <input
              onChange={(event) => {
                if (event.currentTarget.value) setDate(event.currentTarget.value);
              }}
              type="date"
              value={date}
            />
          </label>
        </div>
      </div>
      <div className={styles.filterBar}>
        <SearchField label="Search assigned sessions" value={search} onChange={setSearch} placeholder="Search topic, batch, or course..." />
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter timetable by batch</span>
          <select onChange={(event) => setBatchFilter(event.currentTarget.value)} value={batchFilter}>
            <option value="">All assigned batches</option>
            {workspace.batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}
          </select>
        </label>
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter timetable by course</span>
          <select onChange={(event) => setCourseFilter(event.currentTarget.value)} value={courseFilter}>
            <option value="">All assigned courses</option>
            {workspace.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}
          </select>
        </label>
        <span className={styles.scopePill}><LockIcon /> {workspace.teacherName} · assigned scope</span>
      </div>
      {sessions.length ? (
        <div
          aria-label={view === "week" ? "Weekly timetable" : "Daily timetable"}
          className={view === "week" ? styles.timetableWeek : styles.timetableDay}
        >
          {days.map((day) => (
            <section aria-label={`${formatTimetableDay(day.date)} sessions`} className={styles.timetableDayColumn} key={day.date}>
              <button
                className={styles.timetableDayHeading}
                onClick={() => {
                  setDate(day.date);
                  setView("day");
                }}
                type="button"
              >
                <strong>{formatTimetableDay(day.date)}</strong>
                <span>{day.sessions.length} session{day.sessions.length === 1 ? "" : "s"}</span>
              </button>
              {day.sessions.length ? (
                day.sessions.map(renderSession)
              ) : (
                <p className={styles.timetableEmptyDay}>No sessions</p>
              )}
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No sessions for this date range"
          detail="Try another date or clear a search, batch, or course filter."
        />
      )}
      {selectedSession && (
        <section aria-label="Selected session details" className={styles.selectedDetail}>
          <PanelHeader title={selectedSession.topic || "Class session"} subtitle="Existing assigned session · read only" />
          <div className={styles.detailGrid}>
            <DetailItem label="Date" value={formatDate(selectedSession.date)} />
            <DetailItem label="Time" value={`${formatTime(selectedSession.startTime)}–${formatTime(selectedSession.endTime)}`} />
            <DetailItem label="Course" value={selectedSession.courseName} />
            <DetailItem label="Batch" value={selectedSession.batchName} />
          </div>
        </section>
      )}
      <p className={styles.panelFootnote}>Only existing session dates and times are shown. No sessions can be created or edited here.</p>
    </section>
  );
}

function CoursesMaterialsPage({ workspace, teacherId }: { workspace: TeacherDemoWorkspace; teacherId: string }) {
  const [activeTab, setActiveTab] = useState<"courses" | "content" | "materials">("courses");
  return (
    <div className={styles.stack}>
      <div aria-label="Courses and materials views" className={styles.moduleTabs} role="tablist">
        <button aria-selected={activeTab === "courses"} className={activeTab === "courses" ? styles.moduleTabActive : styles.moduleTab} onClick={() => setActiveTab("courses")} role="tab" type="button">My Courses</button>
        <button aria-selected={activeTab === "content"} className={activeTab === "content" ? styles.moduleTabActive : styles.moduleTab} onClick={() => setActiveTab("content")} role="tab" type="button">Syllabus &amp; Notes</button>
        <button aria-selected={activeTab === "materials"} className={activeTab === "materials" ? styles.moduleTabActive : styles.moduleTab} onClick={() => setActiveTab("materials")} role="tab" type="button">Study Materials</button>
      </div>
      {activeTab === "courses" ? <CoursesPage workspace={workspace} /> : activeTab === "content" ? <CourseContentPage workspace={workspace} /> : <StudyMaterialsPage teacherId={teacherId} workspace={workspace} />}
    </div>
  );
}

function CoursesPage({ workspace }: { workspace: TeacherDemoWorkspace }) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const filtered = filterTeacherMyCourses(workspace, {
    search,
    category: categoryFilter,
    batchId: batchFilter,
  });
  const selectedCourse = filtered.find((course) => course.id === selectedCourseId);
  const categories = [...new Set(workspace.courses.map((course) => course.category).filter(Boolean))].sort();
  return (
    <div className={styles.stack}>
      {filtered[0] && (
        <section className={`${styles.panel} ${styles.courseHero}`}>
          <span className={styles.heroBook}><BookIcon /></span>
          <div>
            <span className={styles.tag}>Assigned course</span>
            <h2>{filtered[0].name}</h2>
            <p>{filtered[0].category || "Course"}{filtered[0].duration ? ` · ${filtered[0].duration}` : ""}</p>
          </div>
        </section>
      )}
      <section className={styles.panel}>
        <PanelHeader title="My Courses" subtitle={`${filtered.length} of ${workspace.courses.length} courses linked to assigned batches`} />
        <div className={styles.filterBar}>
          <SearchField label="Search assigned courses" value={search} onChange={setSearch} placeholder="Search course, code, or category..." />
          <label className={styles.selectLabel}>
            <span className={styles.srOnly}>Filter courses by category</span>
            <select onChange={(event) => setCategoryFilter(event.currentTarget.value)} value={categoryFilter}>
              <option value="">All categories</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className={styles.selectLabel}>
            <span className={styles.srOnly}>Filter courses by assigned batch</span>
            <select onChange={(event) => setBatchFilter(event.currentTarget.value)} value={batchFilter}>
              <option value="">All assigned batches</option>
              {workspace.batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}
            </select>
          </label>
        </div>
        {filtered.length ? (
          <div aria-label="Assigned courses" className={styles.courseCards} role="group">
            {filtered.map((course) => {
              const assignedBatches = workspace.batches.filter(
                (batch) => batch.courseId === course.id,
              );
              return (
                <button
                  aria-label={`View details for ${course.name}`}
                  aria-pressed={selectedCourseId === course.id}
                  className={`${styles.courseCard}${selectedCourseId === course.id ? ` ${styles.courseCardSelected}` : ""}`}
                  key={course.id}
                  onClick={() => setSelectedCourseId(course.id)}
                  type="button"
                >
                  <span className={styles.courseCardIcon}><BookIcon /></span>
                  <span className={styles.courseCardCopy}>
                    <span className={styles.tag}>{course.category || "Course"}</span>
                    <strong>{course.name}</strong>
                    <span>{course.code || "Code not set"} · {course.duration || "Duration not set"}</span>
                    <small>{(course.subjects ?? []).length ? `${(course.subjects ?? []).length} assigned subject${(course.subjects ?? []).length === 1 ? "" : "s"}` : "Subjects not configured"} · {assignedBatches.length} assigned batch{assignedBatches.length === 1 ? "" : "es"}</small>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title={workspace.courses.length ? "No courses match these filters" : "No assigned courses"}
            detail="Courses linked to your assigned batches will appear here."
          />
        )}
        {selectedCourse && (
          <section aria-label="Selected course details" className={styles.selectedDetail}>
            <PanelHeader title={selectedCourse.name} subtitle="Assigned course metadata" />
            <div className={styles.detailGrid}>
              <DetailItem label="Course code" value={selectedCourse.code || "Not set"} />
              <DetailItem label="Category" value={selectedCourse.category || "Not set"} />
              <DetailItem label="Duration" value={selectedCourse.duration || "Not set"} />
              <DetailItem label="Assigned subjects" value={selectedCourse.subjects?.length ? selectedCourse.subjects.join(", ") : "Not configured"} />
              <DetailItem label="Assigned batches" value={String(workspace.batches.filter((batch) => batch.courseId === selectedCourse.id).length)} />
            </div>
            <div className={styles.sessionDetailList}>
              {workspace.batches.filter((batch) => batch.courseId === selectedCourse.id).map((batch) => (
                <div className={styles.sessionDetailRow} key={batch.id}>
                  <strong>{batch.name}</strong>
                  <span>Assigned batch</span>
                </div>
              ))}
              {!workspace.batches.some((batch) => batch.courseId === selectedCourse.id) && (
                <p className={styles.panelFootnote}>No assigned batches currently reference this course.</p>
              )}
            </div>
            <p className={styles.panelFootnote}>Read-only course metadata only. Curriculum and lesson content are not shown here.</p>
            <div className={styles.detailActions}>
              <Link className={styles.secondaryButton} href="/teacher/my-batches">View assigned batches</Link>
            </div>
          </section>
        )}
      </section>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.detailItem}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CourseContentPage({ workspace }: { workspace: TeacherDemoWorkspace }) {
  const [selectedCourseId, setSelectedCourseId] = useState(workspace.courses[0]?.id ?? "");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [activeTab, setActiveTab] = useState<"lessons" | "resources">("lessons");
  const [topicSearch, setTopicSearch] = useState("");
  const [search, setSearch] = useState("");
  const selectedCourse = workspace.courses.find((course) => course.id === selectedCourseId) ?? workspace.courses[0];
  const assignedBatches = workspace.batches.filter((batch) => batch.courseId === selectedCourse?.id);
  const selectedBatch = assignedBatches.find((batch) => batch.id === selectedBatchId) ?? assignedBatches[0];
  const moduleFilters = {
    courseId: selectedCourse?.id,
    batchId: selectedBatch?.id,
  };
  const assignedModules = filterTeacherCourseContentModules(workspace, moduleFilters);
  const modules = filterTeacherCourseContentModules(workspace, {
    ...moduleFilters,
    search: topicSearch,
  });
  const selectedModule = modules.find((item) => item.id === selectedModuleId) ?? modules[0];
  const lessons = filterTeacherCourseContentLessons(selectedModule, search);
  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId) ?? lessons[0];
  const resources = filterTeacherCourseContentResources(workspace, selectedModule?.id, search);

  return (
    <div className={styles.contentLayout}>
      <section className={styles.panel}>
        <PanelHeader title="Assigned courses" subtitle="Published metadata for assigned batches" />
        <div className={styles.courseList}>
          {workspace.courses.map((course) => (
            <button
              aria-pressed={course.id === selectedCourseId}
              className={styles.courseSelect}
              key={course.id}
              onClick={() => {
                setSelectedCourseId(course.id);
                setSelectedBatchId("");
                setSelectedModuleId("");
                setSelectedLessonId("");
                setActiveTab("lessons");
                setTopicSearch("");
                setSearch("");
              }}
              type="button"
            >
              <BookIcon />
              <span>{course.name}</span>
              <ChevronIcon />
            </button>
          ))}
          {!workspace.courses.length && <EmptyState title="No assigned courses" detail="Course content is limited to assigned batches." />}
        </div>
        {assignedBatches.length > 0 && (
          <>
            <label className={styles.formField}>
              <span>Assigned batch</span>
              <select
                onChange={(event) => {
                  setSelectedBatchId(event.currentTarget.value);
                  setSelectedModuleId("");
                  setSelectedLessonId("");
                  setTopicSearch("");
                  setSearch("");
                }}
                value={selectedBatch?.id ?? ""}
              >
                {assignedBatches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </select>
            </label>
            {assignedModules.length > 0 && (
              <>
                <SearchField
                  label="Search topics or modules"
                  onChange={setTopicSearch}
                  placeholder="Search topics..."
                  value={topicSearch}
                />
                <div
                  aria-label="Published course modules"
                  className={styles.courseList}
                  role="group"
                >
                  {modules.map((module) => (
                    <button
                      aria-pressed={module.id === selectedModule?.id}
                      className={styles.courseSelect}
                      key={module.id}
                      onClick={() => {
                        setSelectedModuleId(module.id);
                        setSelectedLessonId(module.lessons[0]?.id ?? "");
                      }}
                      type="button"
                    >
                      <BookIcon />
                      <span>
                        {module.title}
                        <small>
                          {filterTeacherCourseContentLessons(module).length}{" "}
                          lessons · {module.resourceCount} resources
                        </small>
                      </span>
                      <ChevronIcon />
                    </button>
                  ))}
                  {!modules.length && (
                    <EmptyState
                      title="No matching modules"
                      detail="Try another module search."
                    />
                  )}
                </div>
              </>
            )}
          </>
        )}
        {assignedBatches.length === 0 && (
          <EmptyState title="No assigned batches" detail="Published course content is limited to assigned batches." />
        )}
      </section>
      <section className={styles.panel}>
        <PanelHeader
          title={selectedCourse?.name ?? "Course outline"}
          subtitle={selectedBatch ? `${selectedBatch.name} · Published demo metadata only` : "Assigned-batch content"}
        />
        {selectedModule && (
          <div className={styles.detailGrid}>
            <DetailItem label="Module" value={selectedModule.title} />
            <DetailItem label="Lessons" value={String(filterTeacherCourseContentLessons(selectedModule).length)} />
            <DetailItem label="Resources" value={String(selectedModule.resourceCount)} />
            <DetailItem label="Status" value="Published" />
          </div>
        )}
        <div className={styles.contentTabs} aria-label="Course content areas">
          {(["lessons", "resources"] as const).map((tab) => (
            <button
              aria-pressed={activeTab === tab}
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setSearch("");
              }}
              type="button"
            >
              {tab[0].toLocaleUpperCase() + tab.slice(1)}
            </button>
          ))}
          <button className={styles.tabRestricted} disabled type="button">Assignments</button>
          <button className={styles.tabRestricted} disabled type="button">Activity</button>
        </div>
        <SearchField
          label={`Search ${activeTab} metadata`}
          onChange={setSearch}
          placeholder={`Search ${activeTab}...`}
          value={search}
        />
        {!selectedModule ? (
          <EmptyState
            title={assignedModules.length ? "No matching modules" : "No published content metadata"}
            detail={assignedModules.length ? "Try another module search." : "No published demo metadata is available for this assigned batch."}
          />
        ) : activeTab === "lessons" ? (
          <>
            <div
              aria-label="Published lessons"
              className={styles.courseList}
              role="group"
            >
              {lessons.map((lesson) => (
                <button
                  aria-pressed={lesson.id === selectedLesson?.id}
                  className={styles.courseSelect}
                  key={lesson.id}
                  onClick={() => setSelectedLessonId(lesson.id)}
                  type="button"
                >
                  <BookIcon />
                  <span>
                    {lesson.title}
                    <small>
                      {lesson.durationMinutes} min · {lesson.resourceCount}{" "}
                      {lesson.resourceCount === 1 ? "resource" : "resources"} ·{" "}
                      {lesson.publicationState}
                    </small>
                  </span>
                  <ChevronIcon />
                </button>
              ))}
            </div>
            {!lessons.length ? (
              <EmptyState title="No matching lessons" detail="Published lesson metadata will appear here." />
            ) : (
              <div aria-label="Selected lesson metadata" className={styles.detailGrid} role="group">
                <DetailItem label="Lesson" value={selectedLesson.title} />
                <DetailItem label="Duration" value={`${selectedLesson.durationMinutes} min`} />
                <DetailItem label="Resources" value={String(selectedLesson.resourceCount)} />
                <DetailItem label="Status" value={selectedLesson.publicationState} />
              </div>
            )}
          </>
        ) : (
          <DataTable
            columns={["Resource", "Type", "Access"]}
            emptyTitle="No matching resources"
            emptyDetail="Resource metadata for this published module will appear here."
            rows={resources.map((resource) => [
              <strong key="name">{resource.name}</strong>,
              resource.type,
              <span className={styles.lockedValue} key="access"><LockIcon /> File access unavailable</span>,
            ])}
          />
        )}
        <p className={styles.panelFootnote}>Fictional local-demo metadata only. Unpublished content and lesson text are withheld; file access and content authoring are disabled.</p>
      </section>
    </div>
  );
}

function AttendancePage({
  workspace,
  onDataChanged,
}: {
  workspace: TeacherDemoWorkspace;
  onDataChanged: () => void;
}) {
  const { id: teacherId } = useActiveTeacherIdentity();
  const [sessionId, setSessionId] = useState(() =>
    getPreferredAttendanceSessionId(filterTeacherAttendanceSessions(workspace)),
  );
  const [courseFilter, setCourseFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [sessionSearch, setSessionSearch] = useState("");
  const [draft, setDraft] = useState<Record<string, "present" | "absent" | "">>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setCourseFilter("");
    setBatchFilter("");
    setMonthFilter("");
    setSessionSearch("");
    setDraft({});
    setError("");
    setSaved(false);
  }, [teacherId]);
  const sessions = useMemo(
    () =>
      filterTeacherAttendanceSessions(workspace, {
        courseId: courseFilter,
        batchId: batchFilter,
        month: monthFilter,
        search: sessionSearch,
      }),
    [batchFilter, courseFilter, monthFilter, sessionSearch, workspace],
  );
  const session = sessions.find((item) => item.id === sessionId);
  const roster = workspace.roster.filter((student) => student.batchId === session?.batchId);
  const existingMarks = workspace.attendance.filter((mark) => mark.sessionId === sessionId);
  const markedCount = workspace.attendance.length;
  const presentCount = workspace.attendance.filter((mark) => mark.status === "present").length;
  const absentCount = workspace.attendance.filter((mark) => mark.status === "absent").length;
  const sessionBatchIds = new Set(workspace.sessions.map((item) => item.batchId));
  const assignedBatches = workspace.batches.filter((batch) => sessionBatchIds.has(batch.id));
  const assignedCourseIds = new Set(assignedBatches.map((batch) => batch.courseId));
  const assignedCourses = workspace.courses.filter((course) => assignedCourseIds.has(course.id));
  const filterBatches = assignedBatches.filter(
    (batch) => !courseFilter || batch.courseId === courseFilter,
  );
  const months = [
    ...new Set(workspace.sessions.map((item) => item.date.slice(0, 7))),
  ].sort((left, right) => right.localeCompare(left));

  useEffect(() => {
    if (!sessions.some((item) => item.id === sessionId)) {
      setSessionId(getPreferredAttendanceSessionId(sessions));
    }
  }, [sessionId, sessions]);

  useEffect(() => {
    setDraft({});
    setError("");
    setSaved(false);
  }, [sessionId]);

  function submitAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) {
      setError("Select an existing session from an assigned batch.");
      return;
    }
    const marks = [];
    for (const student of roster) {
      const current = existingMarks.find((mark) => mark.studentId === student.studentId);
      const currentStatus =
        current?.status === "present" || current?.status === "absent"
          ? current.status
          : "";
      const status = draft[student.studentId] || currentStatus;
      if (status !== "present" && status !== "absent") {
        setError("Choose Present or Absent for every learner before saving.");
        return;
      }
      marks.push({
        studentId: student.studentId,
        status,
      });
    }

    try {
      saveTeacherAttendance(teacherId, session.id, marks);
      setError("");
      setSaved(true);
      onDataChanged();
    } catch (saveError) {
      setSaved(false);
      setError(messageFromError(saveError));
    }
  }

  return (
    <div className={styles.stack}>
      <div className={styles.kpiGrid}>
        <KpiCard icon="calendar" label="Assigned sessions" value={workspace.sessions.length} detail="Existing sessions only" />
        <KpiCard icon="attendance" label="Attendance marks" value={markedCount} detail={`${presentCount} present · ${absentCount} absent`} />
        <KpiCard icon="students" label="Assigned learners" value={workspace.roster.length} detail="Names withheld" />
      </div>
      <div className={styles.attendanceLayout}>
        <section className={styles.panel}>
          <PanelHeader title="Attendance marking" subtitle="Present/Absent marks for existing sessions in assigned batches" />
          {workspace.sessions.length ? (
            <form className={styles.attendanceForm} id="attendance-marking" onSubmit={submitAttendance}>
              <div className={styles.formGrid}>
                <label className={styles.formField}>
                  <span>Filter by assigned course</span>
                  <select
                    onChange={(event) => {
                      setCourseFilter(event.currentTarget.value);
                      setBatchFilter("");
                    }}
                    value={courseFilter}
                  >
                    <option value="">All assigned courses</option>
                    {assignedCourses.map((course) => (
                      <option key={course.id} value={course.id}>{course.name}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Filter by assigned batch</span>
                  <select
                    onChange={(event) => setBatchFilter(event.currentTarget.value)}
                    value={batchFilter}
                  >
                    <option value="">All assigned batches</option>
                    {filterBatches.map((batch) => (
                      <option key={batch.id} value={batch.id}>{batch.name}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Filter by month</span>
                  <select
                    onChange={(event) => setMonthFilter(event.currentTarget.value)}
                    value={monthFilter}
                  >
                    <option value="">All months</option>
                    {months.map((month) => (
                      <option key={month} value={month}>{formatAttendanceMonth(month)}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className={styles.filterBar}>
                <SearchField
                  label="Search assigned sessions"
                  onChange={setSessionSearch}
                  placeholder="Search topic, batch, course, or date..."
                  value={sessionSearch}
                />
                <button
                  className={styles.secondaryButton}
                  onClick={() => {
                    setCourseFilter("");
                    setBatchFilter("");
                    setMonthFilter("");
                    setSessionSearch("");
                    setError("");
                    setSaved(false);
                  }}
                  type="button"
                >
                  Clear filters
                </button>
                <span>{sessions.length} matching sessions</span>
              </div>
              {sessions.length ? (
                <>
                  <label className={styles.formField}>
                    <span>Existing assigned session</span>
                    <select onChange={(event) => setSessionId(event.currentTarget.value)} value={sessionId}>
                      {sessions.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.batchName} · {formatDate(item.date)} · {item.topic || "Class session"}
                        </option>
                      ))}
                    </select>
                  </label>
                  {session && (
                    <div className={styles.sessionSummary}>
                      <strong>{session.topic || "Class session"}</strong>
                      <span>{session.courseName} · {session.batchName}</span>
                      <span>{formatDate(session.date)} · {formatTime(session.startTime)}–{formatTime(session.endTime)}</span>
                    </div>
                  )}
                  {roster.length ? (
                    <div className={styles.markList}>
                      {roster.map((student) => {
                        const current = existingMarks.find((mark) => mark.studentId === student.studentId);
                        const currentStatus =
                          current?.status === "present" || current?.status === "absent"
                            ? current.status
                            : "";
                        return (
                          <label className={styles.markRow} key={student.studentId}>
                            <span>
                              <strong>{student.label}</strong>
                              <small>{student.courseName} · {student.batchName}</small>
                              <small>{currentStatus ? `Saved mark: ${currentStatus === "present" ? "Present" : "Absent"}` : "Not marked yet"}</small>
                            </span>
                            <select
                              aria-label={`Attendance for ${student.label}`}
                              onChange={(event) => {
                                const value = event.currentTarget.value;
                                if (value === "present" || value === "absent" || value === "") {
                                  setDraft((currentDraft) => ({ ...currentDraft, [student.studentId]: value }));
                                }
                              }}
                              value={draft[student.studentId] ?? currentStatus}
                            >
                              <option value="">Choose status</option>
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                            </select>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState title="No enrolled learners" detail="There are no roster entries for this session's batch." />
                  )}
                  {error && <p className={styles.formError} role="alert">{error}</p>}
                  {saved && <p className={styles.formSuccess} role="status">Attendance saved to local demo data.</p>}
                  <button className={styles.primaryButton} disabled={!roster.length} type="submit">Save attendance</button>
                </>
              ) : (
                <EmptyState title="No matching sessions" detail="Change the filters to find an existing session in your assigned batches." />
              )}
            </form>
          ) : (
            <EmptyState title="No existing attendance sessions" detail="Teachers may mark attendance only for a session already created for an assigned batch. Session creation is not available here." />
          )}
        </section>

        <section className={styles.panel}>
          <PanelHeader title="Attendance history" subtitle="Session-wise marks in your assigned scope" />
          {sessions.length ? (
            <div className={styles.sessionHistory}>
              {sessions.map((item) => {
                const records = workspace.attendance.filter((mark) => mark.sessionId === item.id);
                const present = records.filter((mark) => mark.status === "present").length;
                const absent = records.filter((mark) => mark.status === "absent").length;
                return (
                  <div className={styles.historyRow} key={item.id}>
                    <span className={styles.historyDate}>{formatDate(item.date)}</span>
                    <span className={styles.historyCopy}>
                      <strong>{item.topic || "Class session"}</strong>
                      <small>{item.batchName} · {item.courseName}</small>
                    </span>
                    <span className={styles.rowCount}>{records.length} marked · {present} P / {absent} A</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState title={workspace.sessions.length ? "No matching history" : "No attendance history"} detail="Assigned-batch sessions will appear when available." />
          )}
        </section>
      </div>
    </div>
  );
}

const teacherMaterialRepository = new IndexedDbTeacherMaterialRepository();

function makeEmptyTeacherMaterialDraft(
  scope: TeacherMaterialScope,
  preferredCourseId = "",
  preferredBatchId = "",
): TeacherMaterialDraft {
  const course = scope.courses.find((item) => item.id === preferredCourseId) ?? scope.courses[0];
  const batches = scope.batches.filter((batch) => batch.courseId === course?.id);
  const batch = batches.find((item) => item.id === preferredBatchId) ?? batches[0];
  return {
    courseId: course?.id ?? "",
    batchId: batch?.id ?? "",
    subject: subjectsForCourse(course)[0] ?? "",
    title: "",
    kind: "Academic note",
    description: "",
    body: "",
  };
}

function StudyMaterialsPage({ workspace, teacherId }: { workspace: TeacherDemoWorkspace; teacherId: string }) {
  const scope = useMemo<TeacherMaterialScope>(() => ({
    courses: workspace.courses.map(({ id, name, subjects }) => ({ id, name, subjects })),
    batches: workspace.batches.map(({ id, name, courseId }) => ({ id, name, courseId })),
  }), [workspace.batches, workspace.courses]);
  const [materials, setMaterials] = useState<TeacherManagedMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [kindFilter, setKindFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TeacherMaterialDraft>(() => makeEmptyTeacherMaterialDraft(scope));
  const [formOpen, setFormOpen] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState("");

  useEffect(() => {
    let current = true;
    setLoading(true);
    setLoadError("");
    seedTeacherDemoMaterials(teacherId, scope, teacherMaterialRepository)
      .then((records) => {
        if (current) setMaterials(records);
      })
      .catch((error: unknown) => {
        if (current) setLoadError(messageFromError(error));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => { current = false; };
  }, [scope, teacherId]);

  useEffect(() => () => {
    if (attachmentUrl) URL.revokeObjectURL(attachmentUrl);
  }, [attachmentUrl]);

  const filteredMaterials = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const courseById = new Map(scope.courses.map((course) => [course.id, course]));
    const batchById = new Map(scope.batches.map((batch) => [batch.id, batch]));
    return materials.filter((material) => {
      const course = courseById.get(material.courseId);
      const batch = batchById.get(material.batchId);
      return (
        (showArchived || !material.archived) &&
        (!courseFilter || material.courseId === courseFilter) &&
        (!batchFilter || material.batchId === batchFilter) &&
        (!subjectFilter || material.subject === subjectFilter) &&
        (!kindFilter || material.kind === kindFilter) &&
        `${material.title} ${material.subject} ${material.kind} ${material.description} ${course?.name ?? ""} ${batch?.name ?? ""}`
          .toLocaleLowerCase().includes(query)
      );
    });
  }, [batchFilter, courseFilter, kindFilter, materials, scope, search, showArchived, subjectFilter]);

  const selectedMaterial = materials.find((material) => material.id === selectedMaterialId) ?? filteredMaterials[0];
  const filterBatches = scope.batches.filter((batch) => !courseFilter || batch.courseId === courseFilter);
  const filterSubjects = [...new Set(scope.courses
    .filter((course) => !courseFilter || course.id === courseFilter)
    .flatMap((course) => subjectsForCourse(course)))].sort();
  const formCourse = scope.courses.find((course) => course.id === draft.courseId);
  const formBatches = scope.batches.filter((batch) => batch.courseId === draft.courseId);
  const formSubjects = subjectsForCourse(formCourse);
  const currentAttachment = materials.find((material) => material.id === editingId)?.attachmentName ?? "";

  useEffect(() => {
    setAttachmentUrl("");
  }, [selectedMaterial?.id]);

  function startCreate() {
    const next = makeEmptyTeacherMaterialDraft(scope, courseFilter, batchFilter);
    setEditingId(null);
    setDraft(next);
    setSuccess("");
    setActionError("");
    setFormOpen(true);
  }

  function startEdit(material: TeacherManagedMaterial) {
    setEditingId(material.id);
    setDraft({
      courseId: material.courseId,
      batchId: material.batchId,
      subject: material.subject,
      title: material.title,
      kind: material.kind,
      description: material.description,
      body: material.body,
      attachment: undefined,
    });
    setSuccess("");
    setActionError("");
    setFormOpen(true);
  }

  async function reloadMaterials() {
    setMaterials(await listTeacherManagedMaterials(teacherId, scope, teacherMaterialRepository));
  }

  async function saveMaterial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setSuccess("");
    try {
      const saved = editingId
        ? await updateTeacherMaterial(teacherId, scope, editingId, draft, teacherMaterialRepository)
        : await createTeacherMaterial(teacherId, scope, draft, teacherMaterialRepository);
      await reloadMaterials();
      setSelectedMaterialId(saved.id);
      setAttachmentUrl("");
      setFormOpen(false);
      setEditingId(null);
      setSuccess(editingId ? "Material updated and saved in this browser." : "Material created and saved in this browser.");
    } catch (error) {
      setActionError(messageFromError(error));
    }
  }

  async function toggleArchived(material: TeacherManagedMaterial) {
    setActionError("");
    setSuccess("");
    try {
      await setTeacherMaterialArchived(teacherId, scope, material.id, !material.archived, teacherMaterialRepository);
      await reloadMaterials();
      setSelectedMaterialId(material.id);
      setSuccess(material.archived ? "Material restored." : "Material archived. You can restore it any time.");
    } catch (error) {
      setActionError(messageFromError(error));
    }
  }

  async function prepareAttachment(material: TeacherManagedMaterial) {
    if (!material.attachment) return;
    if (attachmentUrl) URL.revokeObjectURL(attachmentUrl);
    setAttachmentUrl(URL.createObjectURL(material.attachment));
  }

  return (
    <section className={`${styles.panel} ${styles.materialsPanel}`}>
      <div className={styles.materialsHeading}>
        <PanelHeader title="Study Materials" subtitle="Create and manage notes and files for your assigned classes." />
        <button className={styles.primaryButton} disabled={!scope.courses.length || !scope.batches.length} onClick={startCreate} type="button"><PlusIcon /> Add material</button>
      </div>
      <div className={styles.materialsSummary}>
        <div><strong>{materials.filter((item) => !item.archived).length}</strong><span>Active materials</span></div>
        <div><strong>{scope.courses.length}</strong><span>Assigned courses</span></div>
        <div><strong>{scope.batches.length}</strong><span>Assigned batches</span></div>
        <label className={styles.archiveToggle}><input checked={showArchived} onChange={(event) => setShowArchived(event.currentTarget.checked)} type="checkbox" /> Include archived</label>
      </div>
      <div className={styles.filterBar}>
        <SearchField label="Search assigned materials" onChange={setSearch} placeholder="Search title, subject, course, or batch…" value={search} />
        <label className={styles.selectLabel}><span className={styles.srOnly}>Filter materials by assigned course</span><select onChange={(event) => { setCourseFilter(event.currentTarget.value); setBatchFilter(""); }} value={courseFilter}><option value="">All assigned courses</option>{scope.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
        <label className={styles.selectLabel}><span className={styles.srOnly}>Filter materials by assigned subject</span><select onChange={(event) => setSubjectFilter(event.currentTarget.value)} value={subjectFilter}><option value="">All assigned subjects</option>{filterSubjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
        <label className={styles.selectLabel}><span className={styles.srOnly}>Filter materials by assigned batch</span><select onChange={(event) => setBatchFilter(event.currentTarget.value)} value={batchFilter}><option value="">All assigned batches</option>{filterBatches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}</select></label>
        <label className={styles.selectLabel}><span className={styles.srOnly}>Filter materials by type</span><select onChange={(event) => setKindFilter(event.currentTarget.value)} value={kindFilter}><option value="">All material types</option>{(["Academic note", "PDF", "Worksheet", "Study material"] as TeacherMaterialKind[]).map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></label>
        <button className={styles.secondaryButton} onClick={() => { setSearch(""); setCourseFilter(""); setBatchFilter(""); setSubjectFilter(""); setKindFilter(""); }} type="button">Clear filters</button>
      </div>
      {success && <p className={styles.materialSuccess} role="status">{success}</p>}
      {actionError && <p className={styles.materialError} role="alert">{actionError}</p>}
      {loadError ? <p className={styles.materialError} role="alert">{loadError}</p> : loading ? <p className={styles.materialLoading} role="status">Loading assigned materials…</p> : filteredMaterials.length ? (
        <div className={styles.materialsLayout}>
          <div aria-label="Assigned study materials" className={styles.materialList} role="list">
            {filteredMaterials.map((material) => {
              const course = scope.courses.find((item) => item.id === material.courseId);
              const batch = scope.batches.find((item) => item.id === material.batchId);
              return <button aria-pressed={selectedMaterial?.id === material.id} className={styles.materialListItem} key={material.id} onClick={() => setSelectedMaterialId(material.id)} role="listitem" type="button">
                <span className={styles.materialTypeIcon}>{material.kind === "Academic note" ? "N" : material.kind === "Worksheet" ? "W" : "PDF"}</span>
                <span className={styles.materialListCopy}><strong>{material.title}</strong><span>{material.subject} · {course?.name}</span><small>{batch?.name} · {material.kind}{material.archived ? " · Archived" : ""}</small></span>
                <ChevronIcon />
              </button>;
            })}
          </div>
          {selectedMaterial && <article aria-label="Selected material details" className={styles.materialDetail}>
            <div className={styles.materialDetailHead}><div><span className={styles.tag}>{selectedMaterial.kind}{selectedMaterial.archived ? " · Archived" : ""}</span><h3>{selectedMaterial.title}</h3><p>{selectedMaterial.subject} · {scope.courses.find((item) => item.id === selectedMaterial.courseId)?.name} · {scope.batches.find((item) => item.id === selectedMaterial.batchId)?.name}</p></div><button aria-label={`Edit ${selectedMaterial.title}`} className={styles.secondaryButton} onClick={() => startEdit(selectedMaterial)} type="button">Edit</button></div>
            {selectedMaterial.description && <p className={styles.materialDescription}>{selectedMaterial.description}</p>}
            {selectedMaterial.body && <div className={styles.materialBody}><strong>Notes &amp; instructions</strong><p>{selectedMaterial.body}</p></div>}
            {selectedMaterial.attachmentName && <div className={styles.materialFileRow}><span className={styles.materialFileGlyph}>↧</span><span><strong>{selectedMaterial.attachmentName}</strong><small>{(selectedMaterial.attachmentSize / (1024 * 1024)).toFixed(2)} MB · Stored privately in this browser</small></span><button className={styles.secondaryButton} onClick={() => void prepareAttachment(selectedMaterial)} type="button">Prepare download</button></div>}
            {attachmentUrl && selectedMaterial.attachmentName && <div className={styles.detailActions}><a className={styles.secondaryButton} download={selectedMaterial.attachmentName} href={attachmentUrl}>Download file</a>{selectedMaterial.kind === "PDF" && <a className={styles.secondaryButton} href={attachmentUrl} rel="noreferrer" target="_blank">Open PDF</a>}</div>}
            <div className={styles.materialMeta}><span>Updated {formatDate(selectedMaterial.updatedAt.slice(0, 10))}</span><button className={selectedMaterial.archived ? styles.secondaryButton : styles.archiveButton} onClick={() => void toggleArchived(selectedMaterial)} type="button">{selectedMaterial.archived ? "Restore material" : "Archive material"}</button></div>
          </article>}
        </div>
      ) : <EmptyState title={materials.length ? "No materials match these filters" : "No assigned materials"} detail={materials.length ? "Try clearing a filter or search term." : "Materials will appear here only for your assigned courses and batches."} />}
          {formOpen && <div aria-labelledby="teacher-material-form-title" className={styles.materialFormWrap}>
        <form className={styles.materialForm} onSubmit={(event) => void saveMaterial(event)}>
          <div className={styles.materialFormHeading}><div><span className={styles.tag}>{editingId ? "Edit material" : "New material"}</span><h3 id="teacher-material-form-title">{editingId ? "Update class material" : "Add a class material"}</h3><p>Only your assigned courses, subjects and batches are available here.</p></div><button aria-label="Close material form" className={styles.materialClose} onClick={() => { setFormOpen(false); setEditingId(null); }} type="button">×</button></div>
          <div className={styles.materialFormGrid}>
            <label className={styles.formField}><span>Title</span><input maxLength={120} onChange={(event) => setDraft((value) => ({ ...value, title: event.currentTarget.value }))} required value={draft.title} /></label>
            <label className={styles.formField}><span>Material type</span><select onChange={(event) => setDraft((value) => ({ ...value, kind: event.currentTarget.value as TeacherMaterialKind }))} value={draft.kind}>{(["Academic note", "PDF", "Worksheet", "Study material"] as TeacherMaterialKind[]).map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></label>
            <label className={styles.formField}><span>Assigned course</span><select onChange={(event) => { const courseId = event.currentTarget.value; const nextCourse = scope.courses.find((course) => course.id === courseId); const nextBatch = scope.batches.find((batch) => batch.courseId === courseId); setDraft((value) => ({ ...value, courseId, batchId: nextBatch?.id ?? "", subject: subjectsForCourse(nextCourse)[0] ?? "" })); }} required value={draft.courseId}>{scope.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
            <label className={styles.formField}><span>Assigned subject</span><select onChange={(event) => setDraft((value) => ({ ...value, subject: event.currentTarget.value }))} required value={draft.subject}>{formSubjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
            <label className={styles.formField}><span>Assigned batch</span><select onChange={(event) => setDraft((value) => ({ ...value, batchId: event.currentTarget.value }))} required value={draft.batchId}>{formBatches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}</select></label>
            <label className={styles.formField}><span>Description <small>Optional</small></span><input maxLength={500} onChange={(event) => setDraft((value) => ({ ...value, description: event.currentTarget.value }))} value={draft.description} /></label>
          </div>
          <label className={`${styles.formField} ${styles.materialBodyField}`}><span>Note content / learner instructions {draft.kind === "Academic note" && <small>Required for academic notes</small>}</span><textarea maxLength={50000} onChange={(event) => setDraft((value) => ({ ...value, body: event.currentTarget.value }))} placeholder="Add key points, worked examples, or worksheet instructions…" rows={6} value={draft.body} /></label>
          <label className={`${styles.formField} ${styles.materialUpload}`}><span>Attach a file <small>{draft.kind === "PDF" ? "PDF required · up to 20 MB" : "Optional · PDF, Office document or text · up to 20 MB"}</small></span><input accept={draft.kind === "PDF" ? ".pdf,application/pdf" : ".pdf,.doc,.docx,.odt,.ppt,.pptx,.xls,.xlsx,.txt,application/pdf,text/plain"} onChange={(event) => setDraft((value) => ({ ...value, attachment: event.currentTarget.files?.[0] ?? undefined }))} type="file" />{draft.attachment && <small className={styles.materialSelectedFile}>Selected: {(draft.attachment as Blob & { name?: string }).name ?? "file"} <button onClick={() => setDraft((value) => ({ ...value, attachment: null }))} type="button">Remove file</button></small>}{draft.attachment === undefined && currentAttachment && <small className={styles.materialSelectedFile}>Current file: {currentAttachment} <button onClick={() => setDraft((value) => ({ ...value, attachment: null }))} type="button">Remove file</button></small>}</label>
          <div className={styles.materialFormActions}><button className={styles.secondaryButton} onClick={() => { setFormOpen(false); setEditingId(null); }} type="button">Cancel</button><button className={styles.primaryButton} type="submit">{editingId ? "Save changes" : "Create material"}</button></div>
        </form>
      </div>}
      <p className={styles.panelFootnote}>Local demo only. Notes and attachments are stored on this browser; uploaded files are limited to your assigned classes.</p>
    </section>
  );
}

function LiveClassesPage({
  workspace,
  onDataChanged,
}: {
  workspace: TeacherDemoWorkspace;
  onDataChanged: () => void;
}) {
  const { id: teacherId } = useActiveTeacherIdentity();
  const [editing, setEditing] = useState<TeacherLiveClass | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const sessions = useMemo(
    () =>
      filterTeacherLiveClasses(workspace, {
        search,
        courseId: courseFilter,
        batchId: batchFilter,
        month: monthFilter,
      }),
    [batchFilter, courseFilter, monthFilter, search, workspace],
  );
  const selectedSession =
    sessions.find((session) => session.id === selectedSessionId) ?? sessions[0];
  const months = [
    ...new Set(
      filterTeacherLiveClasses(workspace).map((session) =>
        session.date.slice(0, 7),
      ),
    ),
  ].sort((left, right) => right.localeCompare(left));
  const filterBatches = workspace.batches.filter(
    (batch) => !courseFilter || batch.courseId === courseFilter,
  );

  useEffect(() => {
    setSearch("");
    setCourseFilter("");
    setBatchFilter("");
    setMonthFilter("");
    setSelectedSessionId("");
  }, [workspace.teacherId]);

  useEffect(() => {
    if (!sessions.some((session) => session.id === selectedSessionId)) {
      setSelectedSessionId(sessions[0]?.id ?? "");
    }
  }, [selectedSessionId, sessions]);

  function save(input: TeacherLiveClassInput) {
    try {
      if (editing) {
        updateTeacherLiveClass(teacherId, editing.id, {
          title: input.title,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          joinUrl: input.joinUrl,
        });
      } else {
        createTeacherLiveClass(teacherId, input);
      }
      setDialogOpen(false);
      setEditing(null);
      setError("");
      setSelectedSessionId(editing?.id ?? selectedSessionId);
      setSuccess(editing ? "Session details updated in local demo data." : "Session added to local demo data.");
      onDataChanged();
    } catch (saveError) {
      setError(messageFromError(saveError));
    }
  }

  return (
    <>
      {success && <p className={styles.formSuccess} role="status">{success}</p>}
      {error && <p className={styles.formError} role="alert">{error}</p>}
      <section className={styles.panel}>
        <PanelHeader
          title="Live Classes"
          subtitle={`${sessions.length} of ${workspace.liveClasses.length} assigned-batch sessions`}
        />
        <div className={styles.filterBar}>
          <SearchField
            label="Search assigned Live Classes"
            onChange={setSearch}
            placeholder="Search title, course, batch, date, or link..."
            value={search}
          />
          <label className={styles.selectLabel}>
            <span className={styles.srOnly}>Filter Live Classes by assigned course</span>
            <select
              onChange={(event) => {
                setCourseFilter(event.currentTarget.value);
                setBatchFilter("");
              }}
              value={courseFilter}
            >
              <option value="">All assigned courses</option>
              {workspace.courses.map((course) => (
                <option key={course.id} value={course.id}>{course.name}</option>
              ))}
            </select>
          </label>
          <label className={styles.selectLabel}>
            <span className={styles.srOnly}>Filter Live Classes by assigned batch</span>
            <select
              onChange={(event) => setBatchFilter(event.currentTarget.value)}
              value={batchFilter}
            >
              <option value="">All assigned batches</option>
              {filterBatches.map((batch) => (
                <option key={batch.id} value={batch.id}>{batch.name}</option>
              ))}
            </select>
          </label>
          <label className={styles.selectLabel}>
            <span className={styles.srOnly}>Filter Live Classes by month</span>
            <select onChange={(event) => setMonthFilter(event.currentTarget.value)} value={monthFilter}>
              <option value="">All months</option>
              {months.map((month) => (
                <option key={month} value={month}>{formatAttendanceMonth(month)}</option>
              ))}
            </select>
          </label>
          <button
            className={styles.secondaryButton}
            onClick={() => {
              setSearch("");
              setCourseFilter("");
              setBatchFilter("");
              setMonthFilter("");
            }}
            type="button"
          >
            Clear filters
          </button>
        </div>
        <DataTable
          columns={["Session", "Batch", "Date", "Time", "Joining link", "Action"]}
          emptyTitle={workspace.liveClasses.length ? "No Live Classes match these filters" : "No Live Classes scheduled"}
          emptyDetail="Only sessions linked to your assigned batches appear here."
          rows={sessions.map((session) => {
            const batch = workspace.batches.find((item) => item.id === session.batchId);
            return [
              <button
                aria-label={`View details for ${session.title}`}
                aria-pressed={selectedSession?.id === session.id}
                className={styles.textButton}
                key="session"
                onClick={() => setSelectedSessionId(session.id)}
                type="button"
              >
                {session.title}
              </button>,
              batch?.name ?? "Assigned batch",
              formatDate(session.date),
              `${formatTime(session.startTime)}–${formatTime(session.endTime)}`,
              session.joinUrl ? (
                <a className={styles.safeLink} href={session.joinUrl} key="link" rel="noreferrer" target="_blank">Open link</a>
              ) : <span key="link">Not added</span>,
              <button
                className={styles.textButton}
                key="edit"
                onClick={() => {
                  setEditing(session);
                  setError("");
                  setSuccess("");
                  setDialogOpen(true);
                }}
                type="button"
              >
                Edit details
              </button>,
            ];
          })}
        />
        {selectedSession && (
          <section aria-label="Selected Live Class details" className={styles.selectedDetail}>
            <PanelHeader title={selectedSession.title} subtitle="Assigned-batch session details" />
            <div className={styles.detailGrid}>
              <DetailItem label="Course" value={workspace.batches.find((batch) => batch.id === selectedSession.batchId)?.courseName ?? "Assigned course"} />
              <DetailItem label="Assigned batch" value={workspace.batches.find((batch) => batch.id === selectedSession.batchId)?.name ?? "Assigned batch"} />
              <DetailItem label="Date" value={formatDate(selectedSession.date)} />
              <DetailItem label="Time" value={`${formatTime(selectedSession.startTime)}–${formatTime(selectedSession.endTime)}`} />
            </div>
            <div className={styles.detailActions}>
              {selectedSession.joinUrl ? (
                <a className={styles.secondaryButton} href={selectedSession.joinUrl} rel="noreferrer" target="_blank">
                  Open external joining link
                </a>
              ) : (
                <span className={styles.panelFootnote}>No external joining link added.</span>
              )}
              <button
                className={styles.secondaryButton}
                onClick={() => {
                  setEditing(selectedSession);
                  setError("");
                  setSuccess("");
                  setDialogOpen(true);
                }}
                type="button"
              >
                Edit details
              </button>
            </div>
          </section>
        )}
        <p className={styles.panelFootnote}>Delete, publish, and built-in video actions are not available.</p>
      </section>
      {dialogOpen && (
        <LiveClassDialog
          batches={workspace.batches}
          initialRecord={editing}
          error={error}
          onClose={() => {
            setDialogOpen(false);
            setEditing(null);
            setError("");
          }}
          onSave={save}
        />
      )}
    </>
  );
}

function LiveClassLauncher({
  batches,
  onSaved,
}: {
  batches: TeacherDemoWorkspace["batches"];
  onSaved: () => void;
}) {
  const { id: teacherId } = useActiveTeacherIdentity();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  function save(input: TeacherLiveClassInput) {
    try {
      createTeacherLiveClass(teacherId, input);
      setError("");
      setOpen(false);
      onSaved();
    } catch (saveError) {
      setError(messageFromError(saveError));
    }
  }

  return (
    <>
      <button
        className={styles.primaryButton}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        type="button"
      >
        <PlusIcon />
        Schedule session
      </button>
      {open && (
        <LiveClassDialog
          batches={batches}
          error={error}
          onClose={() => setOpen(false)}
          onSave={save}
        />
      )}
    </>
  );
}

function LiveClassDialog({
  batches,
  initialRecord,
  error,
  onClose,
  onSave,
}: {
  batches: TeacherDemoWorkspace["batches"];
  initialRecord?: TeacherLiveClass | null;
  error: string;
  onClose: () => void;
  onSave: (input: TeacherLiveClassInput) => void;
}) {
  const [batchId, setBatchId] = useState(initialRecord?.batchId ?? batches[0]?.id ?? "");
  const [title, setTitle] = useState(initialRecord?.title ?? "");
  const [date, setDate] = useState(initialRecord?.date ?? "");
  const [startTime, setStartTime] = useState(initialRecord?.startTime ?? "");
  const [endTime, setEndTime] = useState(initialRecord?.endTime ?? "");
  const [joinUrl, setJoinUrl] = useState(initialRecord?.joinUrl ?? "");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({ batchId, title, date, startTime, endTime, joinUrl });
  }

  return (
    <div className={styles.modalBackdrop} onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section aria-labelledby="live-class-dialog-title" aria-modal="true" className={styles.dialog} role="dialog">
        <div className={styles.dialogHeader}>
          <div>
            <h2 id="live-class-dialog-title">{initialRecord ? "Edit session details" : "Schedule a Live Class"}</h2>
            <p>Only assigned batches and session details can be changed.</p>
          </div>
          <button aria-label="Close dialog" className={styles.closeButton} onClick={onClose} type="button">×</button>
        </div>
        <form className={styles.dialogForm} onSubmit={submit}>
          <label className={styles.formField}>
            <span>Assigned batch</span>
            <select disabled={Boolean(initialRecord)} onChange={(event) => setBatchId(event.currentTarget.value)} required value={batchId}>
              {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name} · {batch.courseName}</option>)}
            </select>
          </label>
          <label className={styles.formField}>
            <span>Session title</span>
            <input maxLength={100} onChange={(event) => setTitle(event.currentTarget.value)} required value={title} />
          </label>
          <label className={styles.formField}>
            <span>Date</span>
            <input onChange={(event) => setDate(event.currentTarget.value)} required type="date" value={date} />
          </label>
          <div className={styles.formGrid}>
            <label className={styles.formField}>
              <span>Start time</span>
              <input onChange={(event) => setStartTime(event.currentTarget.value)} required type="time" value={startTime} />
            </label>
            <label className={styles.formField}>
              <span>End time</span>
              <input onChange={(event) => setEndTime(event.currentTarget.value)} required type="time" value={endTime} />
            </label>
          </div>
          <label className={styles.formField}>
            <span>External joining link (optional)</span>
            <input
              autoComplete="url"
              onChange={(event) => setJoinUrl(event.currentTarget.value)}
              placeholder="https://…"
              type="url"
              value={joinUrl}
            />
          </label>
          <p className={styles.fieldHint}>Local demo time only. No video provider, publishing, or notifications are connected.</p>
          {error && <p className={styles.formError} role="alert">{error}</p>}
          <div className={styles.dialogActions}>
            <button className={styles.secondaryButton} onClick={onClose} type="button">Cancel</button>
            <button className={styles.primaryButton} type="submit">{initialRecord ? "Save details" : "Schedule session"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

const teacherAssignmentRepository = new IndexedDbTeacherAssignmentRepository();

function nextAssignmentDate() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function makeAssignmentDraft(scope: TeacherAssignmentScope): TeacherAssignmentDraft {
  const course = scope.courses[0];
  const batch = scope.batches.find((item) => item.courseId === course?.id);
  return {
    courseId: course?.id ?? "",
    batchId: batch?.id ?? "",
    subject: course?.subjects?.[0] ?? course?.name ?? "",
    title: "",
    dueDate: nextAssignmentDate(),
    instructions: "",
  };
}

function AssignmentsPage({ workspace, teacherId }: { workspace: TeacherDemoWorkspace; teacherId: string }) {
  const scope = useMemo<TeacherAssignmentScope>(() => ({
    courses: workspace.courses.map(({ id, name, subjects }) => ({ id, name, subjects })),
    batches: workspace.batches.map(({ id, name, courseId }) => ({ id, name, courseId })),
    students: [...workspace.roster.reduce((students, entry) => {
      const existing = students.get(entry.studentId) ?? {
        id: entry.studentId,
        name: entry.label,
        admissionNumber: entry.admissionNumber,
        batchIds: [],
      };
      existing.batchIds.push(entry.batchId);
      students.set(entry.studentId, existing);
      return students;
    }, new Map<string, { id: string; name: string; admissionNumber: string; batchIds: string[] }>()).values()],
  }), [workspace.batches, workspace.courses, workspace.roster]);
  const [assignments, setAssignments] = useState<TeacherAssignmentRecord[]>([]);
  const [submissions, setSubmissions] = useState<StudentAssignmentSubmission[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<TeacherAssignmentDraft>(() => makeAssignmentDraft(scope));
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [submissionNotes, setSubmissionNotes] = useState<Record<string, string>>({});
  const [download, setDownload] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    seedTeacherDemoAssignments(teacherId, scope, teacherAssignmentRepository)
      .then((records) => { if (active) setAssignments(records); })
      .catch((error: unknown) => { if (active) setLoadError(messageFromError(error)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scope, teacherId]);

  const selected = assignments.find(({ id }) => id === selectedId) ?? assignments[0];
  const course = scope.courses.find(({ id }) => id === draft.courseId);
  const batches = scope.batches.filter(({ courseId }) => courseId === draft.courseId);
  const subjects = (course?.subjects ?? []).filter(Boolean);
  const options = subjects.length ? subjects : course ? [course.name] : [];

  useEffect(() => {
    setDownload(null);
  }, [selected?.id]);
  useEffect(() => () => {
    if (download?.url) URL.revokeObjectURL(download.url);
  }, [download]);

  useEffect(() => {
    let active = true;
    if (!selected) { setSubmissions([]); return () => { active = false; }; }
    listTeacherAssignmentSubmissions(teacherId, scope, selected.id, teacherAssignmentRepository)
      .then((records) => { if (active) setSubmissions(records); })
      .catch((error: unknown) => { if (active) setActionError(messageFromError(error)); });
    return () => { active = false; };
  }, [scope, selected?.id, teacherId]);

  async function refresh() {
    setAssignments(await listTeacherAssignments(teacherId, scope, teacherAssignmentRepository));
    if (selected) setSubmissions(await listTeacherAssignmentSubmissions(teacherId, scope, selected.id, teacherAssignmentRepository));
  }

  useEffect(() => subscribeTeacherAssignmentChanges(() => {
    void refresh().catch((error: unknown) => setActionError(messageFromError(error)));
  }), [scope, selected?.id, teacherId]);

  function startNew() {
    setDraft(makeAssignmentDraft(scope));
    setActionError("");
    setSuccess("");
    setFormOpen(true);
  }

  async function saveAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setSuccess("");
    try {
      const created = await createTeacherAssignment(teacherId, scope, draft, teacherAssignmentRepository);
      await refresh();
      setSelectedId(created.id);
      setFormOpen(false);
      setSuccess("Assignment published for its assigned batch.");
    } catch (error) {
      setActionError(messageFromError(error));
    }
  }

  async function publishDraft(assignment: TeacherAssignmentRecord) {
    try {
      await publishTeacherAssignment(teacherId, scope, assignment.id, teacherAssignmentRepository);
      await refresh();
      setSuccess("Assignment published.");
    } catch (error) {
      setActionError(messageFromError(error));
    }
  }

  async function prepareDownload(file: Blob, name: string) {
    if (download?.url) URL.revokeObjectURL(download.url);
    setDownload({ url: URL.createObjectURL(file), name });
  }

  async function saveReview(submission: StudentAssignmentSubmission) {
    try {
      await reviewTeacherSubmission(teacherId, scope, submission.id, submissionNotes[submission.id] ?? submission.reviewNote, teacherAssignmentRepository);
      await refresh();
      setSuccess(`Review saved for ${submission.studentName}.`);
    } catch (error) {
      setActionError(messageFromError(error));
    }
  }

  return (
    <section className={`${styles.panel} ${styles.assignmentPanel}`}>
      <div className={styles.assignmentHeading}>
        <PanelHeader title="Assignments" subtitle="Create subject-wise work and review student uploads." />
        <button className={styles.primaryButton} disabled={!scope.courses.length || !scope.batches.length} onClick={startNew} type="button"><PlusIcon /> New assignment</button>
      </div>
      <div className={styles.assignmentSummary}>
        <div><strong>{assignments.filter((item) => item.published).length}</strong><span>Published</span></div>
        <div><strong>{scope.courses.length}</strong><span>Assigned courses</span></div>
        <div><strong>{scope.batches.length}</strong><span>Assigned batches</span></div>
      </div>
      {success && <p className={styles.assignmentSuccess} role="status">{success}</p>}
      {actionError && <p className={styles.assignmentError} role="alert">{actionError}</p>}
      {loadError ? <p className={styles.assignmentError} role="alert">{loadError}</p> : loading ? <p className={styles.assignmentLoading} role="status">Loading assigned assignments…</p> : (
        <div className={styles.assignmentLayout}>
          <div aria-label="Your assignments" className={styles.assignmentList} role="list">
            {assignments.map((assignment) => <button aria-pressed={selected?.id === assignment.id} className={styles.assignmentListItem} key={assignment.id} onClick={() => setSelectedId(assignment.id)} role="listitem" type="button">
              <span className={styles.assignmentGlyph}>A</span>
              <span><strong>{assignment.title}</strong><small>{assignment.subject} · {assignment.batchName}</small><small>{assignment.published ? "Published" : "Draft"} · Due {formatDate(assignment.dueDate)}</small></span>
            </button>)}
            {!assignments.length && <EmptyState title="No assignments yet" detail="Create an assignment for one of your assigned batches." />}
          </div>
          {selected && <div className={styles.assignmentDetails}>
            <div className={styles.assignmentDetailHeader}><div><span className={styles.tag}>{selected.published ? "Published" : "Draft"}{selected.demo ? " · Demo" : ""}</span><h3>{selected.title}</h3><p>{selected.subject} · {selected.courseName} · {selected.batchName}</p></div><span className={styles.assignmentDue}>Due {formatDate(selected.dueDate)}</span></div>
            {selected.instructions && <div className={styles.assignmentInstructions}><strong>Instructions</strong><p>{selected.instructions}</p></div>}
            {selected.attachmentName && <div className={styles.assignmentFile}><span><strong>{selected.attachmentName}</strong><small>{(selected.attachmentSize / (1024 * 1024)).toFixed(2)} MB</small></span><button className={styles.secondaryButton} onClick={() => selected.attachment && void prepareDownload(selected.attachment, selected.attachmentName)} type="button">Prepare file</button></div>}
            {download && <a className={styles.secondaryButton} download={download.name} href={download.url}>Download {download.name}</a>}
            {!selected.published && <button className={styles.primaryButton} onClick={() => void publishDraft(selected)} type="button">Publish assignment</button>}
            <section className={styles.assignmentSubmissions}>
              <div className={styles.assignmentSubmissionsHeading}><div><h4>Student submissions</h4><p>{submissions.length} upload{submissions.length === 1 ? "" : "s"} for this assignment</p></div></div>
              {submissions.length ? <div className={styles.submissionList}>{submissions.map((submission) => <article className={styles.submissionCard} key={submission.id}>
                <div className={styles.submissionStudent}><span className={styles.submissionAvatar}>{submission.studentName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><span><strong>{submission.studentName}</strong><small>{submission.admissionNumber || "Assigned student"} · Submitted {formatDate(submission.submittedAt.slice(0, 10))}</small></span><span className={submission.reviewedAt ? styles.reviewedBadge : styles.submittedBadge}>{submission.reviewedAt ? "Reviewed" : "Submitted"}</span></div>
                <div className={styles.assignmentFile}><span><strong>{submission.fileName}</strong><small>{(submission.fileSize / (1024 * 1024)).toFixed(2)} MB</small></span><button className={styles.secondaryButton} onClick={() => void prepareDownload(submission.file, submission.fileName)} type="button">Prepare download</button></div>
                {download?.name === submission.fileName && <a className={styles.secondaryButton} download={download.name} href={download.url}>Download submission</a>}
                <label className={styles.assignmentReview}><span>Review note <small>{submission.reviewedAt ? "Previously reviewed" : "Optional"}</small></span><textarea onChange={(event) => setSubmissionNotes((value) => ({ ...value, [submission.id]: event.currentTarget.value }))} placeholder="Add brief feedback for the student…" rows={2} value={submissionNotes[submission.id] ?? submission.reviewNote} /></label>
                <button className={styles.secondaryButton} onClick={() => void saveReview(submission)} type="button">{submission.reviewedAt ? "Update review" : "Save review"}</button>
              </article>)}</div> : <p className={styles.assignmentEmpty}>No student uploads yet. Submissions will appear here by student.</p>}
            </section>
          </div>}
        </div>
      )}
      {formOpen && <form className={styles.assignmentForm} onSubmit={(event) => void saveAssignment(event)}>
        <div className={styles.assignmentFormHeader}><div><span className={styles.tag}>New assignment</span><h3>Publish class work</h3><p>Students in this assigned batch will see the assignment.</p></div><button aria-label="Close assignment form" className={styles.materialClose} onClick={() => setFormOpen(false)} type="button">×</button></div>
        <div className={styles.assignmentFormGrid}>
          <label className={styles.formField}><span>Title</span><input maxLength={140} onChange={(event) => setDraft((value) => ({ ...value, title: event.currentTarget.value }))} required value={draft.title} /></label>
          <label className={styles.formField}><span>Due date</span><input onChange={(event) => setDraft((value) => ({ ...value, dueDate: event.currentTarget.value }))} required type="date" value={draft.dueDate} /></label>
          <label className={styles.formField}><span>Assigned course</span><select onChange={(event) => { const courseId = event.currentTarget.value; const nextCourse = scope.courses.find((item) => item.id === courseId); const nextBatch = scope.batches.find((item) => item.courseId === courseId); const nextSubject = nextCourse?.subjects?.[0] ?? nextCourse?.name ?? ""; setDraft((value) => ({ ...value, courseId, batchId: nextBatch?.id ?? "", subject: nextSubject })); }} required value={draft.courseId}>{scope.courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className={styles.formField}><span>Assigned subject</span><select onChange={(event) => setDraft((value) => ({ ...value, subject: event.currentTarget.value }))} required value={draft.subject}>{options.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
          <label className={styles.formField}><span>Assigned batch</span><select onChange={(event) => setDraft((value) => ({ ...value, batchId: event.currentTarget.value }))} required value={draft.batchId}>{batches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        </div>
        <label className={`${styles.formField} ${styles.assignmentInstructionsField}`}><span>Instructions <small>Type directions here, or attach a PDF/DOC/DOCX.</small></span><textarea maxLength={20000} onChange={(event) => setDraft((value) => ({ ...value, instructions: event.currentTarget.value }))} placeholder="Explain the work, expected format, and submission requirements…" rows={5} value={draft.instructions} /></label>
        <label className={`${styles.formField} ${styles.assignmentUpload}`}><span>Assignment file <small>Optional · PDF/DOC/DOCX · up to 20 MB</small></span><input accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setDraft((value) => ({ ...value, attachment: event.currentTarget.files?.[0] }))} type="file" />{draft.attachment && <small>{(draft.attachment as Blob & { name?: string }).name ?? "Selected file"}</small>}</label>
        <div className={styles.assignmentFormActions}><button className={styles.secondaryButton} onClick={() => setFormOpen(false)} type="button">Cancel</button><button className={styles.primaryButton} type="submit">Publish assignment</button></div>
      </form>}
      <p className={styles.panelFootnote}>Local demo only. Assignment files, student uploads, and reviews are saved in this browser and shared between the Teacher and Student demo portals.</p>
    </section>
  );
}

function ProjectEvaluationPage({ workspace }: { workspace: TeacherDemoWorkspace }) {
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const allProjects = useMemo(() => filterTeacherProjects(workspace), [workspace]);
  const projects = useMemo(
    () =>
      filterTeacherProjects(workspace, {
        search,
        courseId: courseFilter,
        batchId: batchFilter,
        month: monthFilter,
      }),
    [batchFilter, courseFilter, monthFilter, search, workspace],
  );
  const selectedProject =
    projects.find((project) => project.id === selectedProjectId) ?? projects[0];
  const months = [
    ...new Set(allProjects.map((project) => project.dueDate.slice(0, 7))),
  ].sort((left, right) => right.localeCompare(left));
  const filterBatches = workspace.batches.filter(
    (batch) => !courseFilter || batch.courseId === courseFilter,
  );

  useEffect(() => {
    setSearch("");
    setCourseFilter("");
    setBatchFilter("");
    setMonthFilter("");
    setSelectedProjectId("");
  }, [workspace.teacherId]);

  useEffect(() => {
    if (!projects.some((project) => project.id === selectedProjectId)) {
      setSelectedProjectId(projects[0]?.id ?? "");
    }
  }, [projects, selectedProjectId]);

  return (
    <section className={styles.panel}>
      <PanelHeader
        title="Project Evaluation"
        subtitle={`${projects.length} of ${allProjects.length} assigned-batch projects`}
      />
      <div className={styles.filterBar}>
        <SearchField
          label="Search assigned projects"
          onChange={setSearch}
          placeholder="Search title, course, batch, or due date..."
          value={search}
        />
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter projects by assigned course</span>
          <select
            onChange={(event) => {
              setCourseFilter(event.currentTarget.value);
              setBatchFilter("");
            }}
            value={courseFilter}
          >
            <option value="">All assigned courses</option>
            {workspace.courses.map((course) => (
              <option key={course.id} value={course.id}>{course.name}</option>
            ))}
          </select>
        </label>
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter projects by assigned batch</span>
          <select
            onChange={(event) => setBatchFilter(event.currentTarget.value)}
            value={batchFilter}
          >
            <option value="">All assigned batches</option>
            {filterBatches.map((batch) => (
              <option key={batch.id} value={batch.id}>{batch.name}</option>
            ))}
          </select>
        </label>
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter projects by due month</span>
          <select
            onChange={(event) => setMonthFilter(event.currentTarget.value)}
            value={monthFilter}
          >
            <option value="">All due months</option>
            {months.map((month) => (
              <option key={month} value={month}>{formatAttendanceMonth(month)}</option>
            ))}
          </select>
        </label>
        <button
          className={styles.secondaryButton}
          onClick={() => {
            setSearch("");
            setCourseFilter("");
            setBatchFilter("");
            setMonthFilter("");
          }}
          type="button"
        >
          Clear filters
        </button>
      </div>
      {projects.length ? (
        <div className={styles.contentLayout}>
          <div aria-label="Assigned projects" className={styles.courseList} role="group">
            {projects.map((project) => (
              <button
                aria-label={`View details for ${project.title}`}
                aria-pressed={selectedProject?.id === project.id}
                className={styles.courseSelect}
                key={project.id}
                onClick={() => setSelectedProjectId(project.id)}
                type="button"
              >
                <BookIcon />
                <span>
                  <strong>{project.title}</strong>
                  <small>
                    {project.courseName} · {project.batchName} · Due{" "}
                    {formatDate(project.dueDate)}
                  </small>
                </span>
              </button>
            ))}
          </div>
          {selectedProject && (
            <section aria-label="Selected project details" className={styles.selectedDetail}>
              <PanelHeader title={selectedProject.title} subtitle="Read-only assigned-batch project metadata" />
              <span className={styles.tag}>Project</span>
              <div className={styles.detailGrid}>
                <DetailItem label="Course" value={selectedProject.courseName} />
                <DetailItem label="Assigned batch" value={selectedProject.batchName} />
                <DetailItem label="Due date" value={formatDate(selectedProject.dueDate)} />
              </div>
              <div className={styles.detailActions}>
                <button
                  className={styles.secondaryButton}
                  disabled
                  title="Evidence and rubric access require owner approval"
                  type="button"
                >
                  Open evaluation <LockIcon />
                </button>
              </div>
            </section>
          )}
        </div>
      ) : (
        <EmptyState
          title={allProjects.length ? "No projects match these filters" : "No assigned projects"}
          detail="Project records appear only when linked to your assigned batches."
        />
      )}
      <p className={styles.panelFootnote}>
        Submission content, evidence, grading, rubrics, uploads, edits, and
        moderation remain unavailable pending approval.
      </p>
    </section>
  );
}

function ExamsPage({ workspace }: { workspace: TeacherDemoWorkspace }) {
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");
  const allExams = useMemo(() => filterTeacherExams(workspace), [workspace]);
  const exams = useMemo(
    () =>
      filterTeacherExams(workspace, {
        search,
        courseId: courseFilter,
        batchId: batchFilter,
        month: monthFilter,
      }),
    [batchFilter, courseFilter, monthFilter, search, workspace],
  );
  const selectedExam =
    exams.find((exam) => exam.id === selectedExamId) ?? exams[0];
  const months = [
    ...new Set(
      allExams
        .map((exam) => exam.examDate.slice(0, 7))
        .filter(Boolean),
    ),
  ].sort((left, right) => right.localeCompare(left));
  const filterBatches = workspace.batches.filter(
    (batch) => !courseFilter || batch.courseId === courseFilter,
  );

  useEffect(() => {
    setSearch("");
    setCourseFilter("");
    setBatchFilter("");
    setMonthFilter("");
    setSelectedExamId("");
  }, [workspace.teacherId]);

  useEffect(() => {
    if (!exams.some((exam) => exam.id === selectedExamId)) {
      setSelectedExamId(exams[0]?.id ?? "");
    }
  }, [exams, selectedExamId]);

  return (
    <section className={styles.panel}>
      <PanelHeader
        title="Tests & Exams"
        subtitle={`${exams.length} of ${allExams.length} scheduled exams for assigned batches`}
      />
      <div className={styles.filterBar}>
        <SearchField
          label="Search assigned tests and exams"
          onChange={setSearch}
          placeholder="Search ID, exam, course, batch, or date..."
          value={search}
        />
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter exams by assigned course</span>
          <select
            onChange={(event) => {
              setCourseFilter(event.currentTarget.value);
              setBatchFilter("");
            }}
            value={courseFilter}
          >
            <option value="">All assigned courses</option>
            {workspace.courses.map((course) => (
              <option key={course.id} value={course.id}>{course.name}</option>
            ))}
          </select>
        </label>
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter exams by assigned batch</span>
          <select
            onChange={(event) => setBatchFilter(event.currentTarget.value)}
            value={batchFilter}
          >
            <option value="">All assigned batches</option>
            {filterBatches.map((batch) => (
              <option key={batch.id} value={batch.id}>{batch.name}</option>
            ))}
          </select>
        </label>
        <label className={styles.selectLabel}>
          <span className={styles.srOnly}>Filter exams by month</span>
          <select
            onChange={(event) => setMonthFilter(event.currentTarget.value)}
            value={monthFilter}
          >
            <option value="">All exam months</option>
            {months.map((month) => (
              <option key={month} value={month}>{formatAttendanceMonth(month)}</option>
            ))}
          </select>
        </label>
        <button
          className={styles.secondaryButton}
          onClick={() => {
            setSearch("");
            setCourseFilter("");
            setBatchFilter("");
            setMonthFilter("");
          }}
          type="button"
        >
          Clear filters
        </button>
      </div>
      <div className={styles.contentLayout}>
        <div aria-label="Assigned tests and exams" role="group">
          <DataTable
            columns={["Exam ID", "Exam", "Course", "Batch", "Date", "Time", "Duration", "Total marks"]}
            emptyTitle={allExams.length ? "No exams match these filters" : "No scheduled exams for assigned batches"}
            emptyDetail="Only existing scheduled exams linked to your assigned batches are shown."
            rows={exams.map((exam) => [
              exam.id,
              <button
                aria-label={`View details for ${exam.name}`}
                aria-pressed={selectedExam?.id === exam.id}
                className={styles.textButton}
                key="name"
                onClick={() => setSelectedExamId(exam.id)}
                type="button"
              >
                {exam.name}
              </button>,
              exam.courseName,
              exam.batchName,
              formatDate(exam.examDate),
              formatTime(exam.startTime),
              `${exam.durationMinutes} min`,
              exam.totalMarks,
            ])}
          />
        </div>
        {selectedExam ? (
          <section
            aria-label="Selected exam details"
            className={styles.selectedDetail}
          >
            <PanelHeader
              title={selectedExam.name}
              subtitle="Read-only scheduled exam metadata"
            />
            <div className={styles.detailGrid}>
              <DetailItem label="Exam ID" value={selectedExam.id} />
              <DetailItem label="Course" value={selectedExam.courseName} />
              <DetailItem label="Assigned batch" value={selectedExam.batchName} />
              <DetailItem label="Exam date" value={formatDate(selectedExam.examDate)} />
              <DetailItem label="Start time" value={formatTime(selectedExam.startTime)} />
              <DetailItem label="Duration" value={`${selectedExam.durationMinutes} minutes`} />
              <DetailItem label="Total marks" value={String(selectedExam.totalMarks)} />
            </div>
          </section>
        ) : null}
      </div>
      <p className={styles.panelFootnote}>
        Creating, editing, and publishing exams, attempts, mark entry, and
        results remain unavailable pending approval.
      </p>
    </section>
  );
}

function NotificationsPage() {
  return (
    <section className={styles.panel}>
      <PanelHeader title="Notifications" subtitle="Only your own safe notification envelope may be shown" />
      <EmptyState
        title="No authorized notification envelope available"
        detail="No safe envelope records exist in this local demo. Restricted payload details, other users' data, and mark-read actions are unavailable."
      />
    </section>
  );
}

function DoubtsMessagesPage() {
  return (
    <div className={styles.stack}>
      <div className={styles.studentSummary}>
        <KpiCard icon="students" label="Open questions" value="0" detail="From your assigned batches" />
        <KpiCard icon="calendar" label="Awaiting reply" value="0" detail="Questions needing your response" />
        <KpiCard icon="course" label="Resolved" value="0" detail="Answered student questions" />
      </div>
      <section className={styles.panel}>
        <PanelHeader title="Doubts & Messages" subtitle="Student questions from your assigned batches" />
        <EmptyState title="No student questions yet" detail="Questions submitted for your assigned courses will appear here." />
      </section>
    </div>
  );
}

function ProfilePage({ teacher, onSaved }: { teacher: TeacherRecord; onSaved: (teacher: TeacherRecord) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(teacher.displayName);
  const [phone, setPhone] = useState(teacher.phone);
  const [specialization, setSpecialization] = useState(teacher.specialization);
  const [biography, setBiography] = useState(teacher.biography);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const initials = teacher.displayName.split(/\s+/).map((part) => part[0] ?? "").slice(0, 2).join("").toUpperCase();

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!displayName.trim()) {
      setError("Enter your name.");
      return;
    }
    try {
      const updated = createBrowserAdminDataService().teachers.update(teacher.id, {
        displayName: displayName.trim(),
        phone: phone.trim(),
        specialization: specialization.trim(),
        biography: biography.trim(),
      });
      onSaved(updated);
      setIsEditing(false);
      setError("");
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Profile could not be saved locally.");
    }
  }

  return (
    <div className={styles.stack}>
      <section className={styles.profileHero}>
        <span className={styles.profileLargeAvatar}>{initials}</span>
        <div>
          <span className={styles.tag}>Basic profile</span>
          <h2>{teacher.displayName}</h2>
          <p>Manage your contact details and teaching profile.</p>
        </div>
        <button
          className={styles.secondaryButton}
          onClick={() => { setIsEditing((editing) => !editing); setError(""); setSaved(false); }}
          type="button"
        >
          {isEditing ? "Cancel editing" : "Edit profile"}
        </button>
      </section>
      <section className={styles.panel}>
        <PanelHeader title="Profile information" subtitle="Your changes are saved in this browser." />
        {isEditing ? <form className={styles.profileEditForm} onSubmit={saveProfile}>
          <label className={styles.formField}><span>Display name</span><input required maxLength={120} value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>
          <label className={styles.formField}><span>Email address</span><input readOnly value={teacher.email} /><small>Login email is managed by the administrator.</small></label>
          <label className={styles.formField}><span>Phone number</span><input autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label className={styles.formField}><span>Specialization</span><input value={specialization} onChange={(event) => setSpecialization(event.target.value)} /></label>
          <label className={styles.formField}><span>About</span><textarea rows={4} maxLength={1000} value={biography} onChange={(event) => setBiography(event.target.value)} /></label>
          {error && <p className={styles.errorPanel} role="alert">{error}</p>}
          <div className={styles.profileFormActions}><button className={styles.primaryButton} type="submit">Save profile</button></div>
        </form> : <>
          {saved && <p className={styles.successPanel} role="status">Profile updated successfully.</p>}
          <div className={styles.profileGrid}>
            <ProfileField label="Display name" value={teacher.displayName} />
            <ProfileField label="Email address" value={teacher.email} />
            <ProfileField label="Phone number" value={teacher.phone || "Not provided"} />
            <ProfileField label="Employee ID" value={teacher.employeeId || "Not assigned"} />
            <ProfileField label="Employment type" value={teacher.employmentType || "Not set"} />
            <ProfileField label="Joining date" value={formatDate(teacher.joiningDate)} />
            <ProfileField label="Specialization" value={teacher.specialization || "Not set"} />
            <ProfileField label="About" value={teacher.biography || "Not provided"} />
            <ProfileField
              label="Account status"
              value={{
                invited: "Invited",
                active: "Active",
                suspended: "Suspended",
              }[teacher.accountState]}
            />
          </div>
        </>}
      </section>
    </div>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return <div className={styles.profileField}><span>{label}</span><strong>{value}</strong></div>;
}

function AccessGate({ module }: { module: TeacherModule }) {
  return (
    <section className={styles.accessGate}>
      <span className={styles.accessIcon}><LockIcon /></span>
      <span className={styles.tag}>Access restricted</span>
      <h2>{module.label} access is not approved</h2>
      <p>{module.accessNote ?? "This module is unavailable under the current Teacher permission matrix."}</p>
      <p className={styles.accessFootnote}>Unapproved access remains default-deny. This page does not load module records.</p>
    </section>
  );
}

function KpiCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: "course" | "students" | "calendar" | "attendance";
  label: string;
  value: number | string;
  detail: string;
}) {
  return (
    <article className={styles.kpiCard}>
      <span className={`${styles.kpiIcon} ${styles[`icon_${icon}`]}`}><KpiIcon name={icon} /></span>
      <div className={styles.kpiCopy}>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function PanelHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className={styles.panelHeader}><div><h2>{title}</h2><p>{subtitle}</p></div></div>;
}

function SearchField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className={styles.searchField}>
      <SearchIcon />
      <input aria-label={label} onChange={(event) => onChange(event.currentTarget.value)} placeholder={placeholder} type="search" value={value} />
    </label>
  );
}

function DataTable({
  columns,
  rows,
  emptyTitle,
  emptyDetail,
}: {
  columns: string[];
  rows: ReactNode[][];
  emptyTitle: string;
  emptyDetail: string;
}) {
  return (
    <div className={styles.tableWrap}>
      {rows.length ? (
        <table className={styles.dataTable}>
          <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{rows.map((row, rowIndex) => (
            <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
          ))}</tbody>
        </table>
      ) : (
        <EmptyState title={emptyTitle} detail={emptyDetail} />
      )}
    </div>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className={styles.emptyState}><span className={styles.emptyIcon}><BookIcon /></span><strong>{title}</strong><p>{detail}</p></div>;
}

function ScheduleItem({ session }: { session: TeacherDemoWorkspace["sessions"][number] }) {
  return (
    <div className={styles.scheduleItem}>
      <time>{formatTime(session.startTime)}</time>
      <span className={styles.scheduleBar} />
      <span className={styles.scheduleCopy}><strong>{session.topic || "Class session"}</strong><small>{session.courseName} · {session.batchName}</small></span>
      <span className={styles.scheduleDate}>{formatDate(session.date)}</span>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg aria-hidden="true" className={styles.chevronIcon} fill="none" viewBox="0 0 24 24">
      <path d="m9 18 6-6-6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" className={styles.buttonIcon} fill="none" viewBox="0 0 24 24">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" className={styles.inlineIcon} fill="none" viewBox="0 0 24 24">
      <rect x="4" y="10" width="16" height="11" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg aria-hidden="true" className={styles.inlineIcon} fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 11v5m0-8h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22V5.5ZM4 6h16M8 10h8M8 14h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

function KpiIcon({ name }: { name: "course" | "students" | "calendar" | "attendance" }) {
  switch (name) {
    case "course":
      return <BookIcon />;
    case "students":
      return (
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <path d="M16 20v-1.5a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3V20M9.5 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM17 11a3 3 0 1 0 0-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
        </svg>
      );
    case "calendar":
      return (
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <path d="M4 5h16v16H4zM8 3v4m8-4v4M4 9h16M8 13h3m-3 4h3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
        </svg>
      );
    case "attendance":
      return (
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
          <path d="m8 12 2.5 2.5L16 9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
        </svg>
      );
  }
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" />
      <path d="m16 16 4.2 4.2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}
