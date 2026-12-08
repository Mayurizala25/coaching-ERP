"use client";

import {
  AdminDataError,
  type BatchRecord,
  type ExamRecord,
  type ExamTypeRecord,
} from "@coaching-erp/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-exam-types.module.css";

type ExamTypeFilter = "all" | "linked" | "unlinked";
type ExamTypeForm = Pick<
  ExamTypeRecord,
  "name" | "description" | "weightage" | "active"
>;
type ExamTypeDialog =
  | { kind: "add" }
  | { kind: "edit"; examType: ExamTypeRecord }
  | { kind: "details"; examType: ExamTypeRecord }
  | { kind: "delete"; examType: ExamTypeRecord };

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The Exam Type could not be saved. Please try again.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function ExamTypeActions({
  examType,
  canDelete,
  onDetails,
  onEdit,
  onDelete,
}: {
  examType: ExamTypeRecord;
  canDelete: boolean;
  onDetails: (examType: ExamTypeRecord) => void;
  onEdit: (examType: ExamTypeRecord) => void;
  onDelete: (examType: ExamTypeRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${examType.name} details`}
        className={styles.textButton}
        onClick={() => onDetails(examType)}
        type="button"
      >
        Details
      </button>
      <button
        aria-label={`Edit ${examType.name}`}
        className={styles.textButton}
        onClick={() => onEdit(examType)}
        type="button"
      >
        Edit
      </button>
      <button
        aria-label={`Delete ${examType.name}`}
        className={styles.dangerTextButton}
        disabled={!canDelete}
        onClick={() => onDelete(examType)}
        title={
          canDelete
            ? undefined
            : "This Exam Type is used by Exams and cannot be deleted."
        }
        type="button"
      >
        Delete
      </button>
    </div>
  );
}

export default function AdminExamTypes() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [examTypes, setExamTypes] = useState<ExamTypeRecord[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ExamTypeFilter>("all");
  const [dialog, setDialog] = useState<ExamTypeDialog | null>(null);
  const [form, setForm] = useState<ExamTypeForm>({
    name: "",
    description: "",
    weightage: 0,
    active: true,
  });
  const [formError, setFormError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function reloadData() {
    const service = createBrowserAdminDataService();
    setExamTypes(service.examTypes.list());
    setExams(service.exams.list());
    setBatches(service.batches.list());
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

  function relatedExams(examTypeId: string) {
    return exams
      .filter((exam) => exam.examTypeId === examTypeId)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  function batchName(batchId: string | null) {
    if (!batchId) return "No Batch";
    return batches.find((batch) => batch.id === batchId)?.name ?? "Unknown batch";
  }

  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredExamTypes = examTypes
    .filter((examType) => {
      const linkedExams = relatedExams(examType.id);
      const matchesSearch =
        !searchTerm ||
        examType.name.toLocaleLowerCase().includes(searchTerm) ||
        linkedExams.some((exam) =>
          batchName(exam.batchId).toLocaleLowerCase().includes(searchTerm),
        );
      const matchesFilter =
        filter === "all" ||
        (filter === "linked" && linkedExams.length > 0) ||
        (filter === "unlinked" && linkedExams.length === 0);
      return matchesSearch && matchesFilter;
    })
    .sort((left, right) => left.name.localeCompare(right.name));

  const canDeleteExamType = (examTypeId: string) =>
    !exams.some((exam) => exam.examTypeId === examTypeId);
  const linkedExamTypes = examTypes.filter(
    (examType) => !canDeleteExamType(examType.id),
  ).length;
  const detailsExams =
    dialog?.kind === "details" ? relatedExams(dialog.examType.id) : [];

  function openAdd() {
    setForm({ name: "", description: "", weightage: 0, active: true });
    setFormError("");
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "add" });
  }

  function openEdit(examType: ExamTypeRecord) {
    setForm({
      name: examType.name,
      description: examType.description,
      weightage: examType.weightage,
      active: examType.active,
    });
    setFormError("");
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "edit", examType });
  }

  function openDialog(nextDialog: ExamTypeDialog) {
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
    const normalizedName = form.name.trim();
    if (!normalizedName) {
      setFormError("Enter an Exam Type name.");
      return;
    }

    setFormError("");
    setDialogError("");
    setIsSaving(true);
    try {
      const service = createBrowserAdminDataService();
      const input = { ...form, name: normalizedName };
      if (dialog.kind === "add") {
        service.examTypes.create(input);
        setSuccessMessage("Exam Type added.");
      } else {
        service.examTypes.update(dialog.examType.id, input);
        setSuccessMessage("Exam Type updated.");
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
      createBrowserAdminDataService().examTypes.delete(dialog.examType.id);
      setSuccessMessage("Exam Type deleted.");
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
          <p className={styles.eyebrow}>Admin management</p>
          <h1>Exam Types</h1>
          <p className={styles.description}>
            Manage the names used to categorize Exams.
          </p>
        </div>
        <button className={styles.primaryButton} onClick={openAdd} type="button">
          <span aria-hidden="true">+</span> Add Exam Type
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

      <section aria-label="Exam Type summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total Exam Types</span>
          <strong>{examTypes.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Used by Exams</span>
          <strong>{linkedExamTypes}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Not yet used</span>
          <strong>{examTypes.length - linkedExamTypes}</strong>
        </article>
      </section>

      <section aria-label="Exam Type records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search Exam Types</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search Exam Type or batch"
              type="search"
              value={search}
            />
          </label>
          <label className={styles.selectField}>
            <span>Exam relationship</span>
            <select
              onChange={(event) =>
                setFilter(event.target.value as ExamTypeFilter)
              }
              value={filter}
            >
              <option value="all">All Exam Types</option>
              <option value="linked">Used by Exams</option>
              <option value="unlinked">Not yet used</option>
            </select>
          </label>
        </div>

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading Exam Types…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Exam Type records could not be loaded from this browser.
          </p>
        ) : filteredExamTypes.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {examTypes.length === 0
                ? "No Exam Types yet"
                : "No Exam Types match these filters"}
            </strong>
            <span>
              {examTypes.length === 0
                ? "Add an Exam Type to categorize Exams."
                : "Try a different search or filter."}
            </span>
          </div>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Description</th>
                    <th scope="col">Weightage</th>
                    <th scope="col">Exams</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExamTypes.map((examType) => {
                    const linkedExams = relatedExams(examType.id);
                    return (
                      <tr key={examType.id}>
                        <td>
                          <strong className={styles.examTypeName}>
                            {examType.name}
                          </strong>
                        </td>
                        <td>{examType.description || "—"}</td>
                        <td>
                          {examType.weightage || "—"}
                        </td>
                        <td>
                          {linkedExams.length}
                        </td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${
                              examType.active ? styles.activeBadge : styles.inactiveBadge
                            }`}
                          >
                            {examType.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <ExamTypeActions
                            canDelete={canDeleteExamType(examType.id)}
                            examType={examType}
                            onDelete={(record) =>
                              openDialog({ kind: "delete", examType: record })
                            }
                            onDetails={(record) =>
                              openDialog({ kind: "details", examType: record })
                            }
                            onEdit={openEdit}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div aria-label="Exam Types" className={styles.mobileList}>
              {filteredExamTypes.map((examType) => {
                const linkedExams = relatedExams(examType.id);
                return (
                  <article className={styles.mobileCard} key={examType.id}>
                    <div className={styles.mobileCardHeading}>
                      <h2 className={styles.examTypeName}>{examType.name}</h2>
                      <span
                        className={`${styles.statusBadge} ${
                          examType.active ? styles.activeBadge : styles.inactiveBadge
                        }`}
                      >
                        {examType.active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <span className={styles.mobileMeta}>
                      {examType.description || "No description"}
                    </span>
                    <span className={styles.mobileMeta}>
                      Weightage: {examType.weightage || "—"}
                    </span>
                    <span className={styles.mobileMeta}>
                      Exams: {linkedExams.length}
                    </span>
                    <ExamTypeActions
                      canDelete={canDeleteExamType(examType.id)}
                      examType={examType}
                      onDelete={(record) =>
                        openDialog({ kind: "delete", examType: record })
                      }
                      onDetails={(record) =>
                        openDialog({ kind: "details", examType: record })
                      }
                      onEdit={openEdit}
                    />
                  </article>
                );
              })}
            </div>
          </>
        )}
        {!isLoading && !loadError && filteredExamTypes.length > 0 && (
          <p className={styles.resultCount}>
            Showing {filteredExamTypes.length} of {examTypes.length} Exam Types
          </p>
        )}
      </section>

      <dialog
        aria-labelledby="exam-type-dialog-title"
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
                <p className={styles.eyebrow}>Exam Type record</p>
                <h2 id="exam-type-dialog-title">
                  {dialog.kind === "add"
                    ? "Add Exam Type"
                    : dialog.kind === "edit"
                      ? "Edit Exam Type"
                      : dialog.kind === "details"
                        ? "Exam Type details"
                        : "Delete Exam Type"}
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
                  <span>Exam Type name</span>
                  <input
                    autoFocus
                    aria-describedby={
                      formError ? "exam-type-name-error" : undefined
                    }
                    aria-invalid={Boolean(formError)}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, name: event.target.value }));
                      setFormError("");
                    }}
                    value={form.name}
                  />
                  {formError && (
                    <small id="exam-type-name-error" role="alert">
                      {formError}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Description</span>
                  <textarea
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    rows={3}
                    value={form.description}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Weightage</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        weightage: Number(event.target.value) || 0,
                      }))
                    }
                    type="number"
                    value={form.weightage || ""}
                  />
                </label>
                <label className={styles.formField}>
                  <span>
                    <input
                      checked={form.active}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          active: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />
                    Active
                  </span>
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
                    disabled={isSaving}
                    type="submit"
                  >
                    {isSaving
                      ? "Saving…"
                      : dialog.kind === "add"
                        ? "Add Exam Type"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "details" && (
              <div className={styles.profileContent}>
                <dl className={styles.details}>
                  <div>
                    <dt>Name</dt>
                    <dd>{dialog.examType.name}</dd>
                  </div>
                  <div>
                    <dt>Description</dt>
                    <dd>{dialog.examType.description || "—"}</dd>
                  </div>
                  <div>
                    <dt>Weightage</dt>
                    <dd>{dialog.examType.weightage || "—"}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{dialog.examType.active ? "Active" : "Inactive"}</dd>
                  </div>
                  <div>
                    <dt>Added</dt>
                    <dd>
                      <time dateTime={dialog.examType.createdAt}>
                        {formatDate(dialog.examType.createdAt)}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt>Related Exams</dt>
                    <dd>{detailsExams.length}</dd>
                  </div>
                </dl>
                <section aria-labelledby="related-exams-heading">
                  <h3 className={styles.sectionTitle} id="related-exams-heading">
                    Exams using this type
                  </h3>
                  {detailsExams.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      No Exams are linked to this type.
                    </p>
                  ) : (
                    <ul className={styles.examList}>
                      {detailsExams.map((exam) => (
                        <li className={styles.examItem} key={exam.id}>
                          <div>
                            <strong>Exam reference</strong>
                            <span>Batch: {batchName(exam.batchId)}</span>
                            <small>Added {formatDate(exam.createdAt)}</small>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                {detailsExams.length > 0 && (
                  <p className={styles.note}>
                    This type cannot be deleted while Exams reference it.
                  </p>
                )}
              </div>
            )}

            {dialog.kind === "delete" && (
              <div className={styles.confirmContent}>
                <p>
                  Delete the Exam Type &quot;{dialog.examType.name}&quot;?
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
                    disabled={
                      isSaving || !canDeleteExamType(dialog.examType.id)
                    }
                    onClick={handleDelete}
                    type="button"
                  >
                    {isSaving ? "Working…" : "Delete Exam Type"}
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
