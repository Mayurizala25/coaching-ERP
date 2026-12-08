"use client";

import {
  AdminDataError,
  createPasswordVerifier,
  type AccountState,
  type BatchRecord,
  normalizeLocalUserId,
  removeTeacherPasswordVerifier,
  saveTeacherPasswordVerifier,
  type TeacherBatchAssignment,
  type TeacherRecord,
  validateLocalPassword,
} from "@coaching-erp/shared";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import { createBrowserCredentialStorage } from "../../lib/local-auth";
import {
  PROFILE_PHOTO_SIZE_LIMIT,
  readProfilePhoto,
} from "../../lib/profile-photo";
import styles from "./admin-teachers.module.css";

type TeacherForm = Pick<
  TeacherRecord,
  | "displayName"
  | "email"
  | "accountState"
  | "phone"
  | "employeeId"
  | "employmentType"
  | "joiningDate"
  | "specialization"
  | "biography"
  | "photoDataUrl"
>;
type TeacherTextField = Exclude<
  keyof TeacherForm,
  "displayName" | "email" | "accountState"
>;

type AccountFilter = "all" | AccountState;
type AssignmentFilter = "all" | "assigned" | "unassigned";

type TeacherDialog =
  | { kind: "add" }
  | { kind: "profile"; teacher: TeacherRecord }
  | { kind: "edit"; teacher: TeacherRecord }
  | { kind: "delete"; teacher: TeacherRecord }
  | {
      kind: "remove-assignment";
      teacher: TeacherRecord;
      assignment: TeacherBatchAssignment;
    };

