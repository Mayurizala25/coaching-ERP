"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  IndexedDbTeacherAssignmentRepository,
  listStudentAssignments,
  seedTeacherDemoAssignments,
  submitStudentAssignment,
  subscribeTeacherAssignmentChanges,
  type StudentAssignmentRecord,
  type StudentAssignmentScope,
  type TeacherAssignmentScope,
} from "../../lib/teacher-assignments";
import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./student-assignments.module.css";

const assignmentRepository = new IndexedDbTeacherAssignmentRepository();

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : "Unable to open assignments in this browser.";
}

function displayDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(date);
}

function displayDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(date);
}

async function seedAssignmentsForEnrolledBatches(
  studentScope: StudentAssignmentScope,
) {
  const admin = createBrowserAdminDataService();
  const enrolledBatchIds = new Set(studentScope.batches.map(({ id }) => id));
  const relations = admin.teacherBatchAssignments.list()
    .filter(({ batchId }) => enrolledBatchIds.has(batchId));
  const activeTeacherIds = new Set(admin.teachers.list()
    .filter((teacher) => teacher.accountState === "active")
    .map(({ id }) => id));
  const allBatches = admin.batches.list();
  const allCourses = admin.courses.list();
  const teacherIds = [...new Set(relations
    .map(({ teacherId }) => teacherId)
    .filter((teacherId) => activeTeacherIds.has(teacherId)))];

  for (const teacherId of teacherIds) {
    const assignedBatchIds = new Set(relations
      .filter((relation) => relation.teacherId === teacherId)
      .map(({ batchId }) => batchId));
    const batches = allBatches
      .filter((batch) => assignedBatchIds.has(batch.id) && enrolledBatchIds.has(batch.id))
      .map(({ id, name, courseId }) => ({ id, name, courseId }));
    const courseIds = new Set(batches.map(({ courseId }) => courseId));
    const courses = allCourses
      .filter((course) => courseIds.has(course.id))
      .map(({ id, name, subjects }) => ({ id, name, subjects }));
    const seedScope: TeacherAssignmentScope = { courses, batches, students: [] };
    await seedTeacherDemoAssignments(teacherId, seedScope, assignmentRepository);
  }
}

