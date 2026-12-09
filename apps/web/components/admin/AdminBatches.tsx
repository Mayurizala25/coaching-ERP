"use client";

import {
  AdminDataError,
  buildAdminBatchReportRows,
  formatCourseFeeSchedule,
  type BatchRecord,
  type CourseRecord,
  type EnrollmentRecord,
  type StudentRecord,
  type TeacherBatchAssignment,
  type TeacherRecord,
} from "@coaching-erp/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-batches.module.css";

type BatchForm = Pick<
  BatchRecord,
  | "name"
  | "courseId"
  | "code"
  | "description"
  | "startDate"
  | "endDate"
  | "capacity"
>;
type TeacherFilter = "all" | "assigned" | "unassigned";
type StudentFilter = "all" | "enrolled" | "empty";

type BatchDialog =
  | { kind: "add" }
  | { kind: "profile"; batch: BatchRecord }
  | { kind: "edit"; batch: BatchRecord }
  | {
      kind: "remove-assignment";
      batch: BatchRecord;
      assignment: TeacherBatchAssignment;
    };

const emptyForm: BatchForm = {
  name: "",
  courseId: "",
  code: "",
  description: "",
  startDate: "",
  endDate: "",
  capacity: 0,
};

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The batch could not be saved. Please try again.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function formatSchedule(batch: Pick<BatchRecord, "startDate" | "endDate">) {
  if (!batch.startDate) return "—";
  return batch.endDate
    ? `${formatDate(batch.startDate)} – ${formatDate(batch.endDate)}`
    : formatDate(batch.startDate);
}

