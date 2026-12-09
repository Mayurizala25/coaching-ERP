"use client";

import type { AttendanceRecord, AttendanceSession, BatchRecord, CourseRecord, EnrollmentRecord, StudentRecord } from "@coaching-erp/shared";
import { useEffect, useMemo, useRef, useState } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-student-attendance.module.css";

type AttendanceData = {
  students: StudentRecord[];
  courses: CourseRecord[];
  batches: BatchRecord[];
  enrollments: EnrollmentRecord[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
};

type StudentSummary = {
  student: StudentRecord;
  courses: CourseRecord[];
  batches: BatchRecord[];
  records: Array<{ record: AttendanceRecord; session: AttendanceSession; batch: BatchRecord | undefined }>;
  percent: number;
};

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value.slice(0, 10)}T00:00:00.000Z`));
}

function monthLabel(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export default function AdminStudentAttendanceDashboard() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<AttendanceData>({ students: [], courses: [], batches: [], enrollments: [], sessions: [], records: [] });
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [month, setMonth] = useState(currentMonth);
  const [classFilter, setClassFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportStatus, setExportStatus] = useState("");
  const exportMenuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    try {
      const service = createBrowserAdminDataService();
      setData({
        students: service.students.list(),
        courses: service.courses.list(),
        batches: service.batches.list(),
        enrollments: service.enrollments.list(),
        sessions: service.attendanceSessions.list(),
        records: service.attendanceRecords.list(),
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Attendance could not be loaded from this browser.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const classes = useMemo(() => [...new Set(data.students.map(({ currentClass }) => currentClass).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [data.students]);
  const coursesById = useMemo(() => new Map(data.courses.map((course) => [course.id, course])), [data.courses]);
  const batchesById = useMemo(() => new Map(data.batches.map((batch) => [batch.id, batch])), [data.batches]);
  const summaries = useMemo<StudentSummary[]>(() => data.students.map((student) => {
    const enrollments = data.enrollments.filter((enrollment) => enrollment.studentId === student.id);
    const batches = enrollments.map(({ batchId }) => batchesById.get(batchId)).filter((batch): batch is BatchRecord => Boolean(batch));
    const courses = [...new Map([
      ...(student.primaryCourseId && coursesById.has(student.primaryCourseId) ? [[student.primaryCourseId, coursesById.get(student.primaryCourseId)!] as const] : []),
      ...batches.flatMap((batch) => {
        const course = coursesById.get(batch.courseId);
        return course ? [[course.id, course] as const] : [];
      }),
    ]).values()];
    const records = data.records.flatMap((record) => {
      if (record.studentId !== student.id) return [];
      const session = data.sessions.find(({ id }) => id === record.sessionId);
      if (!session || session.date.slice(0, 7) !== month) return [];
      if (courseFilter !== "all" && batchesById.get(session.batchId)?.courseId !== courseFilter) return [];
      return [{ record, session, batch: batchesById.get(session.batchId) }];
    }).sort((a, b) => b.session.date.localeCompare(a.session.date) || b.session.startTime.localeCompare(a.session.startTime));
    const presentCount = records.filter(({ record }) => record.status === "present").length;
    return { student, courses, batches, records, percent: records.length ? Math.round((presentCount / records.length) * 100) : 0 };
  }), [data, month, courseFilter, batchesById, coursesById]);

  const filtered = summaries.filter(({ student, courses }) => {
    const term = search.trim().toLocaleLowerCase();
    const matchesSearch = !term || [student.displayName, student.admissionNumber, student.phone, ...courses.map(({ name }) => name)].some((value) => value.toLocaleLowerCase().includes(term));
    return matchesSearch && (classFilter === "all" || student.currentClass === classFilter) && (courseFilter === "all" || courses.some(({ id }) => id === courseFilter));
  }).sort((a, b) => a.student.displayName.localeCompare(b.student.displayName));
  const filteredStudentIds = new Set(filtered.map(({ student }) => student.id));
  const filteredAttendanceRecords = data.records.filter((record) => {
    if (!filteredStudentIds.has(record.studentId)) return false;
    const session = data.sessions.find(({ id }) => id === record.sessionId);
    if (!session || session.date.slice(0, 7) !== month) return false;
    return courseFilter === "all" || batchesById.get(session.batchId)?.courseId === courseFilter;
  });

  const selected = summaries.find(({ student }) => student.id === selectedStudentId) ?? null;
  const studentsWithRecords = filtered.filter(({ records }) => records.length > 0);
  const average = studentsWithRecords.length ? Math.round(studentsWithRecords.reduce((total, summary) => total + summary.percent, 0) / studentsWithRecords.length) : 0;
  const presentTotal = filtered.reduce((total, summary) => total + summary.records.filter(({ record }) => record.status === "present").length, 0);
  const absentTotal = filtered.reduce((total, summary) => total + summary.records.filter(({ record }) => record.status === "absent").length, 0);
  const selectedBatchIds = selected ? new Set([
    ...selected.batches.map(({ id }) => id),
    ...selected.records.map(({ session }) => session.batchId),
  ]) : new Set<string>();
  const selectedTimetable = selected
    ? data.sessions.filter(({ batchId }) => selectedBatchIds.has(batchId)).sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
    : [];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selected && !dialog.open) dialog.showModal();
    else if (!selected && dialog.open) dialog.close();
  }, [selected]);

  function courseNames(courses: CourseRecord[]) {
    return courses.map(({ name }) => name).join(", ") || "—";
  }

  function exportCsv(scope: "filtered" | "all") {
    const records = [...(scope === "filtered" ? filteredAttendanceRecords : data.records)];
    const rows = records.flatMap((record) => {
      const student = data.students.find(({ id }) => id === record.studentId);
      const session = data.sessions.find(({ id }) => id === record.sessionId);
      if (!student || !session) return [];
      const batch = batchesById.get(session.batchId);
      const course = batch ? coursesById.get(batch.courseId) : undefined;
      const studentSummary = summaries.find(({ student: item }) => item.id === student.id);
      const day = new Intl.DateTimeFormat(undefined, { weekday: "long", timeZone: "UTC" }).format(new Date(`${session.date}T00:00:00.000Z`));
      return [[
        student.admissionNumber,
        student.displayName,
        student.phone,
        student.email,
        student.currentClass,
        student.educationBoard,
        student.medium,
        course?.name || courseNames(studentSummary?.courses ?? []),
        batch?.name,
        session.date,
        day,
        record.status === "present" ? "Present" : "Absent",
        session.topic,
        session.startTime,
        session.endTime,
        record.createdAt,
      ]];
    }).sort((left, right) => `${left[9]} ${left[1]}`.localeCompare(`${right[9]} ${right[1]}`));
    const headers = [
      "Roll Number", "Student Name", "Phone", "Email", "Class", "Board", "Medium", "Course", "Batch",
      "Attendance Date", "Day", "Attendance Status", "Session Topic", "Start Time", "End Time", "Marked At (ISO)",
    ];
    const csvCell = (value: unknown) => {
      let text = String(value ?? "");
      if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `student-attendance-${scope === "filtered" ? `filtered-${month}` : "all-records"}-${currentMonth()}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    if (exportMenuRef.current) exportMenuRef.current.open = false;
    setExportStatus(`${rows.length} ${rows.length === 1 ? "record" : "records"} exported to CSV.`);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>Academic overview</p><h1>Student Attendance</h1><p>Review monthly attendance, class details, and each student’s timetable.</p></div>
        <label className={styles.monthPicker}><span>Attendance month</span><input aria-label="Attendance month" type="month" value={month} onChange={(event) => setMonth(event.target.value || currentMonth())} /></label>
      </header>

      <section aria-label="Monthly attendance summary" className={styles.metrics}>
        <article><span>Students</span><strong>{filtered.length}</strong><small>Matching the current filters</small></article>
        <article><span>Average attendance</span><strong>{average}%</strong><small>{monthLabel(month)}</small></article>
        <article><span>Present records</span><strong>{presentTotal}</strong><small>Marked present this month</small></article>
        <article><span>Absent records</span><strong>{absentTotal}</strong><small>Marked absent this month</small></article>
      </section>

      <section aria-label="Student attendance records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.search}><span className={styles.srOnly}>Search students</span><input type="search" placeholder="Search name, roll number, or course" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <label className={styles.filter}><span>Class</span><select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="all">All classes</option>{classes.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label className={styles.filter}><span>Course</span><select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}><option value="all">All courses</option>{data.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
          <details className={styles.exportMenu} ref={exportMenuRef}>
            <summary aria-label="Export attendance records as CSV"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 15v5h14v-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>Export CSV</summary>
            <div className={styles.exportPopover}>
              <p>Choose which attendance records to download.</p>
              <button disabled={isLoading || Boolean(error) || filteredAttendanceRecords.length === 0} onClick={() => exportCsv("filtered")} type="button"><span><strong>Filtered records</strong><small>{monthLabel(month)} · current search and filters</small></span><b>{filteredAttendanceRecords.length}</b></button>
              <button disabled={isLoading || Boolean(error) || data.records.length === 0} onClick={() => exportCsv("all")} type="button"><span><strong>All records</strong><small>Every recorded Present or Absent mark</small></span><b>{data.records.length}</b></button>
              <small className={styles.exportFormat}>CSV · UTF-8 · Student, batch, date, status and session details</small>
            </div>
          </details>
          <span className={styles.readOnly}><span aria-hidden="true">◉</span> Read only</span>
        </div>
        {exportStatus && <p className={styles.exportStatus} role="status">{exportStatus}</p>}
        {error ? <p className={styles.message} role="alert">{error}</p> : isLoading ? <p className={styles.message} role="status">Loading attendance records…</p> : filtered.length === 0 ? <div className={styles.empty}><strong>No student records found</strong><span>{data.students.length ? "Try changing the search or filters." : "Student profiles will appear here once available."}</span></div> : (
          <>
            <div className={styles.tableWrap}><table><thead><tr><th>Roll number</th><th>Student</th><th>Class</th><th>Course</th><th>Present</th><th>Absent</th><th>Attendance</th></tr></thead><tbody>{filtered.map((summary) => <tr key={summary.student.id} onClick={() => setSelectedStudentId(summary.student.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedStudentId(summary.student.id); } }} role="button" tabIndex={0}><td>{summary.student.admissionNumber || "—"}</td><td><strong>{summary.student.displayName}</strong><small>{summary.student.phone || summary.student.email || "Student"}</small></td><td>{summary.student.currentClass || "—"}</td><td>{courseNames(summary.courses)}</td><td>{summary.records.filter(({ record }) => record.status === "present").length}</td><td>{summary.records.filter(({ record }) => record.status === "absent").length}</td><td><span className={styles.percent}><span><i style={{ width: `${summary.percent}%` }} /></span><strong>{summary.records.length ? `${summary.percent}%` : "—"}</strong></span></td></tr>)}</tbody></table></div>
            <div className={styles.mobileCards}>{filtered.map((summary) => <button className={styles.studentCard} key={summary.student.id} onClick={() => setSelectedStudentId(summary.student.id)} type="button"><span className={styles.cardTop}><strong>{summary.student.displayName}</strong><span>{summary.records.length ? `${summary.percent}%` : "No records"}</span></span><span>Roll {summary.student.admissionNumber || "—"} · Class {summary.student.currentClass || "—"}</span><span>{courseNames(summary.courses)}</span><span className={styles.cardCounts}><i>{summary.records.filter(({ record }) => record.status === "present").length} present</i><i>{summary.records.filter(({ record }) => record.status === "absent").length} absent</i></span></button>)}</div>
            <p className={styles.resultCount}>Showing {filtered.length} of {data.students.length} students · {monthLabel(month)}</p>
          </>
        )}
      </section>

      <dialog aria-labelledby="student-attendance-title" className={styles.dialog} onCancel={() => setSelectedStudentId("")} onClick={(event) => { if (event.target === dialogRef.current) setSelectedStudentId(""); }} ref={dialogRef}>
        {selected && <div className={styles.dialogContent}>
          <header className={styles.dialogHeader}><div><p className={styles.eyebrow}>Read only student record</p><h2 id="student-attendance-title">{selected.student.displayName}</h2><p>Roll {selected.student.admissionNumber || "—"} · Class {selected.student.currentClass || "—"}</p></div><button aria-label="Close student details" className={styles.close} onClick={() => setSelectedStudentId("")} type="button">×</button></header>
          <div className={styles.detailMetrics}><article><span>Attendance</span><strong>{selected.records.length ? `${selected.percent}%` : "—"}</strong></article><article><span>Present</span><strong>{selected.records.filter(({ record }) => record.status === "present").length}</strong></article><article><span>Absent</span><strong>{selected.records.filter(({ record }) => record.status === "absent").length}</strong></article><article><span>Recorded sessions</span><strong>{selected.records.length}</strong></article></div>
          <section className={styles.detailSection}><h3>Academic details</h3><dl className={styles.academicDetails}><div><dt>Class</dt><dd>{selected.student.currentClass || "—"}</dd></div><div><dt>Board</dt><dd>{selected.student.educationBoard || "—"}</dd></div><div><dt>Medium</dt><dd>{selected.student.medium || "—"}</dd></div><div><dt>Course</dt><dd>{courseNames(selected.courses)}</dd></div><div><dt>Assigned batches</dt><dd>{selected.batches.map(({ name }) => name).join(", ") || "—"}</dd></div><div><dt>Contact</dt><dd>{selected.student.phone || selected.student.email || "—"}</dd></div></dl></section>
          <section className={styles.detailSection}><h3>Day-wise attendance · {monthLabel(month)}</h3>{selected.records.length ? <div className={styles.recordList}>{selected.records.map(({ record, session, batch }) => <article key={record.id}><span className={styles.dayIcon}>{new Intl.DateTimeFormat(undefined, { day: "2-digit", timeZone: "UTC" }).format(new Date(`${session.date}T00:00:00Z`))}</span><span className={styles.recordInfo}><strong>{formatDate(session.date)}</strong><small>{session.topic || "Class session"} · {batch?.name || "Batch"}{session.startTime ? ` · ${session.startTime}` : ""}</small></span><span className={`${styles.status} ${record.status === "present" ? styles.present : styles.absent}`}>{record.status === "present" ? "Present" : "Absent"}</span></article>)}</div> : <p className={styles.emptyInline}>No attendance has been recorded for this student in {monthLabel(month)}.</p>}</section>
          <section className={styles.detailSection}><h3>Timetable · assigned batches</h3>{selectedTimetable.length ? <div className={styles.recordList}>{selectedTimetable.map((session) => { const batch = batchesById.get(session.batchId); const course = batch ? coursesById.get(batch.courseId) : undefined; return <article key={session.id}><span className={styles.dateBlock}>{formatDate(session.date)}</span><span className={styles.recordInfo}><strong>{session.topic || "Class session"}</strong><small>{batch?.name || "Batch"}{course ? ` · ${course.name}` : ""}</small></span><span className={styles.time}>{session.startTime}{session.endTime ? `–${session.endTime}` : ""}</span></article>; })}</div> : <p className={styles.emptyInline}>No scheduled timetable entries are linked to this student’s current batches.</p>}</section>
          <p className={styles.readOnlyNote}>Attendance details are view only. This dashboard does not provide attendance editing controls.</p>
        </div>}
      </dialog>
    </main>
  );
}
