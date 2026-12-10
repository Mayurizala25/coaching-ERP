"use client";

import {
  AdminDataError,
  createPasswordVerifier,
  type AccountState,
  type BatchRecord,
  normalizeLocalUserId,
  saveTeacherPasswordVerifier,
  type TeacherBatchAssignment,
  type TeacherRecord,
  type AttendanceSession,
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
  emptyTeacherAdminRecord,
  readTeacherAdminData,
  writeTeacherAdminData,
  type TeacherAdminData,
} from "../../lib/teacher-management";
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
  onProfile,
  onEdit,
}: {
  teacher: TeacherRecord;
  onProfile: (teacher: TeacherRecord) => void;
  onEdit: (teacher: TeacherRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${teacher.displayName} details`}
        className={styles.textButton}
        onClick={() => onProfile(teacher)}
        type="button"
      >
        Details
      </button>
      <button
        aria-label={`Edit ${teacher.displayName}`}
        className={styles.textButton}
        onClick={() => onEdit(teacher)}
        type="button"
      >
        Edit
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
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [teacherAdminData, setTeacherAdminData] = useState<TeacherAdminData>({});
  const [payrollAmount, setPayrollAmount] = useState("");
  const [salaryDraft, setSalaryDraft] = useState("");
  const [payrollType, setPayrollType] = useState<"salary" | "advance">("salary");
  const [payrollMethod, setPayrollMethod] = useState<"cash" | "upi" | "bank-transfer">("upi");
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendanceStatus, setAttendanceStatus] = useState<"present" | "absent" | "leave">("present");
  const [scheduleBatchId, setScheduleBatchId] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleStart, setScheduleStart] = useState("");
  const [scheduleEnd, setScheduleEnd] = useState("");
  const [scheduleTopic, setScheduleTopic] = useState("");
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
    setSessions(service.attendanceSessions.list());
  }

  useEffect(() => {
    try {
      reloadData();
      setTeacherAdminData(readTeacherAdminData());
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
  const profileAdminRecord = dialog?.kind === "profile"
    ? teacherAdminData[dialog.teacher.id] ?? emptyTeacherAdminRecord()
    : emptyTeacherAdminRecord();
  const profileMonth = new Date().toISOString().slice(0, 7);
  const profileSalaryPaid = profileAdminRecord.payments
    .filter((payment) => payment.type === "salary" && payment.month === profileMonth)
    .reduce((total, payment) => total + payment.amount, 0);
  const profileAdvances = profileAdminRecord.payments
    .filter((payment) => payment.type === "advance")
    .reduce((total, payment) => total + payment.amount, 0);
  const profileTimetable = sessions
    .filter((session) => profileAssignments.some(({ batchId }) => batchId === session.batchId))
    .sort((left, right) => `${left.date} ${left.startTime}`.localeCompare(`${right.date} ${right.startTime}`));
  const availableBatches =
    dialog?.kind === "profile"
      ? batches.filter(
          (batch) =>
            !profileAssignments.some(
              (assignment) => assignment.batchId === batch.id,
            ),
        )
      : [];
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
      setSuccessMessage("Batch assignment removed.");

      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function updateTeacherAdminRecord(teacherId: string, update: (current: ReturnType<typeof emptyTeacherAdminRecord>) => ReturnType<typeof emptyTeacherAdminRecord>) {
    const next = { ...teacherAdminData, [teacherId]: update(teacherAdminData[teacherId] ?? emptyTeacherAdminRecord()) };
    try {
      writeTeacherAdminData(next);
      setTeacherAdminData(next);
      setDialogError("");
      setSuccessMessage("Teacher management record saved on this device.");
    } catch {
      setDialogError("Could not save locally. Check browser storage and try again.");
    }
  }

  function savePayroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile") return;
    const amount = Number(payrollAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(profileAdminRecord.monthlySalary) || profileAdminRecord.monthlySalary < 0) {
      setDialogError("Enter a valid salary or payment amount.");
      return;
    }
    if (payrollType === "salary" && amount > Math.max(0, profileAdminRecord.monthlySalary - profileSalaryPaid)) {
      setDialogError("Salary payment cannot exceed the pending amount for this month.");
      return;
    }
    updateTeacherAdminRecord(dialog.teacher.id, (current) => ({
      ...current,
      payments: [...current.payments, { id: crypto.randomUUID(), amount, type: payrollType, method: payrollMethod, date: new Date().toISOString(), month: profileMonth }],
    }));
    setPayrollAmount("");
  }

  function saveSalary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile") return;
    const amount = Number(salaryDraft);
    if (!Number.isFinite(amount) || amount < 0) {
      setDialogError("Enter a valid monthly salary.");
      return;
    }
    updateTeacherAdminRecord(dialog.teacher.id, (current) => ({ ...current, monthlySalary: amount }));
    setSalaryDraft("");
  }

  function saveAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile") return;
    updateTeacherAdminRecord(dialog.teacher.id, (current) => {
      const previousMark = current.attendance.find((item) => item.date === attendanceDate);
      return {
        ...current,
        attendance: [
          ...current.attendance.filter((item) => item.date !== attendanceDate),
          {
            date: attendanceDate,
            status: attendanceStatus,
            note: "",
            ...(previousMark?.markedAt ? { markedAt: previousMark.markedAt } : {}),
          },
        ].sort((left, right) => right.date.localeCompare(left.date)),
      };
    });
  }

  function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "profile" || !scheduleBatchId || !scheduleDate || !scheduleStart || !scheduleEnd || scheduleEnd <= scheduleStart) {
      setDialogError("Choose an assigned batch, date, and valid start and end times.");
      return;
    }
    try {
      createBrowserAdminDataService().attendanceSessions.create({ batchId: scheduleBatchId, date: scheduleDate, startTime: scheduleStart, endTime: scheduleEnd, topic: scheduleTopic.trim(), notes: "" });
      reloadData();
      setScheduleDate(""); setScheduleStart(""); setScheduleEnd(""); setScheduleTopic("");
      setDialogError("");
      setSuccessMessage("Class session added to the timetable.");
    } catch (error) {
      setDialogError(getErrorMessage(error));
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
  const monthlyPayrollTotal = teachers.reduce((total, teacher) => total + (teacherAdminData[teacher.id]?.monthlySalary ?? 0), 0);
  const monthlySalaryPaidTotal = teachers.reduce((total, teacher) => total + (teacherAdminData[teacher.id]?.payments ?? []).filter((payment) => payment.type === "salary" && payment.month === profileMonth).reduce((sum, payment) => sum + payment.amount, 0), 0);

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
        <article className={styles.summaryCard}>
          <span>Monthly payroll</span>
          <strong>₹{monthlyPayrollTotal.toLocaleString("en-IN")}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Pending salary</span>
          <strong>₹{Math.max(0, monthlyPayrollTotal - monthlySalaryPaidTotal).toLocaleString("en-IN")}</strong>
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
        className={dialog?.kind === "profile" ? `${styles.dialog} ${styles.profileDialog}` : styles.dialog}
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
                        : "Remove batch assignment"}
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
                    {key === "employmentType" ? (
                      <select onChange={(event) => setForm((current) => ({ ...current, employmentType: event.target.value }))} value={form.employmentType}>
                        <option value="">Select employment type</option>
                        {form.employmentType && !["Full Time", "Part Time", "Visiting", "Contract"].includes(form.employmentType) && <option value={form.employmentType}>{form.employmentType} (existing)</option>}
                        <option value="Full Time">Full time</option><option value="Part Time">Part time</option><option value="Visiting">Visiting</option><option value="Contract">Contract</option>
                      </select>
                    ) : key === "biography" ? (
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
                  <div><dt>Phone</dt><dd>{dialog.teacher.phone || "—"}</dd></div>
                  <div><dt>Employee ID</dt><dd>{dialog.teacher.employeeId || "—"}</dd></div>
                  <div><dt>Employment type</dt><dd>{dialog.teacher.employmentType || "—"}</dd></div>
                  <div><dt>Joined</dt><dd>{dialog.teacher.joiningDate ? formatDate(dialog.teacher.joiningDate) : "—"}</dd></div>
                  <div><dt>Specialization</dt><dd>{dialog.teacher.specialization || "—"}</dd></div>
                  <div className={styles.biographyDetail}><dt>About</dt><dd>{dialog.teacher.biography || "—"}</dd></div>
                </dl>

                <section aria-labelledby="payroll-heading" className={styles.managementSection}>
                  <div className={styles.sectionHeading}><h3 className={styles.sectionTitle} id="payroll-heading">Salary &amp; payments</h3><span className={styles.monthBadge}>{new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date())}</span></div>
                  <div className={styles.metricGrid}><article><span>Monthly salary</span><strong>₹{profileAdminRecord.monthlySalary.toLocaleString("en-IN")}</strong></article><article><span>Paid this month</span><strong>₹{profileSalaryPaid.toLocaleString("en-IN")}</strong></article><article><span>Pending</span><strong>₹{Math.max(0, profileAdminRecord.monthlySalary - profileSalaryPaid).toLocaleString("en-IN")}</strong></article><article><span>Advances recorded</span><strong>₹{profileAdvances.toLocaleString("en-IN")}</strong></article></div>
                  <div className={styles.managementForms}>
                    <form className={styles.inlineForm} onSubmit={saveSalary}><label className={styles.formField}><span>Monthly salary (INR)</span><input min="0" step="0.01" type="number" value={salaryDraft} onChange={(event) => setSalaryDraft(event.target.value)} placeholder={String(profileAdminRecord.monthlySalary)} /></label><button className={styles.secondaryButton} type="submit">Save salary</button></form>
                    <form className={styles.inlineForm} onSubmit={savePayroll}><label className={styles.formField}><span>Payment amount (INR)</span><input required min="0.01" step="0.01" type="number" value={payrollAmount} onChange={(event) => setPayrollAmount(event.target.value)} placeholder="0.00" /></label><label className={styles.formField}><span>Entry</span><select value={payrollType} onChange={(event) => setPayrollType(event.target.value as "salary" | "advance")}><option value="salary">Salary payment</option><option value="advance">Advance payment</option></select></label><label className={styles.formField}><span>Method</span><select value={payrollMethod} onChange={(event) => setPayrollMethod(event.target.value as "cash" | "upi" | "bank-transfer")}><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank-transfer">Bank transfer</option></select></label><button className={styles.primaryButton} type="submit">Record payment</button></form>
                  </div>
                  {profileAdminRecord.payments.length ? <ul className={styles.activityList}>{[...profileAdminRecord.payments].sort((left, right) => right.date.localeCompare(left.date)).map((payment) => <li key={payment.id}><span><strong>{payment.type === "salary" ? "Salary payment" : "Advance"}</strong><small>{payment.month} · {payment.method.replace("-", " ")} · {formatDate(payment.date)}</small></span><strong>₹{payment.amount.toLocaleString("en-IN")}</strong></li>)}</ul> : <p className={styles.inlineEmpty}>No salary or advance payments recorded.</p>}
                </section>

                <section aria-labelledby="attendance-heading" className={styles.managementSection}>
                  <h3 className={styles.sectionTitle} id="attendance-heading">Attendance</h3>
                  <form className={styles.inlineForm} onSubmit={saveAttendance}><label className={styles.formField}><span>Date</span><input required type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} /></label><label className={styles.formField}><span>Status</span><select value={attendanceStatus} onChange={(event) => setAttendanceStatus(event.target.value as "present" | "absent" | "leave")}><option value="present">Present</option><option value="absent">Absent</option><option value="leave">On leave</option></select></label><button className={styles.primaryButton} type="submit">Save attendance</button></form>
                  {profileAdminRecord.attendance.length ? <ul className={styles.activityList}>{profileAdminRecord.attendance.slice(0, 8).map((entry) => <li key={entry.date}><span>{formatDate(entry.date)}</span><span className={styles.stateBadge}>{entry.status === "leave" ? "On leave" : entry.status}</span></li>)}</ul> : <p className={styles.inlineEmpty}>No attendance has been recorded.</p>}
                </section>

                <section aria-labelledby="timetable-heading" className={styles.managementSection}>
                  <h3 className={styles.sectionTitle} id="timetable-heading">Timetable</h3>
                  {profileAssignments.length > 0 && <form className={styles.inlineForm} onSubmit={saveSchedule}><label className={styles.formField}><span>Assigned batch</span><select required value={scheduleBatchId} onChange={(event) => setScheduleBatchId(event.target.value)}><option value="">Select batch</option>{profileAssignments.map(({ batchId }) => { const batch = batches.find(({ id }) => id === batchId); return <option key={batchId} value={batchId}>{batch?.name ?? "Batch"}</option>; })}</select></label><label className={styles.formField}><span>Date</span><input required type="date" value={scheduleDate} onChange={(event) => setScheduleDate(event.target.value)} /></label><label className={styles.formField}><span>Start time</span><input required type="time" value={scheduleStart} onChange={(event) => setScheduleStart(event.target.value)} /></label><label className={styles.formField}><span>End time</span><input required min={scheduleStart || undefined} type="time" value={scheduleEnd} onChange={(event) => setScheduleEnd(event.target.value)} /></label><label className={styles.formField}><span>Topic</span><input value={scheduleTopic} onChange={(event) => setScheduleTopic(event.target.value)} /></label><button className={styles.primaryButton} type="submit">Add to timetable</button></form>}
                  {profileTimetable.length ? <ul className={styles.activityList}>{profileTimetable.map((session) => { const batch = batches.find(({ id }) => id === session.batchId); return <li key={session.id}><span><strong>{session.topic || "Class session"}</strong><small>{batch ? batchLabel(batch) : "Batch"}</small></span><span>{formatDate(session.date)} · {session.startTime}{session.endTime ? `–${session.endTime}` : ""}</span></li>; })}</ul> : <p className={styles.inlineEmpty}>No upcoming or recorded class sessions for assigned batches.</p>}
                </section>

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

            {dialog.kind === "remove-assignment" && (
              <div className={styles.confirmContent}>
                <p>
                  Remove the batch assignment for{" "}
                  {batches.find(
                    ({ id }) => id === dialog.assignment.batchId,
                  )?.name ?? "this batch"} from {dialog.teacher.displayName}?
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