export default function StudentAssignmentDemo({
  studentId,
  studentName,
  admissionNumber,
  scope,
}: {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  scope: StudentAssignmentScope;
}) {
  const [assignments, setAssignments] = useState<StudentAssignmentRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [upload, setUpload] = useState<File | null>(null);
  const [downloading, setDownloading] = useState<{ url: string; name: string } | null>(null);

  const selected = assignments.find(({ id }) => id === selectedId) ?? assignments[0];
  const enrolledCourseIds = useMemo(() => new Set(scope.courses.map(({ id }) => id)), [scope.courses]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    async function load() {
      await seedAssignmentsForEnrolledBatches(scope);
      return listStudentAssignments(studentId, scope, assignmentRepository);
    }
    const refresh = () => load()
      .then((records) => { if (active) setAssignments(records); })
      .catch((error: unknown) => { if (active) setLoadError(messageFromError(error)); })
      .finally(() => { if (active) setLoading(false); });
    void refresh();
    const unsubscribe = subscribeTeacherAssignmentChanges(() => { void refresh(); });
    return () => { active = false; unsubscribe(); };
  }, [scope, studentId]);

  useEffect(() => {
    setDownloading(null);
    setUpload(null);
  }, [selected?.id]);
  useEffect(() => () => {
    if (downloading?.url) URL.revokeObjectURL(downloading.url);
  }, [downloading]);

  async function refresh() {
    setAssignments(await listStudentAssignments(studentId, scope, assignmentRepository));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !upload) {
      setActionError("Choose a completed PDF, DOC, or DOCX file to submit.");
      return;
    }
    setActionError("");
    setMessage("");
    try {
      await submitStudentAssignment(
        studentId,
        studentName,
        admissionNumber,
        scope,
        selected.id,
        upload,
        assignmentRepository,
      );
      await refresh();
      setUpload(null);
      setMessage("Your assignment was uploaded successfully.");
    } catch (error) {
      setActionError(messageFromError(error));
    }
  }

  function prepareDownload(file: Blob | undefined, name: string) {
    if (!file) return;
    if (downloading?.url) URL.revokeObjectURL(downloading.url);
    setDownloading({ url: URL.createObjectURL(file), name });
  }

  return (
    <section aria-labelledby="local-assignment-title" className={styles.panel}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>CLASS WORK</p>
          <h2 id="local-assignment-title">Assignments &amp; submissions</h2>
          <p>View work for your enrolled batches, download instructions, and upload your completed file.</p>
        </div>
        <span className={styles.localBadge}>Local demo</span>
      </div>
      <div className={styles.scopeLine}>
        <strong>{enrolledCourseIds.size} enrolled course{enrolledCourseIds.size === 1 ? "" : "s"}</strong>
        <span>{scope.batches.length} enrolled batch{scope.batches.length === 1 ? "" : "es"}</span>
      </div>
      {message && <p className={styles.success} role="status">{message}</p>}
      {actionError && <p className={styles.error} role="alert">{actionError}</p>}
      {loadError ? <p className={styles.error} role="alert">{loadError}</p> : loading ? <p className={styles.loading} role="status">Loading enrolled assignments…</p> : assignments.length ? (
        <div className={styles.layout}>
          <div aria-label="Published assignments" className={styles.list} role="list">
            {assignments.map((assignment) => <button aria-pressed={selected?.id === assignment.id} className={styles.item} key={assignment.id} onClick={() => setSelectedId(assignment.id)} role="listitem" type="button">
              <span className={styles.itemMark}>A</span>
              <span className={styles.itemCopy}><strong>{assignment.title}</strong><span>{assignment.subject} · {assignment.courseName}</span><small>{assignment.batchName} · Due {displayDate(assignment.dueDate)}</small></span>
              <span className={assignment.submission ? styles.submitted : styles.pending}>{assignment.submission ? "Submitted" : "To do"}</span>
            </button>)}
          </div>
          {selected && <article className={styles.detail}>
            <div className={styles.detailTop}><div><span className={styles.typeBadge}>{selected.subject}</span><h3>{selected.title}</h3><p>{selected.courseName} · {selected.batchName}</p></div><span className={styles.dueDate}>Due {displayDate(selected.dueDate)}</span></div>
            {selected.instructions && <div className={styles.instructions}><strong>Assignment instructions</strong><p>{selected.instructions}</p></div>}
            {selected.attachmentName && <div className={styles.fileRow}><span><strong>{selected.attachmentName}</strong><small>Teacher attachment · {(selected.attachmentSize / (1024 * 1024)).toFixed(2)} MB</small></span><button className={styles.secondaryButton} onClick={() => prepareDownload(selected.attachment, selected.attachmentName)} type="button">Prepare download</button></div>}
            {downloading && <a className={styles.downloadLink} download={downloading.name} href={downloading.url}>Download {downloading.name}</a>}
            <section className={styles.submissionSection}>
              <h4>Your submission</h4>
              {selected.submission ? <div className={styles.submissionStatus}>
                <strong>{selected.submission.reviewedAt ? "Reviewed by teacher" : "Submitted"}</strong>
                <span>{selected.submission.fileName} · Uploaded {displayDateTime(selected.submission.submittedAt)}</span>
                {selected.submission.reviewNote && <p><b>Teacher feedback:</b> {selected.submission.reviewNote}</p>}
              </div> : <p className={styles.muted}>Upload your completed PDF or Word document here.</p>}
              <form className={styles.uploadForm} onSubmit={(event) => void submit(event)}>
                <label className={styles.filePicker}><span>{upload ? upload.name : "Choose completed work"}</span><small>PDF, DOC, DOCX · up to 20 MB</small><input accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setUpload(event.currentTarget.files?.[0] ?? null)} type="file" /></label>
                <button className={styles.primaryButton} disabled={!upload} type="submit">{selected.submission ? "Replace submission" : "Upload assignment"}</button>
              </form>
            </section>
          </article>}
        </div>
      ) : <div className={styles.empty}><strong>No published assignments yet</strong><span>New assignments from your assigned teachers will appear here.</span></div>}
      <p className={styles.footnote}>Your uploads are saved in this browser’s local demo store and are visible only to the assigned Teacher workspace.</p>
    </section>
  );
}
