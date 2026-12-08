"use client";

import {
  AdminDataError,
  type BatchRecord,
  type CourseRecord,
  type ExamRecord,
  type ExamResultReference,
  type ExamTypeRecord,
} from "@coaching-erp/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-exams.module.css";

type ExamDialog =
  | { kind: "add" }
  | { kind: "edit"; exam: ExamRecord }
  | { kind: "details"; exam: ExamRecord }
  | { kind: "delete"; exam: ExamRecord };
type ExamStatusTab = "all" | "scheduled" | "ongoing" | "completed";

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The Exam operation could not be completed. Please try again.";
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getExamStatus(exam: ExamRecord, now: Date): Exclude<ExamStatusTab, "all"> {
  const examDate = exam.examDate;
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
  if (!examDate || examDate > today) return "scheduled";
  if (examDate < today) return "completed";

  const start = new Date(`${examDate}T${exam.startTime || "00:00"}:00`);
  const end = new Date(start.getTime() + exam.durationMinutes * 60_000);
  if (now < start) return "scheduled";
  return now <= end ? "ongoing" : "completed";
}

function ExamActions({
  exam,
  label,
  canDelete,
  onDetails,
  onEdit,
  onDelete,
}: {
  exam: ExamRecord;
  label: string;
  canDelete: boolean;
  onDetails: (exam: ExamRecord) => void;
  onEdit: (exam: ExamRecord) => void;
  onDelete: (exam: ExamRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${label}`}
        className={styles.textButton}
        onClick={() => onDetails(exam)}
        type="button"
      >
        Details
      </button>
      <button
        aria-label={`Edit ${label}`}
        className={styles.textButton}
        onClick={() => onEdit(exam)}
        type="button"
      >
        Edit
      </button>
      <button
        aria-label={`Delete ${label}`}
        className={styles.dangerTextButton}
        disabled={!canDelete}
        onClick={() => onDelete(exam)}
        title={
          canDelete
            ? undefined
            : "This Exam has result references and cannot be deleted."
        }
        type="button"
      >
        Delete
      </button>
    </div>
  );
}

export default function AdminExams() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [examTypes, setExamTypes] = useState<ExamTypeRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [resultReferences, setResultReferences] = useState<
    ExamResultReference[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [examTypeFilter, setExamTypeFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [statusTab, setStatusTab] = useState<ExamStatusTab>("all");
  const [dialog, setDialog] = useState<ExamDialog | null>(null);
  const [selectedExamTypeId, setSelectedExamTypeId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [examForm, setExamForm] = useState({
    name: "",
    courseId: "",
    examDate: "",
    startTime: "",
    durationMinutes: 0,
    totalMarks: 0,
    passingMarks: 0,
    venue: "",
    instructions: "",
  });
  const [formError, setFormError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function reloadData() {
    const service = createBrowserAdminDataService();
    setExams(service.exams.list());
    setExamTypes(service.examTypes.list());
    setBatches(service.batches.list());
    setCourses(service.courses.list());
    setResultReferences(service.examResults.listReferences());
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

    if (dialog && !element.open) {
      element.showModal();
    } else if (!dialog && element.open) {
      element.close();
    }
  }, [dialog]);

  function examTypeName(examTypeId: string) {
    return (
      examTypes.find((examType) => examType.id === examTypeId)?.name ??
      "Unknown Exam Type"
    );
  }

  function courseName(courseId: string) {
    return courses.find((course) => course.id === courseId)?.name ?? "—";
  }

  function batchName(batchId: string | null) {
    if (!batchId) return "No Batch";
    return batches.find((batch) => batch.id === batchId)?.name ?? "Unknown Batch";
  }

  function resultCount(examId: string) {
    return resultReferences.filter(
      (reference) => reference.examId === examId,
    ).length;
  }

  function examLabel(exam: ExamRecord) {
    return `${exam.name || examTypeName(exam.examTypeId)} in ${batchName(exam.batchId)}`;
  }

  const searchTerm = search.trim().toLocaleLowerCase();
  const now = new Date();
  const filteredExams = exams
    .filter((exam) => {
      const matchesSearch =
        !searchTerm ||
        exam.name.toLocaleLowerCase().includes(searchTerm) ||
        examTypeName(exam.examTypeId).toLocaleLowerCase().includes(searchTerm) ||
        courseName(exam.courseId).toLocaleLowerCase().includes(searchTerm) ||
        batchName(exam.batchId).toLocaleLowerCase().includes(searchTerm);
      return (
        matchesSearch &&
        (examTypeFilter === "all" || exam.examTypeId === examTypeFilter) &&
        (batchFilter === "all" || exam.batchId === batchFilter) &&
        (statusTab === "all" || getExamStatus(exam, now) === statusTab)
      );
    })
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  const canDeleteExam = (examId: string) => resultCount(examId) === 0;
  const examsWithResults = exams.filter(
    (exam) => resultCount(exam.id) > 0,
  ).length;
  const detailsResultCount =
    dialog?.kind === "details" ? resultCount(dialog.exam.id) : 0;
  const hasReferences = examTypes.length > 0 && courses.length > 0;

  function openAdd() {
    router.push("/admin/exams/new");
  }

  function openEdit(exam: ExamRecord) {
    setSelectedExamTypeId(exam.examTypeId);
    setSelectedBatchId(exam.batchId ?? "");
    setExamForm({
      name: exam.name,
      courseId: exam.courseId,
      examDate: exam.examDate,
      startTime: exam.startTime,
      durationMinutes: exam.durationMinutes,
      totalMarks: exam.totalMarks,
      passingMarks: exam.passingMarks,
      venue: exam.venue,
      instructions: exam.instructions,
    });
    setFormError("");
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "edit", exam });
  }

  function openDialog(nextDialog: ExamDialog) {
    setDialogError("");
    setSuccessMessage("");
    setDialog(nextDialog);
  }

  function closeDialog() {
    if (isSaving) return;
    setDialog(null);
    setDialogError("");
    setFormError("");
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || (dialog.kind !== "add" && dialog.kind !== "edit")) return;
    if (!selectedExamTypeId) {
      setFormError("Select an Exam Type.");
      return;
    }
    setFormError("");
    setDialogError("");
    setIsSaving(true);
    try {
      const service = createBrowserAdminDataService();
      const input = {
        examTypeId: selectedExamTypeId,
        batchId: selectedBatchId || null,
        ...examForm,
      };
      if (dialog.kind === "add") {
        service.exams.create(input);
        setSuccessMessage("Exam added.");
      } else {
        service.exams.update(dialog.exam.id, input);
        setSuccessMessage("Exam updated.");
      }
      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleDelete() {
    if (dialog?.kind !== "delete") return;
    setIsSaving(true);
    setDialogError("");
    try {
      createBrowserAdminDataService().exams.delete(dialog.exam.id);
      setSuccessMessage("Exam deleted.");
      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Academic management</p>
          <h1>Exams</h1>
          <p className={styles.description}>
            Manage exams and schedules.
          </p>
        </div>
        <button
          className={styles.primaryButton}
          disabled={!hasReferences}
          onClick={openAdd}
          title={
            hasReferences
              ? undefined
              : "Add an Exam Type and Course before creating Exams."
          }
          type="button"
        >
          <span aria-hidden="true">+</span> Add Exam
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

      {!isLoading && !loadError && !hasReferences && (
        <p className={styles.infoBanner}>
          Create an{" "}
          <a href="/admin/exam-types">Exam Type</a> and a{" "}
          <a href="/admin/courses">Course</a> before adding Exams.
        </p>
      )}

      <section aria-label="Exam summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total Exams</span>
          <strong>{exams.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>With result records</span>
          <strong>{examsWithResults}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Without result records</span>
          <strong>{exams.length - examsWithResults}</strong>
        </article>
      </section>

      <section aria-label="Exam records" className={styles.panel}>
        <div aria-label="Exam status" className={styles.statusTabs} role="tablist">
          {([
            ["all", "All Exams"],
            ["scheduled", "Scheduled"],
            ["ongoing", "Ongoing"],
            ["completed", "Completed"],
          ] as const).map(([value, label]) => (
            <button
              aria-selected={statusTab === value}
              className={statusTab === value ? styles.selectedTab : undefined}
              key={value}
              onClick={() => setStatusTab(value)}
              role="tab"
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search Exams</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search Exam Type or Batch"
              type="search"
              value={search}
            />
          </label>
          <label className={styles.selectField}>
            <span>Exam Type</span>
            <select
              onChange={(event) => setExamTypeFilter(event.target.value)}
              value={examTypeFilter}
            >
              <option value="all">All Exam Types</option>
              {examTypes.map((examType) => (
                <option key={examType.id} value={examType.id}>
                  {examType.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Batch</span>
            <select
              onChange={(event) => setBatchFilter(event.target.value)}
              value={batchFilter}
            >
              <option value="all">All Batches</option>
              {batches.map((batch) => (
                <option key={batch.id} value={batch.id}>
                  {batch.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading Exams…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Exam records could not be loaded from this browser.
          </p>
        ) : filteredExams.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {exams.length === 0
                ? "No Exams yet"
                : "No Exams match these filters"}
            </strong>
            <span>
              {exams.length === 0
                ? "Add an Exam to connect an Exam Type with a Batch."
                : "Try a different search or filter."}
            </span>
          </div>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Exam</th>
                    <th scope="col">Course</th>
                    <th scope="col">Batch</th>
                    <th scope="col">Date &amp; time</th>
                    <th scope="col">Marks</th>
                    <th scope="col">Result records</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExams.map((exam) => (
                    <tr key={exam.id}>
                      <td>
                        <strong className={styles.examValue}>
                          {exam.name || examTypeName(exam.examTypeId)}
                        </strong>
                        <div className={styles.mobileMeta}>
                          {examTypeName(exam.examTypeId)}
                        </div>
                      </td>
                      <td>{courseName(exam.courseId)}</td>
                      <td>{batchName(exam.batchId)}</td>
                      <td>
                        {exam.examDate
                          ? `${exam.examDate}${exam.startTime ? ` · ${exam.startTime}` : ""}`
                          : "Not scheduled"}
                      </td>
                      <td>
                        {exam.totalMarks
                          ? `${exam.passingMarks} / ${exam.totalMarks}`
                          : "—"}
                      </td>
                      <td>{resultCount(exam.id)}</td>
                      <td>
                        <ExamActions
                          canDelete={canDeleteExam(exam.id)}
                          exam={exam}
                          label={examLabel(exam)}
                          onDelete={(record) =>
                            openDialog({ kind: "delete", exam: record })
                          }
                          onDetails={(record) =>
                            openDialog({ kind: "details", exam: record })
                          }
                          onEdit={openEdit}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div aria-label="Exams" className={styles.mobileList}>
              {filteredExams.map((exam) => (
                <article className={styles.mobileCard} key={exam.id}>
                  <div className={styles.mobileCardHeading}>
                    <h2 className={styles.examValue}>
                      {exam.name || examTypeName(exam.examTypeId)}
                    </h2>
                    <span className={styles.countBadge}>
                      {resultCount(exam.id)}{" "}
                      {resultCount(exam.id) === 1 ? "result" : "results"}
                    </span>
                  </div>
                  <span className={styles.mobileMeta}>
                    Batch: {batchName(exam.batchId)}
                  </span>
                  <span className={styles.mobileMeta}>
                    Course: {courseName(exam.courseId)}
                  </span>
                  <span className={styles.mobileMeta}>
                    {exam.examDate
                      ? `${exam.examDate}${exam.startTime ? ` · ${exam.startTime}` : ""}`
                      : "Not scheduled"}
                  </span>
                  <ExamActions
                    canDelete={canDeleteExam(exam.id)}
                    exam={exam}
                    label={examLabel(exam)}
                    onDelete={(record) =>
                      openDialog({ kind: "delete", exam: record })
                    }
                    onDetails={(record) =>
                      openDialog({ kind: "details", exam: record })
                    }
                    onEdit={openEdit}
                  />
                </article>
              ))}
            </div>
          </>
        )}
        {!isLoading && !loadError && filteredExams.length > 0 && (
          <p className={styles.resultCount}>
            Showing {filteredExams.length} of {exams.length} Exams
          </p>
        )}
      </section>

      <dialog
        aria-labelledby="exam-dialog-title"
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
                <p className={styles.eyebrow}>Exam record</p>
                <h2 id="exam-dialog-title">
                  {dialog.kind === "add"
                    ? "Add Exam"
                    : dialog.kind === "edit"
                      ? "Edit Exam"
                      : dialog.kind === "details"
                        ? "Exam details"
                        : "Delete Exam"}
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
                  <span>Exam name</span>
                  <input
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, name: event.target.value }))
                    }
                    value={examForm.name}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Course</span>
                  <select
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, courseId: event.target.value }))
                    }
                    value={examForm.courseId}
                  >
                    <option value="">Select a course</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>{course.name}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Exam Type</span>
                  <select
                    aria-describedby={
                      formError ? "exam-form-error" : undefined
                    }
                    aria-invalid={Boolean(formError && !selectedExamTypeId)}
                    autoFocus
                    onChange={(event) => {
                      setSelectedExamTypeId(event.target.value);
                      setFormError("");
                    }}
                    value={selectedExamTypeId}
                  >
                    <option value="">Select an Exam Type</option>
                    {examTypes.map((examType) => (
                      <option key={examType.id} value={examType.id}>
                        {examType.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Batch</span>
                  <select
                    aria-describedby={
                      formError ? "exam-form-error" : undefined
                    }
                    aria-invalid={Boolean(formError && !selectedBatchId)}
                    onChange={(event) => {
                      setSelectedBatchId(event.target.value);
                      setFormError("");
                    }}
                    value={selectedBatchId}
                  >
                    <option value="">Select a Batch</option>
                    {batches.map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Exam date</span>
                  <input
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, examDate: event.target.value }))
                    }
                    type="date"
                    value={examForm.examDate}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Start time</span>
                  <input
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, startTime: event.target.value }))
                    }
                    type="time"
                    value={examForm.startTime}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Duration (minutes)</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setExamForm((current) => ({
                        ...current,
                        durationMinutes: Number(event.target.value) || 0,
                      }))
                    }
                    type="number"
                    value={examForm.durationMinutes || ""}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Total marks</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setExamForm((current) => ({
                        ...current,
                        totalMarks: Number(event.target.value) || 0,
                      }))
                    }
                    type="number"
                    value={examForm.totalMarks || ""}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Passing marks</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setExamForm((current) => ({
                        ...current,
                        passingMarks: Number(event.target.value) || 0,
                      }))
                    }
                    type="number"
                    value={examForm.passingMarks || ""}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Venue</span>
                  <input
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, venue: event.target.value }))
                    }
                    value={examForm.venue}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Instructions</span>
                  <textarea
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, instructions: event.target.value }))
                    }
                    rows={3}
                    value={examForm.instructions}
                  />
                </label>
                {formError && (
                  <p className={styles.fieldError} id="exam-form-error" role="alert">
                    {formError}
                  </p>
                )}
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
                    disabled={isSaving}
                    type="submit"
                  >
                    {isSaving
                      ? "Saving…"
                      : dialog.kind === "add"
                        ? "Add Exam"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "details" && (
              <dl className={styles.details}>
                <div>
                  <dt>Name</dt>
                  <dd>{dialog.exam.name || examTypeName(dialog.exam.examTypeId)}</dd>
                </div>
                <div>
                  <dt>Exam Type</dt>
                  <dd>{examTypeName(dialog.exam.examTypeId)}</dd>
                </div>
                <div>
                  <dt>Course</dt>
                  <dd>{courseName(dialog.exam.courseId)}</dd>
                </div>
                <div>
                  <dt>Batch</dt>
                  <dd>{batchName(dialog.exam.batchId)}</dd>
                </div>
                <div>
                  <dt>Date &amp; time</dt>
                  <dd>
                    {dialog.exam.examDate
                      ? `${dialog.exam.examDate}${dialog.exam.startTime ? ` · ${dialog.exam.startTime}` : ""}`
                      : "Not scheduled"}
                  </dd>
                </div>
                <div>
                  <dt>Marks</dt>
                  <dd>
                    {dialog.exam.totalMarks
                      ? `${dialog.exam.passingMarks} / ${dialog.exam.totalMarks}`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>{dialog.exam.venue || "—"}</dd>
                </div>
                <div>
                  <dt>Instructions</dt>
                  <dd>{dialog.exam.instructions || "—"}</dd>
                </div>
                <div>
                  <dt>Created</dt>
                  <dd>
                    <time dateTime={dialog.exam.createdAt}>
                      {formatDateTime(dialog.exam.createdAt)}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt>Result records</dt>
                  <dd>{detailsResultCount}</dd>
                </div>
              </dl>
            )}

            {dialog.kind === "delete" && (
              <div className={styles.confirmContent}>
                <p>
                  Delete this Exam for {examTypeName(dialog.exam.examTypeId)} in{" "}
                  {batchName(dialog.exam.batchId)}?
                </p>
                {!canDeleteExam(dialog.exam.id) && (
                  <p className={styles.note}>
                    This Exam has result records and cannot be deleted.
                  </p>
                )}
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
                    disabled={isSaving || !canDeleteExam(dialog.exam.id)}
                    onClick={handleDelete}
                    type="button"
                  >
                    {isSaving ? "Working…" : "Delete Exam"}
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
