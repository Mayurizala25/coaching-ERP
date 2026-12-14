"use client";

import {
  AdminDataError,
  COURSE_BOARD_SUGGESTIONS,
  COURSE_CLASS_OPTIONS,
  COURSE_LANGUAGE_SUGGESTIONS,
  COURSE_STREAM_SUGGESTIONS,
  formatCourseFeeSchedule,
  type AccountState,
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
  | "educationBoard"
  | "medium"
  | "primaryCourseId"
  | "academicStream"
>;
type StudentTextField = Exclude<
  keyof StudentForm,
  | "displayName"
  | "email"
  | "accountState"
  | "currentClass"
  | "educationBoard"
  | "medium"
  | "primaryCourseId"
  | "academicStream"
>;

const emptyFeeForm: FeeForm = { description: "", amount: "", dueDate: "", discount: "0", planFrequency: "monthly" };

type AccountFilter = "all" | AccountState;
type EnrollmentFilter = "all" | "enrolled" | "not-enrolled";
type FeeForm = Pick<FeeRecord, "description" | "amount" | "dueDate" | "discount" | "planFrequency">;
type AttendanceItem = ReturnType<ReturnType<typeof createBrowserAdminDataService>["attendanceRecords"]["list"]>[number];
type AttendanceSessionItem = ReturnType<ReturnType<typeof createBrowserAdminDataService>["attendanceSessions"]["list"]>[number];
type ResultItem = ReturnType<ReturnType<typeof createBrowserAdminDataService>["examResults"]["list"]>[number];
type ExamItem = ReturnType<ReturnType<typeof createBrowserAdminDataService>["exams"]["list"]>[number];

type StudentDialog =
  | { kind: "admit" }
  | { kind: "fee-student-picker" }
  | { kind: "profile"; student: StudentRecord }
  | { kind: "record-payment"; student: StudentRecord; fee: FeeRecord }
  | { kind: "receipt"; student: StudentRecord; fee: FeeRecord }
  | { kind: "edit"; student: StudentRecord }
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
  educationBoard: "",
  medium: "",
  primaryCourseId: "",
  academicStream: "",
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

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function feeOutstanding(fee: FeeRecord) {
  const paid = fee.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  return Math.max(0, Number(fee.amount) - Number(fee.discount) - paid);
}

function StudentActions({
  student,
  onProfile,
  onEdit,
  onExport,
}: {
  student: StudentRecord;
  onProfile: (student: StudentRecord) => void;
  onEdit: (student: StudentRecord) => void;
  onExport: (student: StudentRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${student.displayName} details`}
        className={styles.textButton}
        onClick={() => onProfile(student)}
        type="button"
      >
        Details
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
        aria-label={`Download ${student.displayName} student and attendance report`}
        className={styles.textButton}
        onClick={() => onExport(student)}
        type="button"
      >
        Report CSV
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
  const [feeRecords, setFeeRecords] = useState<FeeRecord[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceItem[]>([]);
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSessionItem[]>([]);
  const [examResults, setExamResults] = useState<ResultItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState<AccountFilter>("all");
  const [classFilter, setClassFilter] = useState("all");
  const [boardFilter, setBoardFilter] = useState("all");
  const [mediumFilter, setMediumFilter] = useState("all");
  const [feeFilter, setFeeFilter] = useState("all");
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
  const [paymentAmounts, setPaymentAmounts] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi" | "card" | "bank-transfer" | "cheque" | "other">("upi");

  function reloadData() {
    const service = createBrowserAdminDataService();
    const listedStudents = service.students.list();
    setStudents(listedStudents);
    setInquiries(service.inquiries.list());
    setBatches(service.batches.list());
    setCourses(service.courses.list());
    setEnrollments(service.enrollments.list());
    setAttendanceRecords(service.attendanceRecords.list());
    setAttendanceSessions(service.attendanceSessions.list());
    setExamResults(service.examResults.list());
    setExams(service.exams.list());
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
      const matchesClass = classFilter === "all" || student.currentClass === classFilter;
      const matchesBoard = boardFilter === "all" || student.educationBoard === boardFilter;
      const matchesMedium = mediumFilter === "all" || student.medium === mediumFilter;
      const studentFees = feeRecords.filter((fee) => fee.studentId === student.id);
      const outstanding = studentFees.reduce((sum, fee) => sum + Math.max(0, Number(fee.amount) - Number(fee.discount) - fee.payments.reduce((paid, payment) => paid + Number(payment.amount), 0)), 0);
      const matchesFee = feeFilter === "all" || (feeFilter === "due" && outstanding > 0) || (feeFilter === "clear" && studentFees.length > 0 && outstanding === 0) || (feeFilter === "no-fees" && studentFees.length === 0);

      return matchesSearch && matchesAccount && matchesEnrollment && matchesClass && matchesBoard && matchesMedium && matchesFee;
    })
    .sort(
      (left, right) =>
      left.displayName.localeCompare(right.displayName),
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
  const profileCourse =
    dialog?.kind === "profile"
      ? courses.find(({ id }) => id === dialog.student.primaryCourseId)
      : undefined;
  const formCourse = courses.find(({ id }) => id === form.primaryCourseId);
  const profileFees =
    dialog?.kind === "profile"
      ? feeRecords.filter((fee) => fee.studentId === dialog.student.id)
      : [];
  const profileAttendance = dialog?.kind === "profile"
    ? attendanceRecords.filter(({ studentId }) => studentId === dialog.student.id)
    : [];
  const profileResults = dialog?.kind === "profile"
    ? examResults.filter(({ studentId, status }) => studentId === dialog.student.id && status === "published")
    : [];
  const profileFeeTotals = profileFees.reduce(
    (totals, fee) => {
      const amount = Number(fee.amount) || 0;
      totals.billed += amount;
      if (fee.status === "paid") totals.paid += amount;
      else totals.outstanding += amount;
      return totals;
    },
    { billed: 0, paid: 0, outstanding: 0 },
  );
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
      if (dialog.kind === "convert") {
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
        dueDate: feeForm.dueDate,
        discount: feeForm.discount || "0",
        planFrequency: feeForm.planFrequency,
      });
      reloadData();
      setFeeForm(emptyFeeForm);
      setSuccessMessage("Fee plan added to the student ledger.");
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleRecordPayment(event: FormEvent<HTMLFormElement>, fee: FeeRecord) {
    event.preventDefault();
    if (!paymentAmounts[fee.id]) return;
    setIsSaving(true);
    setDialogError("");
    try {
      createBrowserAdminDataService().fees.recordPayment(fee.id, {
        amount: paymentAmounts[fee.id],
        method: paymentMethod,
      });
      reloadData();
      setPaymentAmounts((current) => ({ ...current, [fee.id]: "" }));
      setSuccessMessage("Payment saved and receipt reference created.");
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
  const feeDashboardTotals = feeRecords.reduce((totals, fee) => {
    totals.billed += Number(fee.amount) - Number(fee.discount);
    totals.paid += fee.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    totals.outstanding += feeOutstanding(fee);
    return totals;
  }, { billed: 0, paid: 0, outstanding: 0 });
  const overdueTotal = feeRecords.filter((fee) => fee.dueDate && fee.dueDate < new Date().toISOString().slice(0, 10) && feeOutstanding(fee) > 0).reduce((sum, fee) => sum + feeOutstanding(fee), 0);

  function batchLabel(batch: BatchRecord) {
    const course = courses.find(({ id }) => id === batch.courseId);
    return course ? `${batch.name} · ${course.name}` : batch.name;
  }

  function downloadStudentsCsv(scope: "all" | "filtered") {
    const selectedStudents = scope === "all" ? students : filteredStudents;
    const exportHeaders = [
      "Student record ID", "Admission number", "Full name", "Email", "Phone", "Date of birth", "Gender", "Blood group", "Photo data URL",
      "Address", "City", "State", "Pincode", "Guardian name", "Guardian phone", "Guardian email", "Additional guardians",
      "School", "Class", "Board", "Medium", "Stream", "Primary course", "Course subjects", "Enrolled courses", "Assigned batches", "Enrollment history", "Admission date",
      "Account status", "Account role", "Profile created at", "Fee plan count", "Fee plans", "Total fees", "Discounts", "Paid amount", "Remaining balance", "Fee payments",
      "Attendance sessions", "Attendance present", "Attendance absent", "Attendance percentage", "Attendance history", "Exam results",
    ];
    const csvCell = (value: unknown) => {
      const text = value === null || value === undefined ? "" : String(value);
      const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replaceAll('"', '""')}"`;
    };
    const rows = selectedStudents.map((student) => {
      const studentFees = feeRecords.filter((fee) => fee.studentId === student.id);
      const gross = studentFees.reduce((sum, fee) => sum + Number(fee.amount), 0);
      const discounts = studentFees.reduce((sum, fee) => sum + Number(fee.discount), 0);
      const paid = studentFees.reduce((sum, fee) => sum + fee.payments.reduce((paymentSum, payment) => paymentSum + Number(payment.amount), 0), 0);
      const balance = studentFees.reduce((sum, fee) => sum + feeOutstanding(fee), 0);
      const studentEnrollments = enrollments.filter(({ studentId }) => studentId === student.id);
      const studentBatches = studentEnrollments.map(({ batchId }) => batches.find(({ id }) => id === batchId)).filter((batch): batch is BatchRecord => Boolean(batch));
      const studentCourses = [...new Set([student.primaryCourseId, ...studentBatches.map(({ courseId }) => courseId)].filter((id): id is string => Boolean(id)))].map((id) => courses.find(({ id: courseId }) => courseId === id)).filter((course) => Boolean(course));
      const courseSubjects = [...new Set(studentCourses.flatMap((course) => course?.subjects ?? []))];
      const attendance = attendanceRecords.filter(({ studentId }) => studentId === student.id);
      const present = attendance.filter(({ status }) => status === "present").length;
      const absent = attendance.filter(({ status }) => status === "absent").length;
      const results = examResults.filter(({ studentId }) => studentId === student.id).map((result) => {
        const exam = exams.find(({ id }) => id === result.examId);
        return `${exam?.name ?? result.examId}: ${result.marksObtained}${exam?.totalMarks ? `/${exam.totalMarks}` : ""} (${result.status})`;
      });
      const guardians = (student.guardians ?? []).map((guardian) => [guardian.name, guardian.relation, guardian.phone, guardian.email, guardian.occupation, guardian.isPrimaryContact ? "primary" : "", guardian.canPickup ? "can pick up" : ""].filter(Boolean).join(" · ")).join(" | ");
      const enrollmentHistory = studentEnrollments.map((enrollment) => {
        const batch = batches.find(({ id }) => id === enrollment.batchId);
        return `${batch?.name ?? enrollment.batchId} enrolled ${enrollment.createdAt}`;
      }).join(" | ");
      const attendanceHistory = attendance.map((record) => {
        const session = attendanceSessions.find(({ id }) => id === record.sessionId);
        return `${session?.date ?? "Unknown date"}: ${record.status}${session?.topic ? ` (${session.topic})` : ""}`;
      }).join(" | ");
      const payments = studentFees.flatMap((fee) => fee.payments.map((payment) => `${fee.description}: ${payment.amount} ${payment.method} on ${payment.paidAt}${payment.receiptNumber ? ` (receipt ${payment.receiptNumber})` : ""}`)).join(" | ");
      const feePlans = studentFees.map((fee) => `${fee.description}: amount ${fee.amount}, discount ${fee.discount}, due ${fee.dueDate || "—"}, frequency ${fee.planFrequency}, status ${fee.status}, outstanding ${feeOutstanding(fee).toFixed(2)}`).join(" | ");
      const cells = [
        student.id, student.admissionNumber, student.displayName, student.email, student.phone, student.dateOfBirth, student.gender, student.bloodGroup, student.photoDataUrl,
        student.address, student.city, student.state, student.pincode, student.guardianName, student.guardianPhone, student.guardianEmail, guardians,
        student.currentSchool, student.currentClass, student.educationBoard, student.medium, student.academicStream, studentCourses.find((course) => course?.id === student.primaryCourseId)?.name ?? "",
        courseSubjects.join("; "), studentCourses.map((course) => course?.name).filter(Boolean).join("; "), studentBatches.map((batch) => `${batch.name} [${batch.code}] · ${courses.find(({ id }) => id === batch.courseId)?.name ?? "Course unavailable"} · ${batch.startDate || ""}${batch.endDate ? ` to ${batch.endDate}` : ""}`).join("; "), enrollmentHistory, student.joinDate,
        accountStateLabels[student.accountState], "Student", student.createdAt, studentFees.length, feePlans, gross.toFixed(2), discounts.toFixed(2), paid.toFixed(2), balance.toFixed(2), payments,
        attendance.length, present, absent, attendance.length ? `${((present / attendance.length) * 100).toFixed(2)}%` : "", attendanceHistory, results.join(" | "),
      ];
      return cells.map(csvCell).join(",");
    });
    const blob = new Blob(["\uFEFF", [exportHeaders.map(csvCell).join(","), ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = scope === "all" ? "all-students.csv" : "filtered-students.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    setSuccessMessage(`Exported ${selectedStudents.length} ${scope === "all" ? "student" : "filtered student"} record${selectedStudents.length === 1 ? "" : "s"} to CSV.`);
  }

  function downloadStudentReport(student: StudentRecord) {
    const studentFees = feeRecords.filter((fee) => fee.studentId === student.id);
    const studentEnrollments = enrollments.filter(({ studentId }) => studentId === student.id);
    const studentBatches = studentEnrollments.map((enrollment) => ({
      enrollment,
      batch: batches.find(({ id }) => id === enrollment.batchId),
    }));
    const studentCourses = [...new Set([student.primaryCourseId, ...studentBatches.map(({ batch }) => batch?.courseId)].filter((id): id is string => Boolean(id)))]
      .map((id) => courses.find(({ id: courseId }) => courseId === id))
      .filter((course) => Boolean(course));
    const studentAttendance = attendanceRecords
      .filter(({ studentId }) => studentId === student.id)
      .map((record) => ({
        record,
        session: attendanceSessions.find(({ id }) => id === record.sessionId),
      }))
      .sort((left, right) => (left.session?.date ?? "").localeCompare(right.session?.date ?? ""));
    const groupAttendance = (periodType: "year" | "month" | "day") => {
      const grouped = new Map<string, typeof studentAttendance>();
      for (const item of studentAttendance) {
        const date = item.session?.date ?? "Unknown date";
        const period = periodType === "year" ? date.slice(0, 4) : periodType === "month" ? date.slice(0, 7) : date;
        grouped.set(period, [...(grouped.get(period) ?? []), item]);
      }
      return [...grouped.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([period, items]) => {
        const present = items.filter(({ record }) => record.status === "present").length;
        const absent = items.length - present;
        return { period, items, present, absent, total: items.length, percentage: items.length ? (present / items.length) * 100 : 0 };
      });
    };
    const daily = groupAttendance("day");
    const monthly = groupAttendance("month").filter(({ period }) => period !== "Unknown date");
    const yearly = groupAttendance("year").filter(({ period }) => period !== "Unknown date");
    const grossFees = studentFees.reduce((sum, fee) => sum + Number(fee.amount), 0);
    const discounts = studentFees.reduce((sum, fee) => sum + Number(fee.discount), 0);
    const paid = studentFees.reduce((sum, fee) => sum + fee.payments.reduce((paymentTotal, payment) => paymentTotal + Number(payment.amount), 0), 0);
    const balance = studentFees.reduce((sum, fee) => sum + feeOutstanding(fee), 0);
    const guardianDetails = (student.guardians ?? []).map((guardian) => [guardian.name, guardian.relation, guardian.phone, guardian.email, guardian.occupation, guardian.isPrimaryContact ? "Primary contact" : "", guardian.canPickup ? "Can pick up" : ""].filter(Boolean).join(" · ")).join(" | ");
    const academicResults = examResults.filter(({ studentId }) => studentId === student.id).map((result) => {
      const exam = exams.find(({ id }) => id === result.examId);
      return `${exam?.name ?? result.examId}: ${result.marksObtained}${exam?.totalMarks ? `/${exam.totalMarks}` : ""} (${result.status})`;
    }).join(" | ");
    const feeDetails = studentFees.map((fee) => `${fee.description} | Plan: ${fee.planFrequency} | Amount: ₹${fee.amount} | Discount: ₹${fee.discount} | Due: ${fee.dueDate || "—"} | Outstanding: ₹${feeOutstanding(fee).toFixed(2)}`).join(" || ");
    const paymentDetails = studentFees.flatMap((fee) => fee.payments.map((payment) => `${fee.description}: ₹${payment.amount} by ${payment.method} on ${payment.paidAt}${payment.receiptNumber ? ` (receipt ${payment.receiptNumber})` : ""}`)).join(" || ");
    const headers = [
      "Record type", "Student record ID", "Admission number", "Student name", "Email", "Phone", "Date of birth", "Gender", "Blood group", "Photo data URL",
      "Address", "City", "State", "Pincode", "Primary guardian", "Guardian phone", "Guardian email", "Additional guardians", "School",
      "Class", "Board", "Medium", "Stream", "Primary course", "Enrolled courses", "Subjects", "Assigned batches", "Admission date", "Academic results",
      "Account status", "Account role", "Profile created at", "Fee plan count", "Fee plans", "Total fees", "Total discounts", "Paid amount", "Remaining balance", "Payment history",
      "Attendance period type", "Attendance period", "Attendance date", "Day of week", "Total sessions", "Present sessions", "Absent sessions", "Attendance percentage", "Session details",
    ];
    const csvCell = (value: unknown) => {
      const text = value === null || value === undefined ? "" : String(value);
      const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replaceAll('"', '""')}"`;
    };
    const profile = [
      "Student profile", student.id, student.admissionNumber, student.displayName, student.email, student.phone, student.dateOfBirth, student.gender, student.bloodGroup, student.photoDataUrl,
      student.address, student.city, student.state, student.pincode, student.guardianName, student.guardianPhone, student.guardianEmail, guardianDetails, student.currentSchool,
      student.currentClass, student.educationBoard, student.medium, student.academicStream, studentCourses.find((course) => course?.id === student.primaryCourseId)?.name ?? "",
      studentCourses.map((course) => course?.name).filter(Boolean).join("; "), [...new Set(studentCourses.flatMap((course) => course?.subjects ?? []))].join("; "),
      studentBatches.map(({ batch }) => batch ? `${batch.name} [${batch.code}] · ${courses.find(({ id }) => id === batch.courseId)?.name ?? ""} · ${batch.startDate || ""}${batch.endDate ? ` to ${batch.endDate}` : ""}` : "Unknown batch").join("; "),
      student.joinDate, academicResults, accountStateLabels[student.accountState], "Student", student.createdAt, studentFees.length, feeDetails, grossFees.toFixed(2), discounts.toFixed(2), paid.toFixed(2), balance.toFixed(2), paymentDetails,
    ];
    const makeSummaryRow = (type: "Yearly summary" | "Monthly summary" | "Daily attendance", item: (typeof daily)[number]) => {
      const day = type === "Daily attendance" && item.period !== "Unknown date"
        ? new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "UTC" }).format(new Date(`${item.period}T00:00:00Z`))
        : "";
      const sessionDetails = item.items.map(({ record, session }) => {
        const batch = session ? batches.find(({ id }) => id === session.batchId) : undefined;
        return `${session?.date ?? "Unknown date"} ${session?.startTime ?? ""}–${session?.endTime ?? ""} | ${record.status} | ${batch ? batchLabel(batch) : "Batch unavailable"}${session?.topic ? ` | ${session.topic}` : ""}`;
      }).join("; ");
      const reportRow = [...profile];
      reportRow[0] = type;
      return [...reportRow, type.replace(" summary", "").replace(" attendance", ""), item.period, type === "Daily attendance" ? item.period : "", day, item.total, item.present, item.absent, `${item.percentage.toFixed(2)}%`, sessionDetails];
    };
    const rows = [
      [...profile, "Lifetime summary", "All time", "", "", studentAttendance.length, studentAttendance.filter(({ record }) => record.status === "present").length, studentAttendance.filter(({ record }) => record.status === "absent").length, studentAttendance.length ? `${((studentAttendance.filter(({ record }) => record.status === "present").length / studentAttendance.length) * 100).toFixed(2)}%` : "", ""],
      ...yearly.map((item) => makeSummaryRow("Yearly summary", item)),
      ...monthly.map((item) => makeSummaryRow("Monthly summary", item)),
      ...daily.map((item) => makeSummaryRow("Daily attendance", item)),
    ];
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = (student.admissionNumber || student.displayName || student.id).normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    link.href = href;
    link.download = `student-report-${safeName || student.id}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    setSuccessMessage(`Downloaded ${student.displayName}'s student and attendance CSV report.`);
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

      <section aria-label="Fee dashboard" className={styles.feeTotals}>
        <div><span>Total fees</span><strong>{formatCurrency(feeDashboardTotals.billed)}</strong></div>
        <div><span>Collected</span><strong>{formatCurrency(feeDashboardTotals.paid)}</strong></div>
        <div><span>Outstanding</span><strong>{formatCurrency(feeDashboardTotals.outstanding)}</strong></div>
        <div><span>Overdue</span><strong>{formatCurrency(overdueTotal)}</strong></div>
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
          <label className={styles.selectField}>
            <span>Class</span>
            <select onChange={(event) => setClassFilter(event.target.value)} value={classFilter}>
              <option value="all">All classes</option>
              {COURSE_CLASS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Board</span>
            <select onChange={(event) => setBoardFilter(event.target.value)} value={boardFilter}>
              <option value="all">All boards</option>
              {[...new Set([...COURSE_BOARD_SUGGESTIONS, ...students.map(({ educationBoard }) => educationBoard).filter(Boolean)])].sort().map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Medium</span>
            <select onChange={(event) => setMediumFilter(event.target.value)} value={mediumFilter}>
              <option value="all">All mediums</option>
              {COURSE_LANGUAGE_SUGGESTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Fee status</span>
            <select onChange={(event) => setFeeFilter(event.target.value)} value={feeFilter}>
              <option value="all">All fee statuses</option>
              <option value="due">Outstanding</option>
              <option value="clear">Paid</option>
              <option value="no-fees">No fee plan</option>
            </select>
          </label>
          <div className={styles.exportActions} aria-label="Student CSV exports">
            <button className={styles.secondaryButton} disabled={isLoading || Boolean(loadError) || filteredStudents.length === 0} onClick={() => downloadStudentsCsv("filtered")} type="button">Export filtered</button>
            <button className={styles.exportAllButton} disabled={isLoading || Boolean(loadError) || students.length === 0} onClick={() => downloadStudentsCsv("all")} type="button">
              <span aria-hidden="true">↓</span> Export all students CSV <span className={styles.exportCount}>{students.length}</span>
            </button>
          </div>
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
                    <th scope="col">Fee balance</th>
                    <th scope="col">Status</th>
                    <th scope="col">Join date</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => {
                    return (
                      <tr key={student.id}>
                        <td>
                          <strong className={styles.studentName}>
                            {student.displayName}
                          </strong>
                          <span className={styles.studentEmail}>
                            {[student.currentClass, student.educationBoard, student.medium].filter(Boolean).join(" · ") || "Class and academic details not added"}
                          </span>
                        </td>
                        <td>{student.admissionNumber || "—"}</td>
                        <td>
                          <div>{student.phone || "—"}</div>
                          <span className={styles.studentEmail}>
                            {student.email || "—"}
                          </span>
                        </td>
                        <td>{formatCurrency(feeRecords.filter((fee) => fee.studentId === student.id).reduce((sum, fee) => sum + feeOutstanding(fee), 0))}</td>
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
                            onEdit={openEdit}
                            onExport={downloadStudentReport}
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
                      {[student.currentClass, student.educationBoard, student.medium].filter(Boolean).join(" · ") || "Academic details not added"}
                    </span>
                    <span className={styles.mobileMeta}>
                      Outstanding: {formatCurrency(feeRecords.filter((fee) => fee.studentId === student.id).reduce((sum, fee) => sum + feeOutstanding(fee), 0))}
                    </span>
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
                      onEdit={openEdit}
                      onExport={downloadStudentReport}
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
            : dialog?.kind === "profile"
              ? `${styles.dialog} ${styles.profileDialog}`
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
                                : "Remove enrollment"}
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
                <label className={styles.formField}>
                  <span>Standard / custom class</span>
                  <input
                    list="student-profile-class-options"
                    onChange={(event) => setForm((current) => ({ ...current, currentClass: event.target.value }))}
                    value={form.currentClass}
                  />
                  <datalist id="student-profile-class-options">
                    {COURSE_CLASS_OPTIONS.map((academicClass) => <option key={academicClass} value={academicClass} />)}
                  </datalist>
                </label>
                <label className={styles.formField}>
                  <span>Education board</span>
                  <input list="student-profile-board-options" onChange={(event) => setForm((current) => ({ ...current, educationBoard: event.target.value }))} value={form.educationBoard} />
                  <datalist id="student-profile-board-options">{COURSE_BOARD_SUGGESTIONS.map((board) => <option key={board} value={board} />)}</datalist>
                </label>
                <label className={styles.formField}>
                  <span>Medium</span>
                  <input
                    list="student-profile-medium-options"
                    onChange={(event) => setForm((current) => ({ ...current, medium: event.target.value }))}
                    value={form.medium}
                  />
                  <datalist id="student-profile-medium-options">
                    {COURSE_LANGUAGE_SUGGESTIONS.map((language) => <option key={language} value={language} />)}
                  </datalist>
                </label>
                <label className={styles.formField}>
                  <span>Category / group</span>
                  <input list="student-profile-category-options" onChange={(event) => setForm((current) => ({ ...current, academicStream: event.target.value }))} value={form.academicStream ?? ""} />
                  <datalist id="student-profile-category-options">
                    {COURSE_STREAM_SUGGESTIONS.map((category) => <option key={category} value={category} />)}
                  </datalist>
                </label>
                <label className={styles.formField}>
                  <span>Primary academic class</span>
                  <select
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        primaryCourseId: event.target.value,
                      }))
                    }
                    value={form.primaryCourseId}
                  >
                    <option value="">No primary class</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </label>
                {formCourse && (
                  <p className={styles.inlineEmpty} role="status">
                    {formCourse.name}: {formatCourseFeeSchedule(formCourse)}.
                    This schedule is informational; no fee record is created.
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
                      : dialog.kind === "admit"
                        ? "Admit student"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "profile" && (
              <div className={styles.profileContent}>
                <div className={styles.profileHero}>
                  {dialog.student.photoDataUrl ? (
                    <img alt={`${dialog.student.displayName} profile`} className={styles.profilePhoto} src={dialog.student.photoDataUrl} />
                  ) : (
                    <span aria-hidden="true" className={styles.profileInitials}>{dialog.student.displayName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
                  )}
                  <div className={styles.profileHeroDetails}>
                    <strong>{dialog.student.displayName}</strong>
                    <span>{dialog.student.admissionNumber ? `Student ID ${dialog.student.admissionNumber}` : "Student profile"}</span>
                    <span>{[dialog.student.phone, dialog.student.email].filter(Boolean).join(" · ") || "No contact details"}</span>
                  </div>
                  <span className={styles.profileStatus}>{accountStateLabels[dialog.student.accountState]}</span>
                </div>
                <dl className={styles.details}>
                  <div>
                    <dt>Name</dt>
                    <dd>{dialog.student.displayName}</dd>
                  </div>
                  <div>
                    <dt>Student ID</dt>
                    <dd>{dialog.student.admissionNumber || "—"}</dd>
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
                    <dt>City · State · Pincode</dt>
                    <dd>{[dialog.student.city, dialog.student.state, dialog.student.pincode].filter(Boolean).join(" · ") || "—"}</dd>
                  </div>
                  <div>
                    <dt>School</dt>
                    <dd>
                      {dialog.student.currentSchool || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Class · Board · Language</dt>
                    <dd>{[dialog.student.currentClass, dialog.student.educationBoard, dialog.student.medium].filter(Boolean).join(" · ") || "—"}</dd>
                  </div>
                  <div>
                    <dt>Stream</dt>
                    <dd>{dialog.student.academicStream || profileCourse?.category || "—"}</dd>
                  </div>
                  <div>
                    <dt>Subjects</dt>
                    <dd>{profileCourse?.subjects?.join(", ") || "—"}</dd>
                  </div>
                  <div>
                    <dt>Academic class &amp; fee schedule</dt>
                    <dd>
                      {profileCourse
                        ? `${profileCourse.name} · ${formatCourseFeeSchedule(profileCourse)}`
                        : "No primary academic class selected"}
                    </dd>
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
                  <div aria-label="Fee totals" className={styles.feeTotals}>
                    <div><span>Total billed</span><strong>{formatCurrency(profileFeeTotals.billed)}</strong></div>
                    <div><span>Paid</span><strong>{formatCurrency(profileFeeTotals.paid)}</strong></div>
                    <div><span>Outstanding</span><strong>{formatCurrency(profileFeeTotals.outstanding)}</strong></div>
                  </div>
                  <p className={styles.inlineEmpty}>Add separate fee items such as tuition, registration, or materials. Unpaid items make up the outstanding total.</p>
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
                              Billed {formatCurrency(Number(fee.amount))} · Discount {formatCurrency(Number(fee.discount))} · Balance {formatCurrency(feeOutstanding(fee))}
                              {fee.dueDate ? ` · Due ${formatDate(fee.dueDate)}` : " · No due date"}
                              {` · ${fee.planFrequency === "monthly" ? "Monthly" : fee.planFrequency === "six-month-emi" ? "6-month EMI" : fee.planFrequency === "yearly" ? "Yearly" : "One-time"} plan`}
                            </small>
                            <span
                              className={`${styles.feeStatus} ${
                                fee.status === "paid"
                                  ? styles.paidFee
                                  : styles.unpaidFee
                              }`}
                            >
                              {fee.status === "paid" ? "Paid" : fee.payments.length ? "Partially paid" : "Unpaid"}
                            </span>
                            {fee.payments.map((payment) => (
                              <small key={payment.id}>
                                {formatCurrency(Number(payment.amount))} · {payment.method.replace("-", " ")} · {formatDate(payment.paidAt)} · Receipt {payment.receiptNumber}
                              </small>
                            ))}
                          </span>
                          {fee.payments.length ? (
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
                              View receipts
                            </button>
                          ) : null}
                          {feeOutstanding(fee) > 0 && (
                            <form className={styles.paymentForm} onSubmit={(event) => handleRecordPayment(event, fee)}>
                              <label className={styles.formField}>
                                <span>Payment amount</span>
                                <input min="0.01" max={feeOutstanding(fee)} step="0.01" required type="number" value={paymentAmounts[fee.id] ?? ""} onChange={(event) => setPaymentAmounts((current) => ({ ...current, [fee.id]: event.target.value }))} />
                              </label>
                              <label className={styles.formField}>
                                <span>Method</span>
                                <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)}>
                                  <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="bank-transfer">Bank transfer</option><option value="cheque">Cheque</option><option value="other">Other</option>
                                </select>
                              </label>
                              <button className={styles.primaryButton} disabled={isSaving || !paymentAmounts[fee.id]} type="submit">Save payment</button>
                            </form>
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
                        required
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
                        min="0.01"
                        required
                        step="0.01"
                        type="number"
                        value={feeForm.amount}
                      />
                    </label>
                    <label className={styles.formField}>
                      <span>Discount (INR)</span>
                      <input min="0" step="0.01" type="number" value={feeForm.discount} onChange={(event) => setFeeForm((current) => ({ ...current, discount: event.target.value }))} />
                    </label>
                    <label className={styles.formField}>
                      <span>Due date</span>
                      <input type="date" value={feeForm.dueDate} onChange={(event) => setFeeForm((current) => ({ ...current, dueDate: event.target.value }))} />
                    </label>
                    <label className={styles.formField}>
                      <span>Plan</span>
                      <select value={feeForm.planFrequency} onChange={(event) => setFeeForm((current) => ({ ...current, planFrequency: event.target.value as FeeForm["planFrequency"] }))}>
                        <option value="monthly">Monthly</option><option value="six-month-emi">6-month EMI</option><option value="yearly">Yearly</option><option value="one-time">One time</option>
                      </select>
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

                <section aria-labelledby="academic-history-heading">
                  <h3 className={styles.sectionTitle} id="academic-history-heading">Attendance &amp; exam history</h3>
                  {profileAttendance.length ? (
                    <>
                    <p className={styles.inlineEmpty}>Attendance: {profileAttendance.filter(({ status }) => status === "present").length} present of {profileAttendance.length} recorded sessions ({Math.round(profileAttendance.filter(({ status }) => status === "present").length / profileAttendance.length * 100)}%).</p>
                    <ul className={styles.enrollmentList}>
                      {profileAttendance.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map((record) => {
                        const session = attendanceSessions.find(({ id }) => id === record.sessionId);
                        const batch = batches.find(({ id }) => id === session?.batchId);
                        return <li className={styles.enrollmentItem} key={record.id}><span><strong>{record.status === "present" ? "Present" : "Absent"} · {session?.topic || batch?.name || "Class session"}</strong><small>{session?.date || formatDate(record.createdAt)}{batch ? ` · ${batch.name}` : ""}</small></span></li>;
                      })}
                    </ul>
                    </>
                  ) : <p className={styles.inlineEmpty}>No attendance history recorded.</p>}
                  {profileResults.length ? (
                    <ul className={styles.enrollmentList}>
                      {profileResults.map((result) => {
                        const exam = exams.find(({ id }) => id === result.examId);
                        return <li className={styles.enrollmentItem} key={result.id}><span><strong>{exam?.name || "Published exam"}</strong><small>{result.marksObtained} / {exam?.totalMarks ?? "—"} marks{result.publishedAt ? ` · Published ${formatDate(result.publishedAt)}` : ""}</small></span></li>;
                      })}
                    </ul>
                  ) : <p className={styles.inlineEmpty}>No published exam results.</p>}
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
                {dialog.fee.payments.length > 0 ? (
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
                        <dd>{formatCurrency(dialog.fee.payments.reduce((sum, payment) => sum + Number(payment.amount), 0))}</dd>
                      </div>
                      <div>
                        <dt>Receipt reference</dt>
                        <dd>{dialog.fee.payments.map(({ receiptNumber }) => receiptNumber).join(", ")}</dd>
                      </div>
                      <div>
                        <dt>Status</dt>
                        <dd>{dialog.fee.status === "paid" ? "Paid" : "Partially paid"}</dd>
                      </div>
                      <div>
                        <dt>Payment confirmed</dt>
                        <dd>{dialog.fee.payments.map((payment) => `${formatDate(payment.paidAt)} · ${payment.method.replace("-", " ")} · ${formatCurrency(Number(payment.amount))}`).join("; ")}</dd>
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

            {dialog.kind === "remove-enrollment" && (
              <div className={styles.confirmContent}>
                <p>
                  Remove {dialog.student.displayName} from{" "}
                  {batches.find(
                    ({ id }) => id === dialog.enrollment.batchId,
                  )?.name ?? "this batch"}?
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
                    {isSaving ? "Working…" : "Remove enrollment"}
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
