"use client";

import {
  AdminDataError,
  COURSE_BOARD_SUGGESTIONS,
  COURSE_CLASS_OPTIONS,
  type InquiryRecord,
} from "@coaching-erp/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-inquiries.module.css";

type InquiryDialog =
  | { kind: "view"; inquiry: InquiryRecord }
  | { kind: "edit"; inquiry: InquiryRecord }
  | { kind: "convert"; inquiry: InquiryRecord };

type InquiryForm = {
  contactName: string;
  phone: string;
  grade: string;
  board: string;
};

const emptyForm: InquiryForm = {
  contactName: "",
  phone: "",
  grade: "",
  board: "",
};

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The inquiry could not be saved. Please try again.";
}

function InquiryActions({
  inquiry,
  onView,
  onEdit,
  onConvert,
}: {
  inquiry: InquiryRecord;
  onView: (inquiry: InquiryRecord) => void;
  onEdit: (inquiry: InquiryRecord) => void;
  onConvert: (inquiry: InquiryRecord) => void;
}) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const invoke = (action: (record: InquiryRecord) => void) => {
    menuRef.current?.removeAttribute("open");
    action(inquiry);
  };

  return (
    <details className={styles.actionMenu} ref={menuRef}>
      <summary aria-label={`Actions for ${inquiry.contactName}`}>
        <span aria-hidden="true">⋯</span>
      </summary>
      <div className={styles.actionMenuItems} role="menu">
        <button
          className={styles.actionMenuItem}
          onClick={() => invoke(onView)}
          role="menuitem"
          type="button"
        >
          Details
        </button>
        <button
          className={styles.actionMenuItem}
          onClick={() => invoke(onEdit)}
          role="menuitem"
          type="button"
        >
          Edit
        </button>
        {!inquiry.studentId && (
          <button
            className={styles.actionMenuItem}
            onClick={() => invoke(onConvert)}
            role="menuitem"
            type="button"
          >
            Convert
          </button>
        )}
      </div>
    </details>
  );
}

