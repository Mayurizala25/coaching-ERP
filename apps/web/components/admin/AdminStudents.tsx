"use client";

import {
  AdminDataError,
  type AccountState,
  type AttendanceRecord,
  type BatchRecord,
  type EnrollmentRecord,
  type FeeRecord,
  type InquiryRecord,
  type StudentRecord,
} from "@coaching-erp/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-students.module.css";

type StudentForm = Pick<
  StudentRecord,
  | "displayName"
  | "email"
  | "accountState"
  | "phone"
  | "guardianName"
  | "guardianEmail"
  | "guardianPhone"
  | "dateOfBirth"
  | "gender"
  | "bloodGroup"
  | "address"
  | "admissionNumber"
  | "currentSchool"
  | "currentClass"
>;
type StudentTextField = Exclude<
  keyof StudentForm,
  "displayName" | "email" | "accountState"
>;

const emptyFeeForm: FeeForm = { description: "", amount: "" };

type AccountFilter = "all" | AccountState;
type EnrollmentFilter = "all" | "enrolled" | "not-enrolled";
type FeeForm = Pick<FeeRecord, "description" | "amount">;

type StudentDialog =
  | { kind: "admit" }
  | { kind: "fee-student-picker" }
  | { kind: "profile"; student: StudentRecord }
  | { kind: "record-payment"; student: StudentRecord; fee: FeeRecord }
  | { kind: "receipt"; student: StudentRecord; fee: FeeRecord }
  | { kind: "edit"; student: StudentRecord }
  | { kind: "delete"; student: StudentRecord }
  | { kind: "convert" }
  | {
      kind: "remove-enrollment";
      student: StudentRecord;
      enrollment: EnrollmentRecord;
    };

const emptyForm: StudentForm = {
  displayName: "",
  email: "",
  accountState: "invited",
  phone: "",
  guardianName: "",
  guardianEmail: "",
  guardianPhone: "",
  dateOfBirth: "",
  gender: "",
  bloodGroup: "",
  address: "",
  admissionNumber: "",
  currentSchool: "",
  currentClass: "",
};
const studentFields: Array<{ key: StudentTextField; label: string; type?: string }> = [
  { key: "admissionNumber", label: "Student ID" },
  { key: "phone", label: "Phone number", type: "tel" },
  { key: "guardianName", label: "Guardian name" },
  { key: "guardianPhone", label: "Guardian phone", type: "tel" },
  { key: "guardianEmail", label: "Guardian email", type: "email" },
  { key: "dateOfBirth", label: "Date of birth", type: "date" },
  { key: "gender", label: "Gender" },
  { key: "bloodGroup", label: "Blood group" },
  { key: "currentSchool", label: "School" },
  { key: "currentClass", label: "Class / grade" },
  { key: "address", label: "Address" },
];

