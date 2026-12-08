"use client";

import {
  AdminDataError,
  type InquiryRecord,
} from "@coaching-erp/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-inquiries.module.css";

type InquiryDialog =
  | { kind: "create" }
  | { kind: "view"; inquiry: InquiryRecord }
  | { kind: "edit"; inquiry: InquiryRecord }
  | { kind: "delete"; inquiry: InquiryRecord }
  | { kind: "convert"; inquiry: InquiryRecord };

type InquiryForm = {
  contactName: string;
  email: string;
  phone: string;
  gender: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
  guardianRelation: string;
  school: string;
  grade: string;
  source: string;
  preferredBatchTiming: string;
  remarks: string;
  status: InquiryRecord["status"];
};

type DateFilter = "all" | "7-days" | "30-days";
type ConversionFilter = "all" | "not-converted" | "converted";

const emptyForm: InquiryForm = {
  contactName: "",
  email: "",
  phone: "",
  gender: "",
  guardianName: "",
  guardianEmail: "",
  guardianPhone: "",
  guardianRelation: "",
  school: "",
  grade: "",
  source: "",
  preferredBatchTiming: "",
  remarks: "",
  status: "new",
};
const inquiryStatusLabels: Record<InquiryRecord["status"], string> = {
  new: "New",
  contacted: "Contacted",
  interested: "Interested",
  "demo-scheduled": "Demo Scheduled",
  "demo-completed": "Demo Completed",
  negotiation: "Negotiation",
  converted: "Converted",
  lost: "Lost",
  "not-interested": "Not Interested",
};

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The inquiry could not be saved. Please try again.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(value));
}

function InquiryActions({
  inquiry,
  onView,
  onEdit,
  onConvert,
  onDelete,
}: {
  inquiry: InquiryRecord;
  onView: (inquiry: InquiryRecord) => void;
  onEdit: (inquiry: InquiryRecord) => void;
  onConvert: (inquiry: InquiryRecord) => void;
  onDelete: (inquiry: InquiryRecord) => void;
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
          View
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
        <button
          className={`${styles.actionMenuItem} ${styles.dangerMenuItem}`}
          onClick={() => invoke(onDelete)}
          role="menuitem"
          type="button"
        >
          Delete
        </button>
      </div>
    </details>
  );
}