const emptyForm: TeacherForm = {
  displayName: "",
  email: "",
  accountState: "invited",
  phone: "",
  employeeId: "",
  employmentType: "",
  joiningDate: "",
  specialization: "",
  biography: "",
  photoDataUrl: "",
};
const teacherFields: Array<{ key: TeacherTextField; label: string; type?: string }> = [
  { key: "employeeId", label: "Employee ID" },
  { key: "phone", label: "Phone number", type: "tel" },
  { key: "employmentType", label: "Employment type" },
  { key: "joiningDate", label: "Joining date", type: "date" },
  { key: "specialization", label: "Specialization" },
  { key: "biography", label: "Biography" },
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
  return "The teacher record could not be saved. Please try again.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function TeacherActions({
  teacher,
  canDelete,
  onProfile,
  onEdit,
  onDelete,
}: {
  teacher: TeacherRecord;
  canDelete: boolean;
  onProfile: (teacher: TeacherRecord) => void;
  onEdit: (teacher: TeacherRecord) => void;
  onDelete: (teacher: TeacherRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${teacher.displayName} profile`}
        className={styles.textButton}
        onClick={() => onProfile(teacher)}
        type="button"
      >
        Profile
      </button>
      <button
        aria-label={`Edit ${teacher.displayName}`}
        className={styles.textButton}
        onClick={() => onEdit(teacher)}
        type="button"
      >
        Edit
      </button>
      <button
        aria-label={`Delete ${teacher.displayName}`}
        className={styles.dangerTextButton}
        disabled={!canDelete}
        onClick={() => onDelete(teacher)}
        title={
          canDelete
            ? undefined
            : "Remove batch assignments before deleting this teacher."
        }
        type="button"
      >
        Delete
      </button>
    </div>
  );
}

export default function AdminTeachers() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<
    ReturnType<ReturnType<typeof createBrowserAdminDataService>["courses"]["list"]>
  >([]);
  const [assignments, setAssignments] = useState<TeacherBatchAssignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState<AccountFilter>("all");
  const [employmentFilter, setEmploymentFilter] = useState("all");
  const [assignmentFilter, setAssignmentFilter] =
    useState<AssignmentFilter>("all");
  const [dialog, setDialog] = useState<TeacherDialog | null>(null);
  const [form, setForm] = useState<TeacherForm>(emptyForm);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof TeacherForm, string>>
  >({});
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isReadingPhoto, setIsReadingPhoto] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  function reloadData() {
    const service = createBrowserAdminDataService();
    setTeachers(service.teachers.list());
    setBatches(service.batches.list());
    setCourses(service.courses.list());
    setAssignments(service.teacherBatchAssignments.list());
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
  const assignmentsByTeacher = new Map<string, TeacherBatchAssignment[]>();
  for (const assignment of assignments) {
    const current = assignmentsByTeacher.get(assignment.teacherId) ?? [];
    current.push(assignment);
    assignmentsByTeacher.set(assignment.teacherId, current);
  }
  const filteredTeachers = teachers
    .filter((teacher) => {
      const teacherAssignments = assignmentsByTeacher.get(teacher.id) ?? [];
      const matchesSearch =
        !searchTerm ||
        teacher.displayName.toLocaleLowerCase().includes(searchTerm) ||
        teacher.email.toLocaleLowerCase().includes(searchTerm) ||
        teacher.phone.toLocaleLowerCase().includes(searchTerm) ||
        teacher.employeeId.toLocaleLowerCase().includes(searchTerm);
      const matchesAccount =
        accountFilter === "all" || teacher.accountState === accountFilter;
      const matchesEmployment =
        employmentFilter === "all" ||
        teacher.employmentType === employmentFilter;
      const matchesAssignment =
        assignmentFilter === "all" ||
        (assignmentFilter === "assigned" && teacherAssignments.length > 0) ||
        (assignmentFilter === "unassigned" && teacherAssignments.length === 0);

      return (
        matchesSearch &&
        matchesAccount &&
        matchesEmployment &&
        matchesAssignment
      );
    })
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );

  const profileAssignments =
    dialog?.kind === "profile"
      ? assignments.filter(
          (assignment) => assignment.teacherId === dialog.teacher.id,
        )
      : [];
  const availableBatches =
    dialog?.kind === "profile"
      ? batches.filter(
          (batch) =>
            !profileAssignments.some(
              (assignment) => assignment.batchId === batch.id,
            ),
        )
      : [];
  const canDeleteTeacher = (teacherId: string) =>
    !assignments.some((assignment) => assignment.teacherId === teacherId);

  function batchLabel(batch: BatchRecord) {
    const course = courses.find(({ id }) => id === batch.courseId);
    return course ? `${batch.name} · ${course.name}` : batch.name;
  }

  function openAdd() {
    router.push("/admin/teachers/new");
  }

  function openEdit(teacher: TeacherRecord) {
    setForm({
      ...emptyForm,
      displayName: teacher.displayName,
      email: teacher.email,
      accountState: teacher.accountState,
      phone: teacher.phone,
      employeeId: teacher.employeeId,
      employmentType: teacher.employmentType,
      joiningDate: teacher.joiningDate,
      specialization: teacher.specialization,
      biography: teacher.biography,
      photoDataUrl: teacher.photoDataUrl,
    });
    setFormErrors({});
    setDialogError("");
    setSuccessMessage("");
    setPassword("");
    setConfirmPassword("");
    setDialog({ kind: "edit", teacher });
  }

  function openProfile(teacher: TeacherRecord) {
    setSelectedBatchId("");
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "profile", teacher });
  }

  function openDialog(nextDialog: TeacherDialog) {
    setDialogError("");
    setSuccessMessage("");
    setDialog(nextDialog);
  }

  function closeDialog() {
    if (isSaving || isReadingPhoto) return;
    setDialog(null);
    setDialogError("");
    setFormErrors({});
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setDialogError("");
    setIsReadingPhoto(true);
    try {
      const photoDataUrl = await readProfilePhoto(file);
      setForm((current) => ({ ...current, photoDataUrl }));
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsReadingPhoto(false);
    }
  }

  function validateForm() {
    const errors: Partial<Record<keyof TeacherForm, string>> = {};
    const displayName = form.displayName.trim();
    const email = form.email.trim();

    if (!displayName) errors.displayName = "Enter the teacher name.";
    if (!email) {
      errors.email = "Enter an email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || (dialog.kind !== "add" && dialog.kind !== "edit")) return;
    if (!validateForm()) return;
    if (dialog.kind === "add" && !password) {
      setDialogError("Set an initial password for this Teacher.");
      return;
    }
    if (password) {
      const passwordError = validateLocalPassword(password);
      if (passwordError) {
        setDialogError(passwordError);
        return;
      }
      if (password !== confirmPassword) {
        setDialogError("Passwords do not match.");
        return;
      }
    }
    if (
      dialog.kind === "edit" &&
      normalizeLocalUserId(form.email) !==
        normalizeLocalUserId(dialog.teacher.email) &&
      !password
    ) {
      setDialogError("Set a new password when changing the Teacher email.");
      return;
    }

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
      const verifier = password ? await createPasswordVerifier(password) : null;
      const previousTeacher = dialog.kind === "edit" ? dialog.teacher : null;
      const teacher = previousTeacher
        ? service.teachers.update(previousTeacher.id, input)
        : service.teachers.create(input);
      try {
        if (verifier) {
          await saveTeacherPasswordVerifier(
            createBrowserCredentialStorage(),
            service,
            teacher.id,
            verifier,
          );
        }
      } catch (error) {
        if (previousTeacher) {
          service.teachers.update(previousTeacher.id, previousTeacher);
        } else {
          service.teachers.delete(teacher.id);
        }
        throw error;
      }

      reloadData();
      setDialog(null);
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile") return;
    if (!selectedBatchId) {
      setDialogError("Select a batch to assign to this teacher.");
      return;
    }

    setIsSaving(true);
    setDialogError("");
    try {
      createBrowserAdminDataService().teacherBatchAssignments.assign(
        dialog.teacher.id,
        selectedBatchId,
      );
      reloadData();
      setSelectedBatchId("");
      setSuccessMessage("Batch assigned to the teacher.");
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirm() {
    if (!dialog || (dialog.kind !== "delete" && dialog.kind !== "remove-assignment")) {
      return;
    }

    setIsSaving(true);
    setDialogError("");
    try {
      const service = createBrowserAdminDataService();
      if (dialog.kind === "delete") {
        service.teachers.delete(dialog.teacher.id);
        reloadData();
        try {
          await removeTeacherPasswordVerifier(
            createBrowserCredentialStorage(),
            dialog.teacher.id,
          );
        } catch (error) {
          setDialog(null);
          setSuccessMessage(
            `Teacher deleted, but its local credential could not be cleared: ${getErrorMessage(error)}`,
          );
          return;
        }
        setSuccessMessage("Teacher deleted.");
      } else {
        service.teacherBatchAssignments.remove(
          dialog.assignment.teacherId,
          dialog.assignment.batchId,
        );
        setSuccessMessage("Batch assignment removed.");
      }

      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const activeCount = teachers.filter(
    (teacher) => teacher.accountState === "active",
  ).length;
  const invitedCount = teachers.filter(
    (teacher) => teacher.accountState === "invited",
  ).length;
  const assignedCount = new Set(assignments.map(({ teacherId }) => teacherId))
    .size;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Admin management</p>
          <h1>Teachers</h1>
          <p className={styles.description}>
            Manage teacher profiles and their assigned batches.
          </p>
        </div>
        <button className={styles.primaryButton} onClick={openAdd} type="button">
          <span aria-hidden="true">+</span> Add teacher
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

      <section aria-label="Teacher summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total teachers</span>
          <strong>{teachers.length}</strong>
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
          <span>Assigned to a batch</span>
          <strong>{assignedCount}</strong>
        </article>
      </section>

      <section aria-label="Teacher records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search teachers</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email, or employee ID"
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
          <label className={styles.selectField}>
            <span>Type</span>
            <select
              onChange={(event) => setEmploymentFilter(event.target.value)}
              value={employmentFilter}
            >
              <option value="all">All Types</option>
              {[...new Set(teachers.map(({ employmentType }) => employmentType).filter(Boolean))]
                .sort()
                .map((employmentType) => (
                  <option key={employmentType} value={employmentType}>
                    {employmentType}
                  </option>
                ))}
            </select>
          </label>
          <details className={styles.advancedFilters}>
            <summary>More filters</summary>
            <label className={styles.selectField}>
              <span>Batch assignment</span>
              <select
                onChange={(event) =>
                  setAssignmentFilter(event.target.value as AssignmentFilter)
                }
                value={assignmentFilter}
              >
                <option value="all">All teachers</option>
                <option value="assigned">Assigned</option>
                <option value="unassigned">Unassigned</option>
              </select>
            </label>
          </details>
        </div>

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading teachers…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Teacher records could not be loaded from this browser.
          </p>
        ) : filteredTeachers.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {teachers.length === 0
                ? "No teachers yet"
                : "No teachers match these filters"}
            </strong>
            <span>
              {teachers.length === 0
                ? "Add a teacher to start managing batch assignments."
                : "Try a different search or filter."}
            </span>
          </div>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Teacher</th>
                    <th scope="col">Employee ID</th>
                    <th scope="col">Type</th>
                    <th scope="col">Status</th>
                    <th scope="col">Subjects</th>
                    <th scope="col">Joined</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.map((teacher) => {
                    return (
                      <tr key={teacher.id}>
                        <td>
                          <strong className={styles.teacherName}>
                            {teacher.displayName}
                          </strong>
                          <span className={styles.teacherEmail}>
                            {teacher.phone || teacher.email}
                          </span>
                        </td>
                        <td>{teacher.employeeId || "—"}</td>
                        <td>{teacher.employmentType || "—"}</td>
                        <td>
                          <span
                            className={`${styles.stateBadge} ${
                              styles[`${teacher.accountState}Badge`]
                            }`}
                          >
                            {accountStateLabels[teacher.accountState]}
                          </span>
                        </td>
                        <td>{teacher.specialization || "—"}</td>
                        <td>
                          <time dateTime={teacher.joiningDate || teacher.createdAt}>
                            {formatDate(teacher.joiningDate || teacher.createdAt)}
                          </time>
                        </td>
                        <td>
                          <TeacherActions
                            canDelete={canDeleteTeacher(teacher.id)}
                            onDelete={(record) =>
                              openDialog({ kind: "delete", teacher: record })
                            }
                            onEdit={openEdit}
                            onProfile={openProfile}
                            teacher={teacher}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div aria-label="Teachers" className={styles.mobileList}>
              {filteredTeachers.map((teacher) => {
                const teacherAssignments =
                  assignmentsByTeacher.get(teacher.id) ?? [];
                const assignedBatchNames = teacherAssignments
                  .map((assignment) =>
                    batches.find(({ id }) => id === assignment.batchId),
                  )
                  .filter((batch): batch is BatchRecord => Boolean(batch))
                  .map(batchLabel);

                return (
                  <article className={styles.mobileCard} key={teacher.id}>
                    <div className={styles.mobileCardHeading}>
                      <div className={styles.teacherDetails}>
                        <h2 className={styles.teacherName}>
                          {teacher.displayName}
                        </h2>
                        <span className={styles.teacherEmail}>
                          {teacher.employeeId || "No employee ID"}
                          {" · "}
                          {teacher.employmentType || "No type"}
                        </span>
                      </div>
                      <span
                        className={`${styles.stateBadge} ${
                          styles[`${teacher.accountState}Badge`]
                        }`}
                      >
                        {accountStateLabels[teacher.accountState]}
                      </span>
                    </div>
                    <span className={styles.mobileMeta}>
                      {assignedBatchNames.length > 0
                        ? assignedBatchNames.join(", ")
                        : "No batch assignments"}
                    </span>
                    <time
                      className={styles.mobileMeta}
                      dateTime={teacher.createdAt}
                    >
                      Joined {formatDate(teacher.joiningDate || teacher.createdAt)}
                    </time>
                    <TeacherActions
                      canDelete={canDeleteTeacher(teacher.id)}
                      onDelete={(record) =>
                        openDialog({ kind: "delete", teacher: record })
                      }
                      onEdit={openEdit}
                      onProfile={openProfile}
                      teacher={teacher}
                    />
                  </article>
                );
              })}
            </div>
          </>
        )}
        {!isLoading && !loadError && filteredTeachers.length > 0 && (
          <p className={styles.resultCount}>
            Showing {filteredTeachers.length} of {teachers.length} teachers
          </p>
        )}
      </section>

      <dialog
        aria-labelledby="teacher-dialog-title"
        className={styles.dialog}
        onCancel={(event) => {
          if (isSaving || isReadingPhoto) {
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
                <p className={styles.eyebrow}>Teacher record</p>
                <h2 id="teacher-dialog-title">
                  {dialog.kind === "add"
                    ? "Add teacher"
                    : dialog.kind === "edit"
                      ? "Edit teacher"
                      : dialog.kind === "profile"
                        ? "Teacher profile"
                        : dialog.kind === "remove-assignment"
                          ? "Remove batch assignment"
                          : "Delete teacher"}
                </h2>
              </div>
              <button
                aria-label="Close dialog"
                className={styles.closeButton}
                disabled={isSaving || isReadingPhoto}
                onClick={closeDialog}
                type="button"
              >
                ×
              </button>
            </div>

            {(dialog.kind === "add" || dialog.kind === "edit") && (
              <form className={styles.form} onSubmit={handleSave} noValidate>
                <label className={styles.formField}>
                  <span>Teacher name</span>
                  <input
                    autoComplete="name"
                    autoFocus
                    aria-describedby={
                      formErrors.displayName ? "teacher-name-error" : undefined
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
                    <small id="teacher-name-error" role="alert">
                      {formErrors.displayName}
                    </small>
                  )}
                </label>
                <h3 className={styles.formSectionHeading}>Login Access</h3>
                <label className={styles.formField}>
                  <span>Email address</span>
                  <input
                    autoComplete="email"
                    aria-describedby={
                      formErrors.email ? "teacher-email-error" : undefined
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
                    <small id="teacher-email-error" role="alert">
                      {formErrors.email}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>
                    {dialog.kind === "add"
                      ? "Initial password"
                      : "New password (optional)"}
                  </span>
                  <input
                    autoComplete="new-password"
                    onChange={(event) => setPassword(event.target.value)}
                    type="password"
                    value={password}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Confirm password</span>
                  <input
                    autoComplete="new-password"
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    type="password"
                    value={confirmPassword}
                  />
                </label>
                <p className={styles.formHint}>
                  Teachers sign in with their email. Passwords require 12–128
                  characters and are stored only as salted PBKDF2 verifiers.
                </p>
                <div className={styles.photoField}>
                  <label className={styles.formField}>
                    <span>Teacher photo</span>
                    <input
                      accept="image/jpeg,image/png,image/webp"
                      aria-label="Profile photo"
                      onChange={handlePhotoChange}
                      type="file"
                    />
                  </label>
                  <small>
                    JPG, PNG, or WebP, up to{" "}
                    {PROFILE_PHOTO_SIZE_LIMIT / (1024 * 1024)} MB.
                  </small>
                  {isReadingPhoto && (
                    <small role="status">Reading image…</small>
                  )}
                  {form.photoDataUrl && (
                    <div className={styles.photoPreviewRow}>
                      <img
                        alt="Teacher photo preview"
                        className={styles.photoPreview}
                        src={form.photoDataUrl}
                      />
                      <button
                        className={styles.secondaryButton}
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            photoDataUrl: "",
                          }))
                        }
                        type="button"
                      >
                        Remove photo
                      </button>
                    </div>
                  )}
                </div>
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
                {teacherFields.map(({ key, label, type }) => (
                  <label className={styles.formField} key={key}>
                    <span>{label}</span>
                    {key === "biography" ? (
                      <textarea
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            [key]: event.target.value,
                          }))
                        }
                        rows={3}
                        value={form[key]}
                      />
                    ) : (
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
                    )}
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
                    disabled={isSaving || isReadingPhoto}
                    type="submit"
                  >
                    {isReadingPhoto
                      ? "Reading photo…"
                      : isSaving
                      ? "Saving…"
                      : dialog.kind === "add"
                        ? "Add teacher"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "profile" && (
              <div className={styles.profileContent}>
                {dialog.teacher.photoDataUrl && (
                  <img
                    alt={`${dialog.teacher.displayName} profile`}
                    className={styles.profilePhoto}
                    src={dialog.teacher.photoDataUrl}
                  />
                )}
                <dl className={styles.details}>
                  <div>
                    <dt>Name</dt>
                    <dd>{dialog.teacher.displayName}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{dialog.teacher.email}</dd>
                  </div>
                  <div>
                    <dt>Account state</dt>
                    <dd>{accountStateLabels[dialog.teacher.accountState]}</dd>
                  </div>
                  <div>
                    <dt>Added</dt>
                    <dd>{formatDate(dialog.teacher.createdAt)}</dd>
                  </div>
                </dl>

                <section aria-labelledby="assignments-heading">
                  <h3 className={styles.sectionTitle} id="assignments-heading">
                    Assigned batches
                  </h3>
                  {profileAssignments.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      This teacher has no batch assignments.
                    </p>
                  ) : (
                    <ul className={styles.assignmentList}>
                      {profileAssignments.map((assignment) => {
                        const batch = batches.find(
                          ({ id }) => id === assignment.batchId,
                        );
                        return (
                          <li
                            className={styles.assignmentItem}
                            key={`${assignment.teacherId}-${assignment.batchId}`}
                          >
                            <span>
                              <strong>
                                {batch ? batchLabel(batch) : "Batch"}
                              </strong>
                              <small>
                                Assigned {formatDate(assignment.createdAt)}
                              </small>
                            </span>
                            <button
                              className={styles.dangerTextButton}
                              disabled={isSaving}
                              onClick={() =>
                                openDialog({
                                  kind: "remove-assignment",
                                  teacher: dialog.teacher,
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

                  {availableBatches.length > 0 ? (
                    <form
                      className={styles.assignmentForm}
                      onSubmit={handleAssignment}
                    >
                      <label className={styles.formField}>
                        <span>Assign a batch</span>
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
                        Assign
                      </button>
                    </form>
                  ) : (
                    <p className={styles.inlineEmpty}>
                      {batches.length === 0
                        ? "No batches are available yet."
                        : "This teacher is assigned to every available batch."}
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
                    onClick={() => openEdit(dialog.teacher)}
                    type="button"
                  >
                    Edit profile
                  </button>
                </div>
              </div>
            )}

            {(dialog.kind === "delete" ||
              dialog.kind === "remove-assignment") && (
              <div className={styles.confirmContent}>
                <p>
                  {dialog.kind === "delete"
                    ? `Delete the teacher profile for ${dialog.teacher.displayName}?`
                    : `Remove the batch assignment for ${
                        batches.find(
                          ({ id }) => id === dialog.assignment.batchId,
                        )?.name ?? "this batch"
                      } from ${dialog.teacher.displayName}?`}
                </p>
                {dialog.kind === "delete" && (
                  <p className={styles.note}>
                    Teachers with batch assignments cannot be deleted. Remove
                    assignments from this profile first.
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
                        ? "Delete teacher"
                        : "Remove assignment"}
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
