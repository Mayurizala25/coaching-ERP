"use client";

import {
  AdminDataError,
  type AttendanceRecord,
  type AttendanceSession,
  type AttendanceStatus,
  type BatchRecord,
  type CourseRecord,
  type EnrollmentRecord,
  type StudentRecord,
} from "@coaching-erp/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-attendance.module.css";

type SessionForm = Pick<
  AttendanceSession,
  "batchId" | "date" | "startTime" | "endTime" | "topic" | "notes"
>;
type AttendanceDialog =
  | { kind: "create" }
  | { kind: "mark"; session: AttendanceSession };
type AttendanceSelections = Record<string, AttendanceStatus | "">;
type AttendanceView = "students" | "sessions";

const statusLabels: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
};

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "Attendance data could not be saved. Please try again.";
}

function todayDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export default function AdminAttendance({
  openNewSession = false,
}: {
  openNewSession?: boolean;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const hasOpenedNewSession = useRef(false);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [attendanceView, setAttendanceView] =
    useState<AttendanceView>("students");
  const [dialog, setDialog] = useState<AttendanceDialog | null>(null);
  const [form, setForm] = useState<SessionForm>({
    batchId: "",
    date: todayDate(),
    startTime: "",
    endTime: "",
    topic: "",
    notes: "",
  });
  const [selections, setSelections] = useState<AttendanceSelections>({});
  const [dialogError, setDialogError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function reloadData() {
    const service = createBrowserAdminDataService();
    setSessions(service.attendanceSessions.list());
    setRecords(service.attendanceRecords.list());
    setBatches(service.batches.list());
    setCourses(service.courses.list());
    setStudents(service.students.list());
    setEnrollments(service.enrollments.list());
  }

  useEffect(() => {
    try {
      reloadData();
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;
    if (dialog && !element.open) element.showModal();
    else if (!dialog && element.open) element.close();
  }, [dialog]);

  useEffect(() => {
    if (!openNewSession) {
      hasOpenedNewSession.current = false;
      return;
    }
    if (
      isLoading ||
      loadError ||
      hasOpenedNewSession.current
    ) {
      return;
    }
    hasOpenedNewSession.current = true;
    setForm({
      batchId: batches[0]?.id ?? "",
      date: todayDate(),
      startTime: "",
      endTime: "",
      topic: "",
      notes: "",
    });
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "create" });
  }, [batches, isLoading, loadError, openNewSession]);

  function batchName(batchId: string) {
    const batch = batches.find(({ id }) => id === batchId);
    if (!batch) return "Unknown batch";
    const course = courses.find(({ id }) => id === batch.courseId);
    return course ? `${batch.name} · ${course.name}` : batch.name;
  }

  function recordsForSession(sessionId: string) {
    return records.filter((record) => record.sessionId === sessionId);
  }

  function rosterForSession(session: AttendanceSession) {
    return enrollments
      .filter(({ batchId }) => batchId === session.batchId)
      .map((enrollment) => ({
        enrollment,
        student: students.find(({ id }) => id === enrollment.studentId),
      }))
      .filter(
        (
          entry,
        ): entry is {
          enrollment: EnrollmentRecord;
          student: StudentRecord;
        } => Boolean(entry.student),
      )
      .sort((left, right) =>
        left.student.displayName.localeCompare(right.student.displayName),
      );
  }

  const invalidDateRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredSessions = sessions
    .filter((session) => {
      const sessionRecords = recordsForSession(session.id);
      const rosterNames = [
        ...rosterForSession(session).map(({ student }) => [
          student.displayName,
          student.email,
        ]),
        ...sessionRecords.map((record) => {
          const student = students.find(({ id }) => id === record.studentId);
          return student ? [student.displayName, student.email] : [];
        }),
      ].flat();
      const matchesSearch =
        !searchTerm ||
        batchName(session.batchId).toLocaleLowerCase().includes(searchTerm) ||
        rosterNames.some((name) =>
          name.toLocaleLowerCase().includes(searchTerm),
        );
      const matchesBatch =
        batchFilter === "all" || session.batchId === batchFilter;
      const matchesStart = !dateFrom || session.date >= dateFrom;
      const matchesEnd = !dateTo || session.date <= dateTo;
      return (
        !invalidDateRange &&
        matchesSearch &&
        matchesBatch &&
        matchesStart &&
        matchesEnd
      );
    })
    .sort(
      (left, right) =>
        right.date.localeCompare(left.date) ||
        right.createdAt.localeCompare(left.createdAt),
    );
  const filteredAttendanceRecords = records
    .flatMap((record) => {
      const session = sessions.find(({ id }) => id === record.sessionId);
      const student = students.find(({ id }) => id === record.studentId);
      return session && student ? [{ record, session, student }] : [];
    })
    .filter(({ session, student }) => {
      const matchesSearch =
        !searchTerm ||
        student.displayName.toLocaleLowerCase().includes(searchTerm) ||
        student.email.toLocaleLowerCase().includes(searchTerm) ||
        batchName(session.batchId).toLocaleLowerCase().includes(searchTerm);
      return (
        !invalidDateRange &&
        matchesSearch &&
        (batchFilter === "all" || session.batchId === batchFilter) &&
        (!dateFrom || session.date >= dateFrom) &&
        (!dateTo || session.date <= dateTo)
      );
    })
    .sort(
      (left, right) =>
        right.session.date.localeCompare(left.session.date) ||
        left.student.displayName.localeCompare(right.student.displayName),
    );

  const currentRoster =
    dialog?.kind === "mark" ? rosterForSession(dialog.session) : [];
  const existingSessionRecords =
    dialog?.kind === "mark" ? recordsForSession(dialog.session.id) : [];
  const currentStudentIds = new Set(
    currentRoster.map(({ student }) => student.id),
  );
  const historicalRecords = existingSessionRecords.filter(
    (record) => !currentStudentIds.has(record.studentId),
  );

  function openSession(session: AttendanceSession) {
    setSelections(
      Object.fromEntries(
        recordsForSession(session.id).map((record) => [
          record.studentId,
          record.status,
        ]),
      ),
    );
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "mark", session });
  }

  function closeDialog() {
    if (isSaving) return;
    setDialog(null);
    setDialogError("");
    if (openNewSession) router.replace("/admin/attendance");
  }

  function handleCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "create") return;
    if (!form.batchId || !batches.some(({ id }) => id === form.batchId)) {
      setDialogError("Select a valid batch.");
      return;
    }
    if (!form.date) {
      setDialogError("Choose an attendance date.");
      return;
    }

    setDialogError("");
    setIsSaving(true);
    try {
      const service = createBrowserAdminDataService();
      const session = service.attendanceSessions.create(form);
      reloadData();
      setSelections({});
      setSuccessMessage("Session created. Mark attendance for enrolled students.");
      setDialog({ kind: "mark", session });
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleSaveMarks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "mark") return;
    const marks = currentRoster.flatMap(({ student }) => {
      const status = selections[student.id];
      return status ? [{ studentId: student.id, status }] : [];
    });
    if (marks.length === 0) {
      setDialogError("Select Present or Absent for at least one enrolled student.");
      return;
    }

    setDialogError("");
    setIsSaving(true);
    try {
      createBrowserAdminDataService().attendanceRecords.saveForSession(
        dialog.session.id,
        marks,
      );
      reloadData();
      setSuccessMessage(
        `Attendance saved for ${marks.length} ${
          marks.length === 1 ? "student" : "students"
        }.`,
      );
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const presentCount = records.filter(
    ({ status }) => status === "present",
  ).length;
  const absentCount = records.filter(
    ({ status }) => status === "absent",
  ).length;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Academic management</p>
          <h1>Attendance</h1>
          <p className={styles.description}>
            Review each student&apos;s attendance by date and batch.
          </p>
        </div>
        <button
          className={styles.primaryButton}
          disabled={batches.length === 0}
          onClick={() => router.push("/admin/attendance/new")}
          title={batches.length === 0 ? "Create a batch before taking attendance." : undefined}
          type="button"
        >
          <span aria-hidden="true">+</span> New session
        </button>
      </header>

      {loadError && (
        <p className={styles.errorBanner} role="alert">
          {loadError}
        </p>
      )}
      {successMessage && (
        <p className={styles.successBanner} role="status">
          {successMessage}
        </p>
      )}

      <section aria-label="Attendance summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total sessions</span>
          <strong>{sessions.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Records marked</span>
          <strong>{records.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Present</span>
          <strong>{presentCount}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Absent</span>
          <strong>{absentCount}</strong>
        </article>
      </section>

      <section aria-label="Attendance records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search attendance</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search batch or student"
              type="search"
              value={search}
            />
          </label>
          <label className={styles.selectField}>
            <span>Batch</span>
            <select
              onChange={(event) => setBatchFilter(event.target.value)}
              value={batchFilter}
            >
              <option value="all">All batches</option>
              {batches.map((batch) => (
                <option key={batch.id} value={batch.id}>
                  {batchName(batch.id)}
                </option>
              ))}
            </select>
          </label>
          <details className={styles.dateRange}>
            <summary>Pick a date range</summary>
            <div className={styles.dateInputs}>
              <label className={styles.dateField}>
                <span>From</span>
                <input
                  aria-label="From date"
                  onChange={(event) => setDateFrom(event.target.value)}
                  type="date"
                  value={dateFrom}
                />
              </label>
              <label className={styles.dateField}>
                <span>To</span>
                <input
                  aria-label="To date"
                  onChange={(event) => setDateTo(event.target.value)}
                  type="date"
                  value={dateTo}
                />
              </label>
            </div>
          </details>
        </div>
        <div
          aria-label="Attendance views"
          className={styles.sessionTabs}
          role="tablist"
        >
          <button
            aria-selected={attendanceView === "students"}
            onClick={() => setAttendanceView("students")}
            role="tab"
            type="button"
          >
            Student records
          </button>
          <button
            aria-selected={attendanceView === "sessions"}
            onClick={() => setAttendanceView("sessions")}
            role="tab"
            type="button"
          >
            Sessions
          </button>
        </div>
        {invalidDateRange && (
          <p className={styles.errorBanner} role="alert">
            The start date must be on or before the end date.
          </p>
        )}

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading attendance sessions…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Attendance data could not be loaded from this browser.
          </p>
        ) : attendanceView === "students" &&
          filteredAttendanceRecords.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {records.length === 0
                ? "No student attendance records yet"
                : "No student records match these filters"}
            </strong>
            <span>
              Only marked Present or Absent records appear here. Unmarked
              students are not counted as absent.
            </span>
          </div>
        ) : attendanceView === "sessions" && filteredSessions.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {sessions.length === 0
                ? "No attendance sessions yet"
                : "No sessions match these filters"}
            </strong>
            <span>
              {sessions.length === 0
                ? "Create a session to start marking attendance."
                : "Try a different search, batch, or date range."}
            </span>
          </div>
        ) : attendanceView === "students" ? (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Student</th>
                    <th scope="col">Batch</th>
                    <th scope="col">Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAttendanceRecords.map(
                    ({ record, session, student }) => (
                      <tr key={record.id}>
                        <td>
                          <time dateTime={session.date}>
                            {formatDate(session.date)}
                          </time>
                        </td>
                        <td>
                          <strong className={styles.recordName}>
                            {student.displayName}
                          </strong>
                        </td>
                        <td>{batchName(session.batchId)}</td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${
                              record.status === "present"
                                ? styles.presentBadge
                                : styles.absentBadge
                            }`}
                          >
                            {statusLabels[record.status]}
                          </span>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
            <div
              aria-label="Student attendance records"
              className={styles.mobileList}
            >
              {filteredAttendanceRecords.map(
                ({ record, session, student }) => (
                  <article className={styles.mobileCard} key={record.id}>
                    <div className={styles.mobileCardHeading}>
                      <div>
                        <h2 className={styles.recordName}>
                          {student.displayName}
                        </h2>
                        <time
                          className={styles.mobileMeta}
                          dateTime={session.date}
                        >
                          {formatDate(session.date)}
                        </time>
                      </div>
                      <span
                        className={`${styles.statusBadge} ${
                          record.status === "present"
                            ? styles.presentBadge
                            : styles.absentBadge
                        }`}
                      >
                        {statusLabels[record.status]}
                      </span>
                    </div>
                    <span className={styles.mobileMeta}>
                      {batchName(session.batchId)}
                    </span>
                  </article>
                ),
              )}
            </div>
          </>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Batch</th>
                    <th scope="col">Present</th>
                    <th scope="col">Absent</th>
                    <th scope="col">Marked</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSessions.map((session) => {
                    const sessionRecords = recordsForSession(session.id);
                    return (
                      <tr key={session.id}>
                        <td>
                          <time dateTime={session.date}>
                            {formatDate(session.date)}
                          </time>
                        </td>
                        <td>
                          <strong className={styles.recordName}>
                            {batchName(session.batchId)}
                          </strong>
                        </td>
                        <td>
                          {
                            sessionRecords.filter(
                              ({ status }) => status === "present",
                            ).length
                          }
                        </td>
                        <td>
                          {
                            sessionRecords.filter(
                              ({ status }) => status === "absent",
                            ).length
                          }
                        </td>
                        <td>
                          {sessionRecords.length} /{" "}
                          {rosterForSession(session).length}
                        </td>
                        <td>
                          <button
                            aria-label={`View and mark attendance for ${batchName(
                              session.batchId,
                            )} on ${formatDate(session.date)}`}
                            className={styles.textButton}
                            onClick={() => openSession(session)}
                            type="button"
                          >
                            View / mark
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div aria-label="Attendance sessions" className={styles.mobileList}>
              {filteredSessions.map((session) => {
                const sessionRecords = recordsForSession(session.id);
                return (
                  <article className={styles.mobileCard} key={session.id}>
                    <div className={styles.mobileCardHeading}>
                      <div>
                        <h2 className={styles.recordName}>
                          {batchName(session.batchId)}
                        </h2>
                        <time className={styles.mobileMeta} dateTime={session.date}>
                          {formatDate(session.date)}
                        </time>
                      </div>
                      <span className={styles.countBadge}>
                        {sessionRecords.length} /{" "}
                        {rosterForSession(session).length} marked
                      </span>
                    </div>
                    <span className={styles.mobileMeta}>
                      {sessionRecords.filter(
                        ({ status }) => status === "present",
                      ).length}{" "}
                      present ·{" "}
                      {sessionRecords.filter(
                        ({ status }) => status === "absent",
                      ).length}{" "}
                      absent
                    </span>
                    <button
                      aria-label={`View and mark attendance for ${batchName(
                        session.batchId,
                      )} on ${formatDate(session.date)}`}
                      className={styles.textButton}
                      onClick={() => openSession(session)}
                      type="button"
                    >
                      View / mark attendance
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}
        {!isLoading &&
          !loadError &&
          (attendanceView === "students"
            ? filteredAttendanceRecords.length > 0
            : filteredSessions.length > 0) && (
            <p className={styles.resultCount}>
              {attendanceView === "students"
                ? `Showing ${filteredAttendanceRecords.length} of ${records.length} student records`
                : `Showing ${filteredSessions.length} of ${sessions.length} sessions`}
            </p>
          )}
      </section>

      <dialog
        aria-labelledby="attendance-dialog-title"
        className={styles.dialog}
        onCancel={(event) => {
          if (isSaving) {
            event.preventDefault();
            return;
          }
          closeDialog();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeDialog();
        }}
        ref={dialogRef}
      >
        {dialog && (
          <div className={styles.dialogContent}>
            <div className={styles.dialogHeading}>
              <div>
                <p className={styles.eyebrow}>Attendance record</p>
                <h2 id="attendance-dialog-title">
                  {dialog.kind === "create"
                    ? "New attendance session"
                    : "Mark attendance"}
                </h2>
                {dialog.kind === "mark" && (
                  <p className={styles.dialogSubtitle}>
                    {batchName(dialog.session.batchId)} ·{" "}
                    {formatDate(dialog.session.date)}
                  </p>
                )}
              </div>
              <button
                aria-label="Close dialog"
                className={styles.closeButton}
                disabled={isSaving}
                onClick={closeDialog}
                type="button"
              >
                ×
              </button>
            </div>

            {dialog.kind === "create" && (
              <form
                className={styles.form}
                onSubmit={handleCreateSession}
                noValidate
              >
                <label className={styles.formField}>
                  <span>Batch</span>
                  <select
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        batchId: event.target.value,
                      }))
                    }
                    value={form.batchId}
                  >
                    <option value="">Select a batch</option>
                    {batches.map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batchName(batch.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Session date</span>
                  <input
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        date: event.target.value,
                      }))
                    }
                    type="date"
                    value={form.date}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Start time</span>
                  <input
                    onChange={(event) =>
                      setForm((current) => ({ ...current, startTime: event.target.value }))
                    }
                    type="time"
                    value={form.startTime}
                  />
                </label>
                <label className={styles.formField}>
                  <span>End time</span>
                  <input
                    onChange={(event) =>
                      setForm((current) => ({ ...current, endTime: event.target.value }))
                    }
                    type="time"
                    value={form.endTime}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Topic</span>
                  <input
                    onChange={(event) =>
                      setForm((current) => ({ ...current, topic: event.target.value }))
                    }
                    value={form.topic}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Notes</span>
                  <textarea
                    onChange={(event) =>
                      setForm((current) => ({ ...current, notes: event.target.value }))
                    }
                    rows={3}
                    value={form.notes}
                  />
                </label>
                {dialogError && (
                  <p className={styles.dialogError} role="alert">
                    {dialogError}
                  </p>
                )}
                <div className={styles.dialogActions}>
                  <button
                    className={styles.secondaryButton}
                    disabled={isSaving}
                    onClick={closeDialog}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className={styles.primaryButton}
                    disabled={isSaving || batches.length === 0}
                    type="submit"
                  >
                    {isSaving ? "Creating…" : "Create session"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "mark" && (
              <form className={styles.markForm} onSubmit={handleSaveMarks}>
                <p className={styles.markingHint}>
                  Mark enrolled students as Present or Absent. Students left
                  unmarked will have no attendance record for this session.
                </p>
                {currentRoster.length === 0 ? (
                  <p className={styles.inlineEmpty}>
                    No students are currently enrolled in this batch.
                  </p>
                ) : (
                  <div className={styles.roster}>
                    {currentRoster.map(({ student }) => {
                      const alreadyMarked = existingSessionRecords.some(
                        ({ studentId }) => studentId === student.id,
                      );
                      return (
                        <article
                          className={styles.studentCard}
                          key={student.id}
                        >
                          <div className={styles.studentDetails}>
                            <strong>{student.displayName}</strong>
                            <span>{student.email}</span>
                          </div>
                          <label className={styles.statusField}>
                            <span className={styles.srOnly}>
                              Attendance for {student.displayName}
                            </span>
                            <select
                              onChange={(event) =>
                                setSelections((current) => ({
                                  ...current,
                                  [student.id]: event.target.value as
                                    | AttendanceStatus
                                    | "",
                                }))
                              }
                              value={selections[student.id] ?? ""}
                            >
                              <option
                                disabled={alreadyMarked}
                                value=""
                              >
                                {alreadyMarked ? "Already marked" : "Not marked"}
                              </option>
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                            </select>
                          </label>
                        </article>
                      );
                    })}
                  </div>
                )}

                {historicalRecords.length > 0 && (
                  <section aria-labelledby="historical-records-title">
                    <h3
                      className={styles.sectionTitle}
                      id="historical-records-title"
                    >
                      Previously marked students
                    </h3>
                    <div className={styles.roster}>
                      {historicalRecords.map((record) => {
                        const student = students.find(
                          ({ id }) => id === record.studentId,
                        );
                        return (
                          <article
                            className={styles.studentCard}
                            key={record.id}
                          >
                            <div className={styles.studentDetails}>
                              <strong>
                                {student?.displayName ?? "Student record"}
                              </strong>
                              <span>
                                {student?.email ?? "Profile unavailable"} · no
                                longer enrolled
                              </span>
                            </div>
                            <span
                              className={`${styles.statusBadge} ${
                                record.status === "present"
                                  ? styles.presentBadge
                                  : styles.absentBadge
                              }`}
                            >
                              {statusLabels[record.status]}
                            </span>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                )}

                {dialogError && (
                  <p className={styles.dialogError} role="alert">
                    {dialogError}
                  </p>
                )}
                {successMessage && (
                  <p className={styles.dialogSuccess} role="status">
                    {successMessage}
                  </p>
                )}
                <div className={styles.dialogActions}>
                  <button
                    className={styles.secondaryButton}
                    disabled={isSaving}
                    onClick={closeDialog}
                    type="button"
                  >
                    Done
                  </button>
                  <button
                    className={styles.primaryButton}
                    disabled={isSaving || currentRoster.length === 0}
                    type="submit"
                  >
                    {isSaving ? "Saving…" : "Save attendance"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