export default function AdminInquiries() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [boardFilter, setBoardFilter] = useState("all");
  const [dialog, setDialog] = useState<InquiryDialog | null>(null);
  const [form, setForm] = useState<InquiryForm>(emptyForm);
  const [formErrors, setFormErrors] = useState<Partial<InquiryForm>>({});
  const [dialogError, setDialogError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function reloadData() {
    const service = createBrowserAdminDataService();
    setInquiries(service.inquiries.list());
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

  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredInquiries = inquiries
    .filter((inquiry) => {
      const matchesSearch =
        !searchTerm ||
        inquiry.contactName.toLocaleLowerCase().includes(searchTerm) ||
        inquiry.phone.toLocaleLowerCase().includes(searchTerm) ||
        inquiry.grade.toLocaleLowerCase().includes(searchTerm) ||
        inquiry.board.toLocaleLowerCase().includes(searchTerm);
      const matchesClass =
        classFilter === "all" || inquiry.grade === classFilter;
      const matchesBoard =
        boardFilter === "all" || inquiry.board === boardFilter;
      return (
        matchesSearch &&
        matchesClass &&
        matchesBoard
      );
    })
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );
  const inquiryBoards = [
    ...new Set([
      ...COURSE_BOARD_SUGGESTIONS,
      ...inquiries.map(({ board }) => board.trim()).filter(Boolean),
    ]),
  ].sort((left, right) => left.localeCompare(right));

  function updateFormField<K extends keyof InquiryForm>(
    field: K,
    value: InquiryForm[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function openForm(inquiry: InquiryRecord) {
    setSuccessMessage("");
    setDialogError("");
    setFormErrors({});
    setForm({
      contactName: inquiry.contactName,
      phone: inquiry.phone,
      grade: inquiry.grade,
      board: inquiry.board,
    });
    setDialog({ kind: "edit", inquiry });
  }

  function openDialog(nextDialog: InquiryDialog) {
    setSuccessMessage("");
    setDialogError("");
    setDialog(nextDialog);
  }

  function closeDialog() {
    if (isSaving) return;
    setDialog(null);
    setDialogError("");
    setFormErrors({});
  }

  function validateForm() {
    const errors: Partial<InquiryForm> = {};
    const contactName = form.contactName.trim();
    if (!contactName) errors.contactName = "Enter the student name.";
    if (!form.phone.trim()) errors.phone = "Enter the contact number.";
    if (!form.grade) errors.grade = "Select the academic class.";
    if (!form.board.trim()) errors.board = "Enter the education board.";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || dialog.kind !== "edit") return;
    if (!validateForm()) return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      const input = {
        ...dialog.inquiry,
        ...form,
        contactName: form.contactName.trim(),
        phone: form.phone.trim(),
      };

      service.inquiries.update(dialog.inquiry.id, input);
      setSuccessMessage("Enquiry details updated.");

      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleConfirm() {
    if (dialog?.kind !== "convert") return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      service.inquiries.convertToStudent(dialog.inquiry.id);
      setSuccessMessage("Inquiry converted to a student.");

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
          <p className={styles.eyebrow}>Admissions workspace</p>
          <h1>Student enquiries</h1>
          <p className={styles.description}>
            Review and update student name, class, contact number, and education board.
          </p>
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

      <section aria-label="Inquiry records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search inquiries</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search student name, class, contact number, or board"
              type="search"
              value={search}
            />
          </label>
        </div>
          <div aria-label="Filter enquiries" className={styles.filterOptions}>
            <label className={styles.selectField}>
              <span>Class</span>
              <select onChange={(event) => setClassFilter(event.target.value)} value={classFilter}>
                <option value="all">All classes</option>
                {COURSE_CLASS_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
              </select>
            </label>
            <label className={styles.selectField}>
              <span>Education board</span>
              <select onChange={(event) => setBoardFilter(event.target.value)} value={boardFilter}>
                <option value="all">All boards</option>
                {inquiryBoards.map((board) => <option key={board} value={board}>{board}</option>)}
              </select>
            </label>
          </div>

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading inquiries…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Inquiries could not be loaded from this browser.
          </p>
        ) : filteredInquiries.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {inquiries.length === 0
                ? "No inquiries yet"
                : "No inquiries match these filters"}
            </strong>
            <span>
              {inquiries.length === 0
                ? "Enquiries received through your website will appear here."
                : "Try a different search or filter."}
            </span>
          </div>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Student name</th>
                  <th scope="col">Class</th>
                  <th scope="col">Contact number</th>
                  <th scope="col">Education board</th>
                  <th scope="col">
                    <span className={styles.srOnly}>Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredInquiries.map((inquiry) => (
                  <tr key={inquiry.id}>
                    <td>
                      <strong className={styles.contactName}>
                        {inquiry.contactName}
                      </strong>
                    </td>
                    <td>{inquiry.grade || "—"}</td>
                    <td>{inquiry.phone || "—"}</td>
                    <td>{inquiry.board || "—"}</td>
                    <td>
                      <InquiryActions
                        inquiry={inquiry}
                        onConvert={(record) =>
                          openDialog({ kind: "convert", inquiry: record })
                        }
                        onEdit={openForm}
                        onView={(record) =>
                          openDialog({ kind: "view", inquiry: record })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
            <div aria-label="Inquiries" className={styles.mobileList}>
              {filteredInquiries.map((inquiry) => (
                <article className={styles.mobileCard} key={inquiry.id}>
                  <div className={styles.mobileCardHeading}>
                    <div className={styles.mobileContact}>
                      <h2 className={styles.contactName}>
                        {inquiry.contactName}
                      </h2>
                      <span>{inquiry.phone || "No contact number"}</span>
                    </div>
                  </div>
                  <div className={styles.mobileAcademic}>
                    <strong>{inquiry.grade || "Class not selected"}</strong>
                    <span>{inquiry.board || "Board not selected"}</span>
                  </div>
                  <InquiryActions
                    inquiry={inquiry}
                    onConvert={(record) =>
                      openDialog({ kind: "convert", inquiry: record })
                    }
                    onEdit={openForm}
                    onView={(record) =>
                      openDialog({ kind: "view", inquiry: record })
                    }
                  />
                </article>
              ))}
            </div>
          </>
        )}
        {!isLoading && !loadError && filteredInquiries.length > 0 && (
          <p className={styles.resultCount}>
            Showing {filteredInquiries.length} of {inquiries.length} inquiries
          </p>
        )}
      </section>

      <dialog
        aria-labelledby="inquiry-dialog-title"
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
                <p className={styles.eyebrow}>Inquiry record</p>
                <h2 id="inquiry-dialog-title">
                  {dialog.kind === "edit"
                    ? "Edit enquiry"
                    : dialog.kind === "view"
                      ? "Enquiry details"
                      : "Convert to student"}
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

            {dialog.kind === "edit" && (
              <form className={styles.form} onSubmit={handleSave} noValidate>
                <label className={styles.formField}>
                  <span>Student name</span>
                  <input
                    autoComplete="name"
                    autoFocus
                    required
                    aria-describedby={
                      formErrors.contactName ? "contact-name-error" : undefined
                    }
                    aria-invalid={Boolean(formErrors.contactName)}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        contactName: event.target.value,
                      }))
                    }
                    value={form.contactName}
                  />
                  {formErrors.contactName && (
                    <small id="contact-name-error" role="alert">
                      {formErrors.contactName}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Contact number</span>
                  <input
                    autoComplete="tel"
                    aria-describedby={formErrors.phone ? "student-phone-error" : undefined}
                    aria-invalid={Boolean(formErrors.phone)}
                    onChange={(event) => updateFormField("phone", event.target.value)}
                    required
                    type="tel"
                    value={form.phone}
                  />
                  {formErrors.phone && (
                    <small id="student-phone-error" role="alert">
                      {formErrors.phone}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Class</span>
                  <select
                    aria-describedby={formErrors.grade ? "class-error" : undefined}
                    aria-invalid={Boolean(formErrors.grade)}
                    onChange={(event) => updateFormField("grade", event.target.value)}
                    required
                    value={form.grade}
                  >
                    <option value="">Select class</option>
                    {form.grade && !COURSE_CLASS_OPTIONS.includes(form.grade) && <option value={form.grade}>{form.grade} (existing)</option>}
                    {COURSE_CLASS_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
                  </select>
                  {formErrors.grade && <small id="class-error" role="alert">{formErrors.grade}</small>}
                </label>
                <label className={styles.formField}>
                  <span>Education board</span>
                  <input
                    aria-describedby={formErrors.board ? "board-error" : undefined}
                    aria-invalid={Boolean(formErrors.board)}
                    list="inquiry-board-options"
                    onChange={(event) => updateFormField("board", event.target.value)}
                    required
                    value={form.board}
                  />
                  <datalist id="inquiry-board-options">{COURSE_BOARD_SUGGESTIONS.map((board) => <option key={board} value={board} />)}</datalist>
                  {formErrors.board && <small id="board-error" role="alert">{formErrors.board}</small>}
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
                    {isSaving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "view" && (
              <div className={styles.viewContent}>
                <dl className={styles.details}>
                  <div>
                    <dt>Student name</dt>
                    <dd>{dialog.inquiry.contactName}</dd>
                  </div>
                  <div>
                    <dt>Contact number</dt>
                    <dd>{dialog.inquiry.phone || "—"}</dd>
                  </div>
                  <div>
                    <dt>Class</dt>
                    <dd>{dialog.inquiry.grade || "—"}</dd>
                  </div>
                  <div>
                    <dt>Education board</dt>
                    <dd>{dialog.inquiry.board || "—"}</dd>
                  </div>
                </dl>
                <div className={styles.dialogActions}>
                  <button
                    className={styles.secondaryButton}
                    onClick={closeDialog}
                    type="button"
                  >
                    Close
                  </button>
                  <button
                    className={styles.primaryButton}
                    onClick={() => openForm(dialog.inquiry)}
                    type="button"
                  >
                    Edit details
                  </button>
                </div>
              </div>
            )}

            {dialog.kind === "convert" && (
              <div className={styles.confirmContent}>
                <p>
                  Create a student record for {dialog.inquiry.contactName}?
                </p>
                <p className={styles.note}>
                  This creates a student record using the enquiry&apos;s name,
                  contact number, class, and board. It can be converted only once.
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
                    className={styles.primaryButton}
                    disabled={isSaving}
                    onClick={handleConfirm}
                    type="button"
                  >
                    {isSaving ? "Working…" : "Convert to student"}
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