export default function AdminInquiries() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [students, setStudents] = useState<
    ReturnType<ReturnType<typeof createBrowserAdminDataService>["students"]["list"]>
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [conversionFilter, setConversionFilter] =
    useState<ConversionFilter>("all");
  const [dialog, setDialog] = useState<InquiryDialog | null>(null);
  const [form, setForm] = useState<InquiryForm>(emptyForm);
  const [formErrors, setFormErrors] = useState<Partial<InquiryForm>>({});
  const [dialogError, setDialogError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function reloadData() {
    const service = createBrowserAdminDataService();
    setInquiries(service.inquiries.list());
    setStudents(service.students.list());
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
  const dateThreshold =
    dateFilter === "7-days"
      ? Date.now() - 7 * 24 * 60 * 60 * 1000
      : dateFilter === "30-days"
        ? Date.now() - 30 * 24 * 60 * 60 * 1000
        : null;
  const filteredInquiries = inquiries
    .filter((inquiry) => {
      const converted = inquiry.studentId !== null;
      const matchesConversion =
        conversionFilter === "all" ||
        (conversionFilter === "converted" && converted) ||
        (conversionFilter === "not-converted" && !converted);
      const matchesDate =
        dateThreshold === null ||
        new Date(inquiry.createdAt).getTime() >= dateThreshold;
      const matchesSearch =
        !searchTerm ||
        inquiry.contactName.toLocaleLowerCase().includes(searchTerm) ||
        inquiry.email.toLocaleLowerCase().includes(searchTerm) ||
        inquiry.phone.toLocaleLowerCase().includes(searchTerm) ||
        inquiry.guardianName.toLocaleLowerCase().includes(searchTerm) ||
        inquiry.guardianPhone.toLocaleLowerCase().includes(searchTerm);
      const matchesStatus =
        statusFilter === "all" || inquiry.status === statusFilter;
      const matchesSource =
        sourceFilter === "all" || inquiry.source === sourceFilter;

      return (
        matchesConversion &&
        matchesDate &&
        matchesSearch &&
        matchesStatus &&
        matchesSource
      );
    })
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );
  const inquirySources = [
    ...new Set(inquiries.map(({ source }) => source).filter(Boolean)),
  ].sort();

  function updateFormField<K extends keyof InquiryForm>(
    field: K,
    value: InquiryForm[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function openForm(kind: "create" | "edit", inquiry?: InquiryRecord) {
    if (kind === "create") {
      router.push("/admin/inquiries/new");
      return;
    }
    setActionError("");
    setSuccessMessage("");
    setDialogError("");
    setFormErrors({});
    setForm(
      inquiry
        ? {
            ...emptyForm,
            ...inquiry,
            preferredBatchTiming: [
              inquiry.preferredBatch,
              inquiry.preferredTiming,
            ]
              .filter(Boolean)
              .join(" / "),
          }
        : emptyForm,
    );
    setDialog(inquiry ? { kind, inquiry } : null);
  }

  function openDialog(nextDialog: InquiryDialog) {
    setActionError("");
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
    const email = form.email.trim();

    if (!contactName) errors.contactName = "Enter the contact name.";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address.";
    }
    if (!form.phone.trim()) errors.phone = "Enter the student's phone number.";
    if (!form.guardianName.trim()) errors.guardianName = "Enter the guardian's name.";
    if (!form.guardianPhone.trim()) {
      errors.guardianPhone = "Enter the guardian's phone number.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || (dialog.kind !== "create" && dialog.kind !== "edit")) return;
    if (!validateForm()) return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      const input = {
        ...form,
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        preferredBatch: form.preferredBatchTiming,
        preferredTiming: "",
      };

      if (dialog.kind === "create") {
        service.inquiries.create(input);
        setSuccessMessage("Inquiry added.");
      } else {
        service.inquiries.update(dialog.inquiry.id, input);
        setSuccessMessage("Inquiry updated.");
      }

      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleConfirm() {
    if (!dialog || (dialog.kind !== "delete" && dialog.kind !== "convert")) return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      if (dialog.kind === "delete") {
        service.inquiries.delete(dialog.inquiry.id);
        setSuccessMessage("Inquiry deleted.");
      } else {
        service.inquiries.convertToStudent(dialog.inquiry.id);
        setSuccessMessage("Inquiry converted to a student.");
      }

      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const convertedCount = inquiries.filter(
    (inquiry) => inquiry.studentId !== null,
  ).length;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Admin management</p>
          <h1>Enquiries</h1>
          <p className={styles.description}>
            Manage and track prospective student enquiries.
          </p>
        </div>
        <button
          className={styles.primaryButton}
          onClick={() => openForm("create")}
          type="button"
        >
          <span aria-hidden="true">+</span> Add Enquiry
        </button>
      </header>

      {loadError && (
        <p className={styles.errorBanner} role="alert">
          {loadError}
        </p>
      )}
      {actionError && (
        <p className={styles.errorBanner} role="alert">
          {actionError}
        </p>
      )}
      {successMessage && (
        <p className={styles.successBanner} role="status">
          {successMessage}
        </p>
      )}

      <section aria-label="Inquiry summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total inquiries</span>
          <strong>{inquiries.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Not converted</span>
          <strong>{inquiries.length - convertedCount}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Converted</span>
          <strong>{convertedCount}</strong>
        </article>
      </section>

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
              placeholder="Search by name, phone, or email"
              type="search"
              value={search}
            />
          </label>
          <button
            aria-controls="inquiry-filters"
            aria-expanded={filtersOpen}
            className={styles.secondaryButton}
            onClick={() => setFiltersOpen((open) => !open)}
            type="button"
          >
            Filters
          </button>
        </div>
        {filtersOpen && (
          <div className={styles.filterOptions} id="inquiry-filters">
            <label className={styles.selectField}>
              <span>Conversion</span>
              <select
                onChange={(event) =>
                  setConversionFilter(event.target.value as ConversionFilter)
                }
                value={conversionFilter}
              >
                <option value="all">All inquiries</option>
                <option value="not-converted">Not converted</option>
                <option value="converted">Converted</option>
              </select>
            </label>
            <label className={styles.selectField}>
              <span>Date received</span>
              <select
                onChange={(event) =>
                  setDateFilter(event.target.value as DateFilter)
                }
                value={dateFilter}
              >
                <option value="all">Any time</option>
                <option value="7-days">Last 7 days</option>
                <option value="30-days">Last 30 days</option>
              </select>
            </label>
            <label className={styles.selectField}>
              <span>Status</span>
              <select
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="all">All Statuses</option>
                {Object.entries(inquiryStatusLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label className={styles.selectField}>
              <span>Source</span>
              <select
                onChange={(event) => setSourceFilter(event.target.value)}
                value={sourceFilter}
              >
                <option value="all">All Sources</option>
                {inquirySources.map((source) => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </select>
            </label>
          </div>
        )}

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
                ? "Add an inquiry to start managing prospective students."
                : "Try a different search or filter."}
            </span>
          </div>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Guardian</th>
                  <th scope="col">Source</th>
                  <th scope="col">Status</th>
                  <th scope="col">Date</th>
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
                      <div>{inquiry.phone || "—"}</div>
                      <div>{inquiry.email || "—"}</div>
                    </td>
                    <td>
                      <strong>{inquiry.guardianName || "—"}</strong>
                      <div>{inquiry.guardianPhone || "—"}</div>
                      <div>{inquiry.guardianEmail || "—"}</div>
                    </td>
                    <td>{inquiry.source || "—"}</td>
                    <td>
                      <span
                        className={`${styles.conversionBadge} ${
                          inquiry.status === "converted"
                            ? styles.convertedBadge
                            : styles.notConvertedBadge
                        }`}
                      >
                        {inquiryStatusLabels[inquiry.status]}
                      </span>
                    </td>
                    <td>
                      <time dateTime={inquiry.createdAt}>
                        {formatDate(inquiry.createdAt)}
                      </time>
                    </td>
                    <td>
                      <InquiryActions
                        inquiry={inquiry}
                        onConvert={(record) =>
                          openDialog({ kind: "convert", inquiry: record })
                        }
                        onDelete={(record) =>
                          openDialog({ kind: "delete", inquiry: record })
                        }
                        onEdit={(record) => openForm("edit", record)}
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
                      <span>{inquiry.phone || inquiry.email}</span>
                    </div>
                    <span
                      className={`${styles.conversionBadge} ${
                        inquiry.status === "converted"
                          ? styles.convertedBadge
                          : styles.notConvertedBadge
                      }`}
                    >
                      {inquiryStatusLabels[inquiry.status]}
                    </span>
                  </div>
                  <time
                    className={styles.mobileDate}
                    dateTime={inquiry.createdAt}
                  >
                    Received {formatDate(inquiry.createdAt)}
                  </time>
                  <InquiryActions
                    inquiry={inquiry}
                    onConvert={(record) =>
                      openDialog({ kind: "convert", inquiry: record })
                    }
                    onDelete={(record) =>
                      openDialog({ kind: "delete", inquiry: record })
                    }
                    onEdit={(record) => openForm("edit", record)}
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
                  {dialog.kind === "create"
                    ? "Add inquiry"
                    : dialog.kind === "edit"
                      ? "Edit inquiry"
                      : dialog.kind === "view"
                        ? "Inquiry details"
                        : dialog.kind === "convert"
                          ? "Convert to student"
                          : "Delete inquiry"}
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

            {(dialog.kind === "create" || dialog.kind === "edit") && (
              <form className={styles.form} onSubmit={handleSave} noValidate>
                <label className={styles.formField}>
                  <span>Contact name</span>
                  <input
                    autoComplete="name"
                    autoFocus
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
                    required
                    value={form.contactName}
                  />
                  {formErrors.contactName && (
                    <small id="contact-name-error" role="alert">
                      {formErrors.contactName}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Email address</span>
                  <input
                    autoComplete="email"
                    aria-describedby={formErrors.email ? "email-error" : undefined}
                    aria-invalid={Boolean(formErrors.email)}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    type="email"
                    value={form.email}
                  />
                  {formErrors.email && (
                    <small id="email-error" role="alert">
                      {formErrors.email}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Student phone</span>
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
                  <span>Gender</span>
                  <select
                    onChange={(event) => updateFormField("gender", event.target.value)}
                    value={form.gender}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Guardian name</span>
                  <input
                    aria-describedby={
                      formErrors.guardianName ? "guardian-name-error" : undefined
                    }
                    aria-invalid={Boolean(formErrors.guardianName)}
                    onChange={(event) => updateFormField("guardianName", event.target.value)}
                    required
                    value={form.guardianName}
                  />
                  {formErrors.guardianName && (
                    <small id="guardian-name-error" role="alert">
                      {formErrors.guardianName}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Guardian phone</span>
                  <input
                    autoComplete="tel"
                    aria-describedby={
                      formErrors.guardianPhone ? "guardian-phone-error" : undefined
                    }
                    aria-invalid={Boolean(formErrors.guardianPhone)}
                    onChange={(event) => updateFormField("guardianPhone", event.target.value)}
                    required
                    type="tel"
                    value={form.guardianPhone}
                  />
                  {formErrors.guardianPhone && (
                    <small id="guardian-phone-error" role="alert">
                      {formErrors.guardianPhone}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Guardian email</span>
                  <input
                    autoComplete="email"
                    onChange={(event) => updateFormField("guardianEmail", event.target.value)}
                    type="email"
                    value={form.guardianEmail}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Relation</span>
                  <select
                    onChange={(event) => updateFormField("guardianRelation", event.target.value)}
                    value={form.guardianRelation}
                  >
                    <option value="">Select relation</option>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Guardian">Guardian</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>School</span>
                  <input
                    onChange={(event) => updateFormField("school", event.target.value)}
                    value={form.school}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Class / grade</span>
                  <input
                    onChange={(event) => updateFormField("grade", event.target.value)}
                    value={form.grade}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Source</span>
                  <select
                    onChange={(event) => updateFormField("source", event.target.value)}
                    value={form.source}
                  >
                    <option value="">Select source</option>
                    {inquirySources.map((source) => (
                      <option key={source} value={source}>{source}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Preferred batch / timing</span>
                  <input
                    onChange={(event) => updateFormField("preferredBatchTiming", event.target.value)}
                    value={form.preferredBatchTiming}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Status</span>
                  <select
                    onChange={(event) =>
                      updateFormField("status", event.target.value as InquiryRecord["status"])
                    }
                    value={form.status}
                  >
                    {Object.entries(inquiryStatusLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.formField}>
                  <span>Remarks</span>
                  <textarea
                    maxLength={1000}
                    onChange={(event) => updateFormField("remarks", event.target.value)}
                    rows={3}
                    value={form.remarks}
                  />
                  <small className={styles.characterCount}>
                    {form.remarks.length}/1000
                  </small>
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
                      : dialog.kind === "create"
                        ? "Add inquiry"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "view" && (
              <div className={styles.viewContent}>
                <dl className={styles.details}>
                  <div>
                    <dt>Contact name</dt>
                    <dd>{dialog.inquiry.contactName}</dd>
                  </div>
                  <div>
                    <dt>Email address</dt>
                    <dd>{dialog.inquiry.email}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{dialog.inquiry.phone || "—"}</dd>
                  </div>
                  <div>
                    <dt>Gender</dt>
                    <dd>{dialog.inquiry.gender || "—"}</dd>
                  </div>
                  <div>
                    <dt>Guardian</dt>
                    <dd>
                      {dialog.inquiry.guardianName || "—"}
                      {dialog.inquiry.guardianRelation
                        ? ` · ${dialog.inquiry.guardianRelation}`
                        : ""}
                      {dialog.inquiry.guardianPhone
                        ? ` · ${dialog.inquiry.guardianPhone}`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt>Source</dt>
                    <dd>{dialog.inquiry.source || "—"}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{inquiryStatusLabels[dialog.inquiry.status]}</dd>
                  </div>
                  <div>
                    <dt>School / class</dt>
                    <dd>
                      {[dialog.inquiry.school, dialog.inquiry.grade]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Date received</dt>
                    <dd>{formatDate(dialog.inquiry.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Conversion</dt>
                    <dd>
                      {dialog.inquiry.studentId ? "Converted" : "Not converted"}
                    </dd>
                  </div>
                  {dialog.inquiry.studentId && (
                    <div>
                      <dt>Linked student</dt>
                      <dd>
                        {students.find(
                          ({ id }) => id === dialog.inquiry.studentId,
                        )?.displayName ?? "Student record"}
                      </dd>
                    </div>
                  )}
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
                    onClick={() => openForm("edit", dialog.inquiry)}
                    type="button"
                  >
                    Edit inquiry
                  </button>
                </div>
              </div>
            )}

            {(dialog.kind === "delete" || dialog.kind === "convert") && (
              <div className={styles.confirmContent}>
                <p>
                  {dialog.kind === "delete"
                    ? `Delete the inquiry from ${dialog.inquiry.contactName}?`
                    : `Create a student record for ${dialog.inquiry.contactName}?`}
                </p>
                {dialog.kind === "delete" && dialog.inquiry.studentId && (
                  <p className={styles.note}>
                    The linked student record will not be deleted.
                  </p>
                )}
                {dialog.kind === "convert" && (
                  <p className={styles.note}>
                    This creates a local demo student record using the inquiry&apos;s
                    name and email. The conversion can be run only once for this
                    inquiry.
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
                    className={
                      dialog.kind === "delete"
                        ? styles.dangerButton
                        : styles.primaryButton
                    }
                    disabled={isSaving}
                    onClick={handleConfirm}
                    type="button"
                  >
                    {isSaving
                      ? "Working…"
                      : dialog.kind === "delete"
                        ? "Delete inquiry"
                        : "Convert to student"}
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