const accountStateLabels: Record<AccountState, string> = {
  invited: "Invited",
  active: "Active",
  suspended: "Suspended",
};

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The student record could not be saved. Please try again.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function StudentActions({
  student,
  canDelete,
  onProfile,
  onEdit,
  onDelete,
}: {
  student: StudentRecord;
  canDelete: boolean;
  onProfile: (student: StudentRecord) => void;
  onEdit: (student: StudentRecord) => void;
  onDelete: (student: StudentRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${student.displayName} profile`}
        className={styles.textButton}
        onClick={() => onProfile(student)}
        type="button"
      >
        Profile
      </button>
      <button
        aria-label={`Edit ${student.displayName}`}
        className={styles.textButton}
        onClick={() => onEdit(student)}
        type="button"
      >
        Edit
      </button>
      <button
        aria-label={`Delete ${student.displayName}`}
        className={styles.dangerTextButton}
        disabled={!canDelete}
        onClick={() => onDelete(student)}
        title={
          canDelete
            ? undefined
            : "Remove batch enrollments, fee records, and linked inquiries first. Attendance history must be retained."
        }
        type="button"
      >
        Delete
      </button>
    </div>
  );
}

export default function AdminStudents() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<
    ReturnType<ReturnType<typeof createBrowserAdminDataService>["courses"]["list"]>
  >([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecord[]
  >([]);
  const [feeRecords, setFeeRecords] = useState<FeeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState<AccountFilter>("all");
  const [enrollmentFilter, setEnrollmentFilter] =
    useState<EnrollmentFilter>("all");
  const [dialog, setDialog] = useState<StudentDialog | null>(null);
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof StudentForm, string>>
  >({});
  const [dialogError, setDialogError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedInquiryId, setSelectedInquiryId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feeForm, setFeeForm] = useState<FeeForm>(emptyFeeForm);

  function reloadData() {
    const service = createBrowserAdminDataService();
    const listedStudents = service.students.list();
    setStudents(listedStudents);
    setInquiries(service.inquiries.list());
    setBatches(service.batches.list());
    setCourses(service.courses.list());
    setEnrollments(service.enrollments.list());
    setAttendanceRecords(service.attendanceRecords.list());
    setFeeRecords(
      listedStudents.flatMap(({ id }) => service.fees.listForStudent(id)),
    );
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
    const query = new URLSearchParams(window.location.search).get("search");
    if (query) setSearch(query);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("quickAction") !== "fees") return;
    setDialog({ kind: "fee-student-picker" });
    url.searchParams.delete("quickAction");
    window.history.replaceState(null, "", url);
  }, [router]);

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
  const enrollmentsByStudent = new Map<string, EnrollmentRecord[]>();
  for (const enrollment of enrollments) {
    const current = enrollmentsByStudent.get(enrollment.studentId) ?? [];
    current.push(enrollment);
    enrollmentsByStudent.set(enrollment.studentId, current);
  }
  const filteredStudents = students
    .filter((student) => {
      const studentEnrollments = enrollmentsByStudent.get(student.id) ?? [];
      const matchesSearch =
        !searchTerm ||
        student.displayName.toLocaleLowerCase().includes(searchTerm) ||
        student.email.toLocaleLowerCase().includes(searchTerm) ||
        student.phone.toLocaleLowerCase().includes(searchTerm) ||
        student.admissionNumber.toLocaleLowerCase().includes(searchTerm);
      const matchesAccount =
        accountFilter === "all" || student.accountState === accountFilter;
      const matchesEnrollment =
        enrollmentFilter === "all" ||
        (enrollmentFilter === "enrolled" && studentEnrollments.length > 0) ||
        (enrollmentFilter === "not-enrolled" && studentEnrollments.length === 0);

      return matchesSearch && matchesAccount && matchesEnrollment;
    })
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );

  const unconvertedInquiries = inquiries.filter(
    (inquiry) => inquiry.studentId === null,
  );
  const profileEnrollments =
    dialog?.kind === "profile"
      ? enrollments.filter(
          (enrollment) => enrollment.studentId === dialog.student.id,
        )
      : [];
  const profileFees =
    dialog?.kind === "profile"
      ? feeRecords.filter((fee) => fee.studentId === dialog.student.id)
      : [];
  const profileInquiries =
    dialog?.kind === "profile"
      ? inquiries.filter((inquiry) => inquiry.studentId === dialog.student.id)
      : [];
  const availableBatches =
    dialog?.kind === "profile"
      ? batches.filter(
          (batch) =>
            !profileEnrollments.some(
              (enrollment) => enrollment.batchId === batch.id,
            ),
        )
      : [];
  const linkedInquiryCount = (studentId: string) =>
    inquiries.filter((inquiry) => inquiry.studentId === studentId).length;
  const canDeleteStudent = (studentId: string) =>
    !enrollments.some((enrollment) => enrollment.studentId === studentId) &&
    !feeRecords.some((fee) => fee.studentId === studentId) &&
    !attendanceRecords.some((record) => record.studentId === studentId) &&
    linkedInquiryCount(studentId) === 0;

  function openAdmission() {
    router.push("/admin/students/new");
  }

  function openEdit(student: StudentRecord) {
    router.push(`/admin/students/${student.id}/edit`);
  }

  function openProfile(student: StudentRecord) {
    setDialogError("");
    setSuccessMessage("");
    setSelectedBatchId("");
    setFeeForm(emptyFeeForm);
    setDialog({ kind: "profile", student });
  }

  function openConversion() {
    setSelectedInquiryId(unconvertedInquiries[0]?.id ?? "");
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "convert" });
  }

  function openDialog(nextDialog: StudentDialog) {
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
    const errors: Partial<Record<keyof StudentForm, string>> = {};
    const displayName = form.displayName.trim();
    const email = form.email.trim();

    if (!displayName) errors.displayName = "Enter the student name.";
    if (!email) {
      errors.email = "Enter an email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSaveStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || (dialog.kind !== "admit" && dialog.kind !== "edit")) return;
    if (!validateForm()) return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      const input = {
        ...form,
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        accountState: form.accountState,
      };

      if (dialog.kind === "admit") {
        service.students.create(input);
        setSuccessMessage("Student admitted.");
      } else {
        service.students.update(dialog.student.id, input);
        setSuccessMessage("Student profile updated.");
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
    if (!dialog) return;

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      if (dialog.kind === "delete") {
        service.students.delete(dialog.student.id);
        setSuccessMessage("Student deleted.");
      } else if (dialog.kind === "convert") {
        if (!selectedInquiryId) {
          setDialogError("Select an inquiry to convert.");
          return;
        }
        service.inquiries.convertToStudent(selectedInquiryId);
        setSuccessMessage("Inquiry converted to a student.");
      } else if (dialog.kind === "remove-enrollment") {
        service.enrollments.delete(dialog.enrollment.id);
        setSuccessMessage("Student removed from the batch.");
      } else if (dialog.kind === "record-payment") {
        service.fees.confirmPayment(dialog.fee.id);
        reloadData();
        setDialog({ kind: "profile", student: dialog.student });
        setSuccessMessage("Payment confirmed. The receipt is now available.");
        return;
      } else {
        return;
      }

      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile") return;
    if (!selectedBatchId) {
      setDialogError("Select a batch to enroll this student.");
      return;
    }

    setIsSaving(true);
    setDialogError("");
    try {
      createBrowserAdminDataService().enrollments.create(
        dialog.student.id,
        selectedBatchId,
      );
      reloadData();
      setSelectedBatchId("");
      setSuccessMessage("Student enrolled in the batch.");
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleCreateFee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile") return;

    setIsSaving(true);
    setDialogError("");
    try {
      createBrowserAdminDataService().fees.create(dialog.student.id, {
        description: feeForm.description,
        amount: feeForm.amount,
      });
      reloadData();
      setFeeForm(emptyFeeForm);
      setSuccessMessage("Fee record added.");
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const activeCount = students.filter(
    (student) => student.accountState === "active",
  ).length;
  const invitedCount = students.filter(
    (student) => student.accountState === "invited",
  ).length;
  const enrolledCount = new Set(enrollments.map(({ studentId }) => studentId))
    .size;

  function batchLabel(batch: BatchRecord) {
    const course = courses.find(({ id }) => id === batch.courseId);
    return course ? `${batch.name} · ${course.name}` : batch.name;
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Admin management</p>
          <h1>Students</h1>
          <p className={styles.description}>
            Admit students, manage profiles, and organize batch enrollments.
          </p>
        </div>
        <div className={styles.headingActions}>
          <button
            className={styles.secondaryButton}
            disabled={unconvertedInquiries.length === 0}
            onClick={openConversion}
            title={
              unconvertedInquiries.length === 0
                ? "There are no unconverted inquiries."
                : undefined
            }
            type="button"
          >
            Convert inquiry
          </button>
          <button
            className={styles.primaryButton}
            onClick={openAdmission}
            type="button"
          >
            <span aria-hidden="true">+</span> Admit student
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

      <section aria-label="Student summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total students</span>
          <strong>{students.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Active</span>
          <strong>{activeCount}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Invited</span>
          <strong>{invitedCount}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Enrolled in a batch</span>
          <strong>{enrolledCount}</strong>
        </article>
      </section>

      <section aria-label="Student records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search students</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, phone, or ID"
              type="search"
              value={search}
            />
          </label>
          <label className={styles.selectField}>
            <span>Status</span>
            <select
              onChange={(event) =>
                setAccountFilter(event.target.value as AccountFilter)
              }
              value={accountFilter}
            >
              <option value="all">All Status</option>
              <option value="invited">Invited</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>
          <details className={styles.advancedFilters}>
            <summary>More filters</summary>
            <label className={styles.selectField}>
              <span>Enrollment</span>
              <select
                onChange={(event) =>
                  setEnrollmentFilter(event.target.value as EnrollmentFilter)
                }
                value={enrollmentFilter}
              >
                <option value="all">All students</option>
                <option value="enrolled">Enrolled</option>
                <option value="not-enrolled">Not enrolled</option>
              </select>
            </label>
          </details>
        </div>

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading students…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Student records could not be loaded from this browser.
          </p>
        ) : filteredStudents.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {students.length === 0
                ? "No students yet"
                : "No students match these filters"}
            </strong>
            <span>
              {students.length === 0
                ? "Admit a student or convert an inquiry to get started."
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
                    <th scope="col">Student ID</th>
                    <th scope="col">Contact</th>
                    <th scope="col">Status</th>
                    <th scope="col">Join date</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => {
                    const canDelete = canDeleteStudent(student.id);

                    return (
                      <tr key={student.id}>
                        <td>
                          <strong className={styles.studentName}>
                            {student.displayName}
                          </strong>
                          <span className={styles.studentEmail}>
                            {student.currentClass || "—"}
                          </span>
                        </td>
                        <td>{student.admissionNumber || "—"}</td>
                        <td>
                          <div>{student.phone || "—"}</div>
                          <span className={styles.studentEmail}>
                            {student.email || "—"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`${styles.stateBadge} ${
                              styles[`${student.accountState}Badge`]
                            }`}
                          >
                            {accountStateLabels[student.accountState]}
                          </span>
                        </td>
                        <td>
                          <time dateTime={student.joinDate || student.createdAt}>
                            {formatDate(student.joinDate || student.createdAt)}
                          </time>
                        </td>
                        <td>
                          <StudentActions
                            canDelete={canDelete}
                            onDelete={(record) =>
                              openDialog({ kind: "delete", student: record })
                            }
                            onEdit={openEdit}
                            onProfile={openProfile}
                            student={student}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div aria-label="Students" className={styles.mobileList}>
              {filteredStudents.map((student) => {
                const studentEnrollments =
                  enrollmentsByStudent.get(student.id) ?? [];
                const canDelete = canDeleteStudent(student.id);

                return (
                  <article className={styles.mobileCard} key={student.id}>
                    <div className={styles.mobileCardHeading}>
                      <div className={styles.studentDetails}>
                        <h2 className={styles.studentName}>
                          {student.displayName}
                        </h2>
                        <span className={styles.studentEmail}>
                          {student.admissionNumber || "No student ID"}
                          {" · "}
                          {student.phone || student.email || "No contact"}
                        </span>
                      </div>
                      <span
                        className={`${styles.stateBadge} ${
                          styles[`${student.accountState}Badge`]
                        }`}
                      >
                        {accountStateLabels[student.accountState]}
                      </span>
                    </div>
                    <span className={styles.mobileMeta}>
                      {studentEnrollments.length === 0
                        ? "No batch enrollments"
                        : studentEnrollments
                            .map((enrollment) => {
                              const batch = batches.find(
                                ({ id }) => id === enrollment.batchId,
                              );
                              return batch ? batchLabel(batch) : "";
                            })
                            .filter(Boolean)
                            .join(", ")}
                    </span>
                    <time
                      className={styles.mobileMeta}
                      dateTime={student.createdAt}
                    >
                      Joined {formatDate(student.joinDate || student.createdAt)}
                    </time>
                    <StudentActions
                      canDelete={canDelete}
                      onDelete={(record) =>
                        openDialog({ kind: "delete", student: record })
                      }
                      onEdit={openEdit}
                      onProfile={openProfile}
                      student={student}
                    />
                  </article>
                );
              })}
            </div>
          </>
        )}
        {!isLoading && !loadError && filteredStudents.length > 0 && (
          <p className={styles.resultCount}>
            Showing {filteredStudents.length} of {students.length} students
          </p>
        )}
      </section>

      <dialog
        aria-labelledby="student-dialog-title"
        className={
          dialog?.kind === "receipt"
            ? `${styles.dialog} ${styles.receiptDialog}`
            : styles.dialog
        }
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
                <p className={styles.eyebrow}>
                  {dialog.kind === "fee-student-picker"
                    ? "Fee collection"
                    : dialog.kind === "convert"
                      ? "Inquiry admission"
                      : dialog.kind === "receipt"
                        ? "Payment receipt"
                        : "Student record"}
                </p>
                <h2 id="student-dialog-title">
                  {dialog.kind === "fee-student-picker"
                    ? "Choose a student"
                    : dialog.kind === "admit"
                      ? "Admit student"
                      : dialog.kind === "edit"
                        ? "Edit student"
                        : dialog.kind === "profile"
                          ? "Student profile"
                          : dialog.kind === "convert"
                            ? "Convert inquiry"
                            : dialog.kind === "record-payment"
                              ? "Confirm payment"
                              : dialog.kind === "receipt"
                                ? "Payment receipt"
                                : dialog.kind === "remove-enrollment"
                                  ? "Remove enrollment"
                                  : "Delete student"}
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

            {dialog.kind === "fee-student-picker" && (
              <div className={styles.profileContent}>
                <p>Select the student whose existing fee records you want to manage.</p>
                {isLoading ? (
                  <p className={styles.inlineEmpty} role="status">
                    Loading students…
                  </p>
                ) : loadError ? (
                  <p className={styles.dialogError} role="alert">
                    {loadError}
                  </p>
                ) : filteredStudents.length ? (
                  <ul className={styles.enrollmentList}>
                    {filteredStudents.map((student) => (
                      <li className={styles.enrollmentItem} key={student.id}>
                        <span>
                          <strong>{student.displayName}</strong>
                          <small>
                            {student.admissionNumber || student.phone || "Student"}
                          </small>
                        </span>
                        <button
                          className={styles.textButton}
                          onClick={() => openProfile(student)}
                          type="button"
                        >
                          Open fees
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.inlineEmpty}>No students are available yet.</p>
                )}
                <div className={styles.dialogActions}>
                  <button
                    className={styles.secondaryButton}
                    onClick={closeDialog}
                    type="button"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {(dialog.kind === "admit" || dialog.kind === "edit") && (
              <form className={styles.form} onSubmit={handleSaveStudent} noValidate>
                <label className={styles.formField}>
                  <span>Student name</span>
                  <input
                    autoComplete="name"
                    autoFocus
                    aria-describedby={
                      formErrors.displayName ? "student-name-error" : undefined
                    }
                    aria-invalid={Boolean(formErrors.displayName)}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        displayName: event.target.value,
                      }))
                    }
                    value={form.displayName}
                  />
                  {formErrors.displayName && (
                    <small id="student-name-error" role="alert">
                      {formErrors.displayName}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Email address</span>
                  <input
                    autoComplete="email"
                    aria-describedby={
                      formErrors.email ? "student-email-error" : undefined
                    }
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
                    <small id="student-email-error" role="alert">
                      {formErrors.email}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Account state</span>
                  <select
                    onChange={(event) => {
                      const value = event.target.value;
                      if (
                        value === "invited" ||
                        value === "active" ||
                        value === "suspended"
                      ) {
                        setForm((current) => ({
                          ...current,
                          accountState: value,
                        }));
                      }
                    }}
                    value={form.accountState}
                  >
                    <option value="invited">Invited</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </label>
                {studentFields.map(({ key, label, type }) => (
                  <label className={styles.formField} key={key}>
                    <span>{label}</span>
                    <input
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          [key]: event.target.value,
                        }))
                      }
                      type={type ?? "text"}
                      value={form[key]}
                    />
                  </label>
                ))}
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
                      : dialog.kind === "admit"
                        ? "Admit student"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "profile" && (
              <div className={styles.profileContent}>
                {dialog.student.photoDataUrl && (
                  <img
                    alt={`${dialog.student.displayName} profile`}
                    className={styles.profilePhoto}
                    src={dialog.student.photoDataUrl}
                  />
                )}
                <dl className={styles.details}>
                  <div>
                    <dt>Name</dt>
                    <dd>{dialog.student.displayName}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{dialog.student.email}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{dialog.student.phone || "—"}</dd>
                  </div>
                  <div>
                    <dt>Date of birth</dt>
                    <dd>
                      {dialog.student.dateOfBirth
                        ? formatDate(dialog.student.dateOfBirth)
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Gender</dt>
                    <dd>{dialog.student.gender || "—"}</dd>
                  </div>
                  <div>
                    <dt>Blood group</dt>
                    <dd>{dialog.student.bloodGroup || "—"}</dd>
                  </div>
                  <div>
                    <dt>Address</dt>
                    <dd>{dialog.student.address || "—"}</dd>
                  </div>
                  <div>
                    <dt>School / class</dt>
                    <dd>
                      {[dialog.student.currentSchool, dialog.student.currentClass]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Education board</dt>
                    <dd>{dialog.student.educationBoard || "—"}</dd>
                  </div>
                  <div>
                    <dt>Join date</dt>
                    <dd>
                      {dialog.student.joinDate
                        ? formatDate(dialog.student.joinDate)
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Account state</dt>
                    <dd>{accountStateLabels[dialog.student.accountState]}</dd>
                  </div>
                  <div>
                    <dt>Admitted</dt>
                    <dd>{formatDate(dialog.student.createdAt)}</dd>
                  </div>
                </dl>

                <section aria-labelledby="student-guardians-heading">
                  <h3
                    className={styles.sectionTitle}
                    id="student-guardians-heading"
                  >
                    Guardians
                  </h3>
                  {dialog.student.guardians.length === 0 ? (
                    <p className={styles.inlineEmpty}>No guardian details added.</p>
                  ) : (
                    <ul className={styles.enrollmentList}>
                      {dialog.student.guardians.map((guardian) => (
                        <li className={styles.enrollmentItem} key={guardian.id}>
                          <span>
                            <strong>
                              {guardian.name}
                              {guardian.isPrimaryContact ? " · Primary contact" : ""}
                            </strong>
                            <small>
                              {[guardian.relation, guardian.phone, guardian.email]
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                            {guardian.canPickup && <small>Can pick up student</small>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section aria-labelledby="linked-inquiries-heading">
                  <h3
                    className={styles.sectionTitle}
                    id="linked-inquiries-heading"
                  >
                    Linked inquiry
                  </h3>
                  {profileInquiries.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      No inquiry is linked to this student.
                    </p>
                  ) : (
                    <ul className={styles.enrollmentList}>
                      {profileInquiries.map((inquiry) => (
                        <li className={styles.enrollmentItem} key={inquiry.id}>
                          <span>
                            <strong>{inquiry.contactName}</strong>
                            <small>
                              {inquiry.email} · received{" "}
                              {formatDate(inquiry.createdAt)}
                            </small>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section aria-labelledby="fees-heading">
                  <h3 className={styles.sectionTitle} id="fees-heading">
                    Fees &amp; receipts
                  </h3>
                  {profileFees.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      No fee records for this student.
                    </p>
                  ) : (
                    <ul className={styles.enrollmentList}>
                      {profileFees.map((fee) => (
                        <li className={styles.enrollmentItem} key={fee.id}>
                          <span>
                            <strong>{fee.description}</strong>
                            <small>
                              Amount ₹{fee.amount} · Added{" "}
                              {formatDate(fee.createdAt)}
                              {fee.paidAt
                                ? ` · Paid ${formatDate(fee.paidAt)}`
                                : ""}
                            </small>
                            <span
                              className={`${styles.feeStatus} ${
                                fee.status === "paid"
                                  ? styles.paidFee
                                  : styles.unpaidFee
                              }`}
                            >
                              {fee.status === "paid" ? "Paid" : "Unpaid"}
                            </span>
                          </span>
                          {fee.status === "paid" ? (
                            <button
                              className={styles.textButton}
                              onClick={() =>
                                setDialog({
                                  kind: "receipt",
                                  student: dialog.student,
                                  fee,
                                })
                              }
                              type="button"
                            >
                              View receipt
                            </button>
                          ) : (
                            <button
                              className={styles.textButton}
                              disabled={isSaving}
                              onClick={() =>
                                openDialog({
                                  kind: "record-payment",
                                  student: dialog.student,
                                  fee,
                                })
                              }
                              type="button"
                            >
                              Confirm payment
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  <form className={styles.feeForm} onSubmit={handleCreateFee}>
                    <label className={styles.formField}>
                      <span>Fee description</span>
                      <input
                        onChange={(event) =>
                          setFeeForm((current) => ({
                            ...current,
                            description: event.target.value,
                          }))
                        }
                        value={feeForm.description}
                      />
                    </label>
                    <label className={styles.formField}>
                      <span>Exact amount (INR)</span>
                      <input
                        onChange={(event) =>
                          setFeeForm((current) => ({
                            ...current,
                            amount: event.target.value,
                          }))
                        }
                        placeholder="e.g. 1250.00"
                        step="any"
                        type="number"
                        value={feeForm.amount}
                      />
                    </label>
                    <button
                      className={styles.primaryButton}
                      disabled={isSaving}
                      type="submit"
                    >
                      Add fee
                    </button>
                  </form>
                </section>

                <section aria-labelledby="enrollments-heading">
                  <h3 id="enrollments-heading" className={styles.sectionTitle}>
                    Batch enrollments
                  </h3>
                  {profileEnrollments.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      This student is not enrolled in a batch.
                    </p>
                  ) : (
                    <ul className={styles.enrollmentList}>
                      {profileEnrollments.map((enrollment) => {
                        const batch = batches.find(
                          ({ id }) => id === enrollment.batchId,
                        );
                        return (
                          <li className={styles.enrollmentItem} key={enrollment.id}>
                            <span>
                              <strong>
                                {batch ? batchLabel(batch) : "Batch"}
                              </strong>
                              <small>
                                Enrolled {formatDate(enrollment.createdAt)}
                              </small>
                            </span>
                            <button
                              className={styles.dangerTextButton}
                              disabled={isSaving}
                              onClick={() =>
                                openDialog({
                                  kind: "remove-enrollment",
                                  student: dialog.student,
                                  enrollment,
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

                  {availableBatches.length > 0 ? (
                    <form
                      className={styles.enrollmentForm}
                      onSubmit={handleEnrollment}
                    >
                      <label className={styles.formField}>
                        <span>Enroll in a batch</span>
                        <select
                          onChange={(event) =>
                            setSelectedBatchId(event.target.value)
                          }
                          value={selectedBatchId}
                        >
                          <option value="">Select a batch</option>
                          {availableBatches.map((batch) => (
                            <option key={batch.id} value={batch.id}>
                              {batchLabel(batch)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className={styles.primaryButton}
                        disabled={isSaving || !selectedBatchId}
                        type="submit"
                      >
                        Enroll
                      </button>
                    </form>
                  ) : (
                    <p className={styles.inlineEmpty}>
                      {batches.length === 0
                        ? "No batches are available yet."
                        : "This student is enrolled in every available batch."}
                    </p>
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
                    onClick={() => openEdit(dialog.student)}
                    type="button"
                  >
                    Edit profile
                  </button>
                </div>
              </div>
            )}

            {dialog.kind === "record-payment" && (
              <div className={styles.confirmContent}>
                <p>
                  Confirm that payment of ₹{dialog.fee.amount} for{" "}
                  {dialog.fee.description} has been received from{" "}
                  {dialog.student.displayName}. This records the payment
                  locally; no payment gateway is used.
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
                    {isSaving ? "Recording…" : "Confirm payment"}
                  </button>
                </div>
              </div>
            )}

            {dialog.kind === "receipt" && (
              <div className={styles.receiptContent}>
                {dialog.fee.status === "paid" && dialog.fee.paidAt ? (
                  <>
                    <p className={styles.receiptHeading}>Payment receipt</p>
                    <dl className={styles.details}>
                      <div>
                        <dt>Student</dt>
                        <dd>{dialog.student.displayName}</dd>
                      </div>
                      <div>
                        <dt>Fee</dt>
                        <dd>{dialog.fee.description}</dd>
                      </div>
                      <div>
                        <dt>Amount</dt>
                        <dd>₹{dialog.fee.amount}</dd>
                      </div>
                      <div>
                        <dt>Receipt reference</dt>
                        <dd>{dialog.fee.id}</dd>
                      </div>
                      <div>
                        <dt>Status</dt>
                        <dd>Paid</dd>
                      </div>
                      <div>
                        <dt>Payment confirmed</dt>
                        <dd>{formatDate(dialog.fee.paidAt)}</dd>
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
                        className={`${styles.primaryButton} ${styles.receiptPrintButton}`}
                        onClick={() => window.print()}
                        type="button"
                      >
                        Print receipt
                      </button>
                    </div>
                  </>
                ) : (
                  <p className={styles.dialogError} role="alert">
                    A receipt is available only after payment is confirmed.
                  </p>
                )}
              </div>
            )}

            {dialog.kind === "convert" && (
              <div className={styles.confirmContent}>
                {unconvertedInquiries.length > 0 ? (
                  <>
                    <label className={styles.formField}>
                      <span>Select an unconverted inquiry</span>
                      <select
                        autoFocus
                        onChange={(event) =>
                          setSelectedInquiryId(event.target.value)
                        }
                        value={selectedInquiryId}
                      >
                        <option value="">Select an inquiry</option>
                        {unconvertedInquiries.map((inquiry) => (
                          <option key={inquiry.id} value={inquiry.id}>
                            {inquiry.contactName} — {inquiry.email}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p>
                      Conversion creates an invited student profile using the
                      inquiry&apos;s name and email. The shared service prevents
                      duplicate conversion.
                    </p>
                  </>
                ) : (
                  <p>There are no unconverted inquiries.</p>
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
                    disabled={isSaving || !selectedInquiryId}
                    onClick={handleConfirm}
                    type="button"
                  >
                    {isSaving ? "Converting…" : "Convert to student"}
                  </button>
                </div>
              </div>
            )}

            {(dialog.kind === "delete" ||
              dialog.kind === "remove-enrollment") && (
              <div className={styles.confirmContent}>
                <p>
                  {dialog.kind === "delete"
                    ? `Delete the student profile for ${dialog.student.displayName}?`
                    : `Remove ${dialog.student.displayName} from ${
                        batches.find(
                          ({ id }) => id === dialog.enrollment.batchId,
                        )?.name ?? "this batch"
                      }?`}
                </p>
                {dialog.kind === "delete" && (
                  <p className={styles.note}>
                    Students with batch enrollments, fee records, attendance
                    history, or linked inquiries cannot be deleted. Remove
                    enrollments here or delete the inquiry from Inquiries
                    first. Attendance history is retained.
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
                    disabled={isSaving}
                    onClick={handleConfirm}
                    type="button"
                  >
                    {isSaving
                      ? "Working…"
                      : dialog.kind === "delete"
                        ? "Delete student"
                        : "Remove enrollment"}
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