function BatchActions({
  batch,
  onProfile,
  onEdit,
}: {
  batch: BatchRecord;
  onProfile: (batch: BatchRecord) => void;
  onEdit: (batch: BatchRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${batch.name} details`}
        className={styles.textButton}
        onClick={() => onProfile(batch)}
        type="button"
      >
        Details
      </button>
      <button
        aria-label={`Edit ${batch.name}`}
        className={styles.textButton}
        onClick={() => onEdit(batch)}
        type="button"
      >
        Edit
      </button>
    </div>
  );
}

export default function AdminBatches() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [assignments, setAssignments] = useState<TeacherBatchAssignment[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [teacherFilter, setTeacherFilter] = useState<TeacherFilter>("all");
  const [studentFilter, setStudentFilter] = useState<StudentFilter>("all");
  const [isReportVisible, setIsReportVisible] = useState(false);
  const [dialog, setDialog] = useState<BatchDialog | null>(null);
  const [form, setForm] = useState<BatchForm>(emptyForm);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof BatchForm, string>>
  >({});
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function reloadData() {
    const service = createBrowserAdminDataService();
    setBatches(service.batches.list());
    setCourses(service.courses.list());
    setTeachers(service.teachers.list());
    setStudents(service.students.list());
    setAssignments(service.teacherBatchAssignments.list());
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
    const params = new URLSearchParams(window.location.search);
    const query = params.get("search");
    if (query) setSearch(query);
    if (params.get("view") === "report") setIsReportVisible(true);
  }, []);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;

    if (dialog && !element.open) {
      element.showModal();
    } else if (!dialog && element.open) {
      element.close();
    }
  }, [dialog]);

  const searchTerm = search.trim().toLocaleLowerCase();
  const assignmentsByBatch = new Map<string, TeacherBatchAssignment[]>();
  for (const assignment of assignments) {
    const current = assignmentsByBatch.get(assignment.batchId) ?? [];
    current.push(assignment);
    assignmentsByBatch.set(assignment.batchId, current);
  }
  const enrollmentsByBatch = new Map<string, EnrollmentRecord[]>();
  for (const enrollment of enrollments) {
    const current = enrollmentsByBatch.get(enrollment.batchId) ?? [];
    current.push(enrollment);
    enrollmentsByBatch.set(enrollment.batchId, current);
  }

  function courseName(batch: BatchRecord) {
    return batch.courseId
      ? courses.find(({ id }) => id === batch.courseId)?.name ?? "Unknown academic class"
      : "No academic class assigned";
  }

  function teacherNames(batchId: string) {
    return (assignmentsByBatch.get(batchId) ?? [])
      .map((assignment) =>
        teachers.find(({ id }) => id === assignment.teacherId),
      )
      .filter((teacher): teacher is TeacherRecord => Boolean(teacher))
      .map(({ displayName }) => displayName);
  }

  function studentRecords(batchId: string) {
    return (enrollmentsByBatch.get(batchId) ?? [])
      .map((enrollment) => ({
        enrollment,
        student: students.find(({ id }) => id === enrollment.studentId),
      }))
      .filter(
        (
          item,
        ): item is {
          enrollment: EnrollmentRecord;
          student: StudentRecord;
        } => Boolean(item.student),
      );
  }

  const filteredBatches = batches
    .filter((batch) => {
      const batchAssignments = assignmentsByBatch.get(batch.id) ?? [];
      const batchEnrollments = enrollmentsByBatch.get(batch.id) ?? [];
      const relatedNames = [
        ...teacherNames(batch.id),
        ...studentRecords(batch.id).flatMap(({ student }) => [
          student.displayName,
          student.email,
        ]),
      ];
      const matchesSearch =
        !searchTerm ||
        batch.name.toLocaleLowerCase().includes(searchTerm) ||
        batch.code.toLocaleLowerCase().includes(searchTerm) ||
        courseName(batch).toLocaleLowerCase().includes(searchTerm) ||
        relatedNames.some((name) =>
          name.toLocaleLowerCase().includes(searchTerm),
        );
      const matchesCourse =
        courseFilter === "all" ||
        (courseFilter === "unassigned"
          ? !batch.courseId
          : batch.courseId === courseFilter);
      const matchesTeachers =
        teacherFilter === "all" ||
        (teacherFilter === "assigned" && batchAssignments.length > 0) ||
        (teacherFilter === "unassigned" && batchAssignments.length === 0);
      const matchesStudents =
        studentFilter === "all" ||
        (studentFilter === "enrolled" && batchEnrollments.length > 0) ||
        (studentFilter === "empty" && batchEnrollments.length === 0);

      return (
        matchesSearch && matchesCourse && matchesTeachers && matchesStudents
      );
    })
    .sort((left, right) => left.name.localeCompare(right.name));
  const selectedFormCourse = courses.find(({ id }) => id === form.courseId);
  const reportRows = buildAdminBatchReportRows(
    { batches, courses, enrollments },
    filteredBatches.map(({ id }) => id),
  );

  const profileAssignments =
    dialog?.kind === "profile"
      ? assignments.filter(({ batchId }) => batchId === dialog.batch.id)
      : [];
  const profileEnrollments =
    dialog?.kind === "profile"
      ? studentRecords(dialog.batch.id)
      : [];
  const availableTeachers =
    dialog?.kind === "profile"
      ? teachers.filter(
          (teacher) =>
            !profileAssignments.some(
              ({ teacherId }) => teacherId === teacher.id,
            ),
        )
      : [];

  function openAdd() {
    router.push("/admin/batches/new");
  }

  function openEdit(batch: BatchRecord) {
    setForm({
      name: batch.name,
      courseId: batch.courseId,
      code: batch.code,
      description: batch.description,
      startDate: batch.startDate,
      endDate: batch.endDate,
      capacity: batch.capacity,
    });
    setFormErrors({});
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "edit", batch });
  }

  function openProfile(batch: BatchRecord) {
    setSelectedTeacherId("");
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "profile", batch });
  }

  function openDialog(nextDialog: BatchDialog) {
    setDialogError("");
    setSuccessMessage("");
    setDialog(nextDialog);
  }

  function closeDialog() {
    if (isSaving) return;
    setDialog(null);
    setDialogError("");
    setFormErrors({});
  }

  function validateForm() {
    const errors: Partial<Record<keyof BatchForm, string>> = {};
    if (!form.name.trim()) errors.name = "Enter a batch name.";
    if (
      (dialog?.kind === "add" && !form.courseId) ||
      (form.courseId && !courses.some(({ id }) => id === form.courseId))
    ) {
      errors.courseId = "Select a valid academic class.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || (dialog.kind !== "add" && dialog.kind !== "edit")) return;
    if (!validateForm()) return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      const input = { ...form, name: form.name.trim() };
      if (dialog.kind === "add") {
        service.batches.create(input);
        setSuccessMessage("Batch added.");
      } else {
        service.batches.update(dialog.batch.id, input);
        setSuccessMessage("Batch updated.");
      }
      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile") return;
    if (!selectedTeacherId) {
      setDialogError("Select a teacher to assign to this batch.");
      return;
    }

    setIsSaving(true);
    setDialogError("");
    try {
      createBrowserAdminDataService().teacherBatchAssignments.assign(
        selectedTeacherId,
        dialog.batch.id,
      );
      reloadData();
      setSelectedTeacherId("");
      setSuccessMessage("Teacher assigned to the batch.");
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleConfirm() {
    if (!dialog || dialog.kind !== "remove-assignment") return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      service.teacherBatchAssignments.remove(
        dialog.assignment.teacherId,
        dialog.assignment.batchId,
      );
      setSuccessMessage("Teacher assignment removed.");
      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const assignedBatchCount = new Set(
    assignments.map(({ batchId }) => batchId),
  ).size;
  const enrolledStudentCount = new Set(
    enrollments.map(({ studentId }) => studentId),
  ).size;
  const coursesInUse = new Set(
    batches.map(({ courseId }) => courseId).filter(Boolean),
  ).size;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Admin management</p>
          <h1>Batches</h1>
          <p className={styles.description}>
            Organize academic classes, teacher assignments, and enrolled students.
          </p>
        </div>
        <div className={styles.headingActions}>
          <button
            aria-controls={isReportVisible ? "batch-report" : undefined}
            aria-expanded={isReportVisible}
            className={styles.secondaryButton}
            onClick={() => setIsReportVisible((visible) => !visible)}
            type="button"
          >
            {isReportVisible ? "Back to batches" : "View report"}
          </button>
          <button
            className={styles.primaryButton}
            disabled={courses.length === 0}
            onClick={openAdd}
            title={courses.length === 0 ? "Add an academic class before creating a batch." : undefined}
            type="button"
          >
            <span aria-hidden="true">+</span> Add batch
          </button>
        </div>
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
      {courses.length === 0 && !isLoading && !loadError && (
        <p className={styles.errorBanner} role="status">
          Add an academic class before creating batches.
        </p>
      )}

      <section aria-label="Batch summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total batches</span>
          <strong>{batches.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>With teachers</span>
          <strong>{assignedBatchCount}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Students enrolled</span>
          <strong>{enrolledStudentCount}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Classes in use</span>
          <strong>{coursesInUse}</strong>
        </article>
      </section>

      <section aria-label="Batch records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search batches</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search batch, academic class, teacher or student"
              type="search"
              value={search}
            />
          </label>
          <label className={styles.selectField}>
            <span>Academic class</span>
            <select
              onChange={(event) => setCourseFilter(event.target.value)}
              value={courseFilter}
            >
              <option value="all">All classes</option>
              <option value="unassigned">Unassigned</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Teacher assignment</span>
            <select
              onChange={(event) =>
                setTeacherFilter(event.target.value as TeacherFilter)
              }
              value={teacherFilter}
            >
              <option value="all">All batches</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Enrollment</span>
            <select
              onChange={(event) =>
                setStudentFilter(event.target.value as StudentFilter)
              }
              value={studentFilter}
            >
              <option value="all">All batches</option>
              <option value="enrolled">Has students</option>
              <option value="empty">No students</option>
            </select>
          </label>
        </div>

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading batches…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Batch records could not be loaded from this browser.
          </p>
        ) : isReportVisible ? (
          <section aria-label="Batch report" className={styles.report} id="batch-report">
            <div className={styles.reportHeading}>
              <strong>Batch report</strong>
              <span>
                Showing {reportRows.length} of {batches.length} batches. Current
                search and filters apply.
              </span>
            </div>
            {reportRows.length === 0 ? (
              <div className={styles.emptyState}>
                <strong>No matching batches</strong>
                <span>Try a different search or filter.</span>
              </div>
            ) : (
              <>
                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th scope="col">Batch</th>
                        <th scope="col">Academic class</th>
                        <th scope="col">Schedule</th>
                        <th scope="col">Enrolled</th>
                        <th scope="col">Capacity</th>
                        <th scope="col">Capacity utilization</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportRows.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <strong className={styles.recordName}>{row.name}</strong>
                            <div className={styles.recordMeta}>{row.code || "—"}</div>
                          </td>
                          <td>{row.courseName}</td>
                          <td>{formatSchedule(row)}</td>
                          <td>{row.enrolledCount}</td>
                          <td>{row.capacity > 0 ? row.capacity : "Not set"}</td>
                          <td>
                            {row.capacityUtilizationPercent === null
                              ? "Not set"
                              : `${row.capacityUtilizationPercent}%`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div aria-label="Batch report" className={styles.mobileList}>
                  {reportRows.map((row) => (
                    <article className={styles.mobileCard} key={row.id}>
                      <div className={styles.mobileCardHeading}>
                        <div className={styles.recordDetails}>
                          <h2 className={styles.recordName}>{row.name}</h2>
                          <span className={styles.mobileMeta}>
                            {row.courseName} · {row.code || "No code"}
                          </span>
                        </div>
                        <span className={styles.countBadge}>
                          {row.enrolledCount}{" "}
                          {row.enrolledCount === 1 ? "student" : "students"}
                        </span>
                      </div>
                      <span className={styles.mobileMeta}>
                        Schedule: {formatSchedule(row)}
                      </span>
                      <span className={styles.mobileMeta}>
                        Capacity: {row.capacity > 0 ? row.capacity : "Not set"}
                      </span>
                      <span className={styles.mobileMeta}>
                        Capacity utilization:{" "}
                        {row.capacityUtilizationPercent === null
                          ? "Not set"
                          : `${row.capacityUtilizationPercent}%`}
                      </span>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        ) : filteredBatches.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {batches.length === 0
                ? "No batches yet"
                : "No batches match these filters"}
            </strong>
            <span>
              {batches.length === 0
                ? "Add a batch to organize academic classes and students."
                : "Try a different search or filter."}
            </span>
          </div>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Batch</th>
                    <th scope="col">Academic class</th>
                    <th scope="col">Schedule</th>
                    <th scope="col">Capacity</th>
                    <th scope="col">Start date</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBatches.map((batch) => {
                    const studentCount =
                      enrollmentsByBatch.get(batch.id)?.length ?? 0;
                    return (
                      <tr key={batch.id}>
                        <td>
                          <strong className={styles.recordName}>
                            {batch.name}
                          </strong>
                          <div className={styles.recordMeta}>{batch.code || "—"}</div>
                        </td>
                        <td>{courseName(batch)}</td>
                        <td>
                          {formatSchedule(batch)}
                        </td>
                        <td>
                          {studentCount} / {batch.capacity}
                          <div className={styles.recordMeta}>
                            {batch.capacity > 0
                              ? `${Math.round((studentCount / batch.capacity) * 100)}%`
                              : "Capacity not set"}
                          </div>
                        </td>
                        <td>
                          <time dateTime={batch.startDate || batch.createdAt}>
                            {batch.startDate
                              ? formatDate(batch.startDate)
                              : "—"}
                          </time>
                        </td>
                        <td>
                          <BatchActions
                            batch={batch}
                            onEdit={openEdit}
                            onProfile={openProfile}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div aria-label="Batches" className={styles.mobileList}>
              {filteredBatches.map((batch) => {
                const studentCount =
                  enrollmentsByBatch.get(batch.id)?.length ?? 0;
                return (
                  <article className={styles.mobileCard} key={batch.id}>
                    <div className={styles.mobileCardHeading}>
                      <div className={styles.recordDetails}>
                        <h2 className={styles.recordName}>{batch.name}</h2>
                        <span className={styles.mobileMeta}>
                          {courseName(batch)}
                        </span>
                      </div>
                      <span className={styles.countBadge}>
                        {studentCount} {studentCount === 1 ? "student" : "students"}
                      </span>
                    </div>
                    <span className={styles.mobileMeta}>
                      Schedule: {formatSchedule(batch)}
                    </span>
                    <span className={styles.mobileMeta}>
                      Capacity: {studentCount} / {batch.capacity}
                    </span>
                    <time
                      className={styles.mobileMeta}
                      dateTime={batch.createdAt}
                    >
                      Added {formatDate(batch.createdAt)}
                    </time>
                    <BatchActions
                      batch={batch}
                      onEdit={openEdit}
                      onProfile={openProfile}
                    />
                  </article>
                );
              })}
            </div>
          </>
        )}
        {!isLoading && !loadError && filteredBatches.length > 0 && (
          <p className={styles.resultCount}>
            Showing {filteredBatches.length} of {batches.length} batches
          </p>
        )}
      </section>

      <dialog
        aria-labelledby="batch-dialog-title"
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
                <p className={styles.eyebrow}>Batch record</p>
                <h2 id="batch-dialog-title">
                  {dialog.kind === "add"
                    ? "Add batch"
                    : dialog.kind === "edit"
                      ? "Edit batch"
                      : dialog.kind === "profile"
                        ? "Batch details"
                        : "Remove teacher assignment"}
                </h2>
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

            {(dialog.kind === "add" || dialog.kind === "edit") && (
              <form className={styles.form} onSubmit={handleSave} noValidate>
                <label className={styles.formField}>
                  <span>Batch name</span>
                  <input
                    autoFocus
                    aria-describedby={
                      formErrors.name ? "batch-name-error" : undefined
                    }
                    aria-invalid={Boolean(formErrors.name)}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    value={form.name}
                  />
                  {formErrors.name && (
                    <small id="batch-name-error" role="alert">
                      {formErrors.name}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Academic class</span>
                  <select
                    aria-describedby={
                      formErrors.courseId ? "batch-course-error" : undefined
                    }
                    aria-invalid={Boolean(formErrors.courseId)}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        courseId: event.target.value,
                      }))
                    }
                    value={form.courseId}
                  >
                    <option value="">Select an academic class</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.courseId && (
                    <small id="batch-course-error" role="alert">
                      {formErrors.courseId}
                    </small>
                  )}
                </label>
                {selectedFormCourse && (
                  <p className={styles.inlineEmpty} role="status">
                    <strong>Class fee schedule:</strong>{" "}
                    {formatCourseFeeSchedule(selectedFormCourse)}
                    {selectedFormCourse.subjects?.length
                      ? ` · Subjects: ${selectedFormCourse.subjects.join(", ")}`
                      : ""}
                    {selectedFormCourse.duration
                      ? ` · Duration: ${selectedFormCourse.duration}`
                      : ""}
                    {" · "}Informational only; no fee record is created.
                  </p>
                )}
                <label className={styles.formField}>
                  <span>Batch code</span>
                  <input
                    onChange={(event) =>
                      setForm((current) => ({ ...current, code: event.target.value }))
                    }
                    value={form.code}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Start date</span>
                  <input
                    onChange={(event) =>
                      setForm((current) => ({ ...current, startDate: event.target.value }))
                    }
                    type="date"
                    value={form.startDate}
                  />
                </label>
                <label className={styles.formField}>
                  <span>End date</span>
                  <input
                    onChange={(event) =>
                      setForm((current) => ({ ...current, endDate: event.target.value }))
                    }
                    type="date"
                    value={form.endDate}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Capacity</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        capacity: Number(event.target.value) || 0,
                      }))
                    }
                    type="number"
                    value={form.capacity || ""}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Description</span>
                  <textarea
                    onChange={(event) =>
                      setForm((current) => ({ ...current, description: event.target.value }))
                    }
                    rows={3}
                    value={form.description}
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
                    disabled={isSaving || courses.length === 0}
                    type="submit"
                  >
                    {isSaving
                      ? "Saving…"
                      : dialog.kind === "add"
                        ? "Add batch"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "profile" && (
              <div className={styles.profileContent}>
                <dl className={styles.details}>
                  <div>
                    <dt>Batch</dt>
                    <dd>{dialog.batch.name}</dd>
                  </div>
                  <div>
                    <dt>Academic class</dt>
                    <dd>{courseName(dialog.batch)}</dd>
                  </div>
                  <div>
                    <dt>Class fee schedule</dt>
                    <dd>
                      {formatCourseFeeSchedule(
                        courses.find(
                          ({ id }) => id === dialog.batch.courseId,
                        ) ?? {},
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Created</dt>
                    <dd>
                      <time dateTime={dialog.batch.createdAt}>
                        {formatDate(dialog.batch.createdAt)}
                      </time>
                    </dd>
                  </div>
                </dl>

                <section aria-labelledby="batch-teachers-heading">
                  <h3 className={styles.sectionTitle} id="batch-teachers-heading">
                    Assigned teachers
                  </h3>
                  {profileAssignments.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      No teachers are assigned to this batch.
                    </p>
                  ) : (
                    <ul className={styles.relationshipList}>
                      {profileAssignments.map((assignment) => {
                        const teacher = teachers.find(
                          ({ id }) => id === assignment.teacherId,
                        );
                        if (!teacher) return null;
                        return (
                          <li
                            className={styles.relationshipItem}
                            key={assignment.teacherId}
                          >
                            <span>
                              <strong>{teacher.displayName}</strong>
                              <small>{teacher.email}</small>
                            </span>
                            <button
                              className={styles.dangerTextButton}
                              disabled={isSaving}
                              onClick={() =>
                                openDialog({
                                  kind: "remove-assignment",
                                  batch: dialog.batch,
                                  assignment,
                                })
                              }
                              type="button"
                            >
                              Remove
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {availableTeachers.length > 0 ? (
                    <form
                      className={styles.assignmentForm}
                      onSubmit={handleAssignment}
                    >
                      <label className={styles.formField}>
                        <span>Assign a teacher</span>
                        <select
                          onChange={(event) =>
                            setSelectedTeacherId(event.target.value)
                          }
                          value={selectedTeacherId}
                        >
                          <option value="">Select a teacher</option>
                          {availableTeachers.map((teacher) => (
                            <option key={teacher.id} value={teacher.id}>
                              {teacher.displayName}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className={styles.primaryButton}
                        disabled={isSaving || !selectedTeacherId}
                        type="submit"
                      >
                        Assign
                      </button>
                    </form>
                  ) : (
                    <p className={styles.inlineEmpty}>
                      {teachers.length === 0
                        ? "No teachers are available yet."
                        : "All teachers are assigned to this batch."}
                    </p>
                  )}
                </section>

                <section aria-labelledby="batch-students-heading">
                  <h3 className={styles.sectionTitle} id="batch-students-heading">
                    Enrolled students
                  </h3>
                  {profileEnrollments.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      No students are enrolled in this batch.
                    </p>
                  ) : (
                    <ul className={styles.relationshipList}>
                      {profileEnrollments.map(({ enrollment, student }) => (
                        <li
                          className={styles.relationshipItem}
                          key={enrollment.id}
                        >
                          <span>
                            <strong>{student.displayName}</strong>
                            <small>{student.email}</small>
                            <small>
                              Enrolled {formatDate(enrollment.createdAt)}
                            </small>
                          </span>
                          <span
                            className={`${styles.stateBadge} ${
                              styles[`${student.accountState}Badge`]
                            }`}
                          >
                            {student.accountState}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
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
              </div>
            )}

            {dialog.kind === "remove-assignment" && (
              <div className={styles.confirmContent}>
                <p>
                  Remove{" "}
                  {teachers.find(
                    ({ id }) => id === dialog.assignment.teacherId,
                  )?.displayName ?? "this teacher"}{" "}
                  from &quot;{dialog.batch.name}&quot;?
                </p>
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
                    className={styles.dangerButton}
                    disabled={isSaving}
                    onClick={handleConfirm}
                    type="button"
                  >
                    {isSaving ? "Working…" : "Remove assignment"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
