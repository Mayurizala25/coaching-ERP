import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
} from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import type { ImagePickerAsset } from "expo-image-picker";
import {
  AdminDataError,
  ADMIN_ADMISSION_TREND_ACCOUNT_STATES,
  COURSE_CLASS_OPTIONS,
  COURSE_ENTRANCE_PREPARATION_OPTIONS,
  buildAdminBatchReportRows,
  buildFeeReceiptHtml,
  createPasswordVerifier,
  getAdminAdmissionsTrend,
  getAdminDashboardSummary,
  generateBatchCode,
  formatCourseFeeSchedule,
  isSupportedProfilePhotoMimeType,
  PROFILE_PHOTO_SIZE_LIMIT,
  type AdminDataService,
  type AdminDataState,
  type AccountState,
  type AttendanceStatus,
  type CreateBatchInput,
  type CreateCourseInput,
  type CreateExamInput,
  type CreateExamTypeInput,
  type CreateInquiryInput,
  type CreatePersonInput,
  type InquiryStatus,
  type StudentRecord,
  type TeacherRecord,
  normalizeLocalUserId,
  saveTeacherPasswordVerifier,
  validateLocalPassword,
} from "@coaching-erp/shared";

import {
  createMobileAdminDataService,
  createMobileKeyValueStorage,
  readMobileAdminTheme,
  writeMobileAdminTheme,
  type AdminTheme,
} from "../../lib/admin-data";
import {
  createMobileCredentialStorage,
  mobileSecureRandomBytes,
} from "../../lib/local-auth";
import AdminResultsManagement from "./AdminResultsManagement";
import AdminNotificationCenter from "./AdminNotificationCenter";

type ModuleId =
  | "dashboard"
  | "inquiries"
  | "students"
  | "teachers"
  | "batches"
  | "courses"
  | "attendance"
  | "exams"
  | "results"
  | "examTypes";

type AdminIconName = ComponentProps<typeof Ionicons>["name"];
type Option = { label: string; value: string };
type FieldConfig = {
  key: string;
  label: string;
  kind?:
    | "text"
    | "email"
    | "phone"
    | "digits"
    | "number"
    | "duration"
    | "multiline"
    | "date"
    | "time"
    | "password";
  options?: Option[];
  optional?: boolean;
  required?: boolean;
};
type FilterConfig = {
  key: string;
  label: string;
  options: Option[];
};

type PortalData = Omit<AdminDataState, "profiles" | "userRoles"> & {
  students: StudentRecord[];
  teachers: TeacherRecord[];
};

type PortalState = {
  service: AdminDataService | null;
  data: PortalData | null;
  error: string;
};

type ThemePalette = {
  background: string;
  sidebar: string;
  surface: string;
  surfaceMuted: string;
  surfaceAccent: string;
  surfaceActive: string;
  text: string;
  textStrong: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  dangerBackground: string;
  dangerText: string;
  successBackground: string;
  successText: string;
  warningBackground: string;
  warningText: string;
  overlay: string;
};

const palettes: Record<AdminTheme, ThemePalette> = {
  dark: {
    background: "#0f172a",
    sidebar: "#111a2b",
    surface: "#1e293b",
    surfaceMuted: "#172235",
    surfaceAccent: "#273449",
    surfaceActive: "#303650",
    text: "#e2e8f0",
    textStrong: "#f8fafc",
    textSecondary: "#cbd5e1",
    textMuted: "#94a3b8",
    border: "#2b394e",
    borderStrong: "#3b4a60",
    primary: "#818cf8",
    primaryText: "#e0e7ff",
    primarySoft: "#343775",
    dangerBackground: "#3b202b",
    dangerText: "#fda4af",
    successBackground: "#173c34",
    successText: "#a7f3d0",
    warningBackground: "#3b321d",
    warningText: "#fde68a",
    overlay: "rgba(2, 6, 23, 0.62)",
  },
  light: {
    background: "#f3f6fb",
    sidebar: "#ffffff",
    surface: "#ffffff",
    surfaceMuted: "#f1f5f9",
    surfaceAccent: "#eef2ff",
    surfaceActive: "#e2e8f0",
    text: "#111827",
    textStrong: "#1f2937",
    textSecondary: "#334155",
    textMuted: "#475569",
    border: "#d7deea",
    borderStrong: "#cbd5e1",
    primary: "#4f46e5",
    primaryText: "#ffffff",
    primarySoft: "#e0e7ff",
    dangerBackground: "#fee2e2",
    dangerText: "#b91c1c",
    successBackground: "#dcfce7",
    successText: "#166534",
    warningBackground: "#fef3c7",
    warningText: "#92400e",
    overlay: "rgba(15, 23, 42, 0.48)",
  },
};

const ThemeContext = createContext<{
  palette: ThemePalette;
  styles: ReturnType<typeof createStyles>;
} | null>(null);

function useAdminTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("Admin theme context is unavailable.");
  return context;
}

const modules: Array<{ id: ModuleId; label: string; icon: AdminIconName }> = [
  { id: "dashboard", label: "Dashboard", icon: "grid-outline" },
  { id: "inquiries", label: "Enquiries", icon: "chatbox-ellipses-outline" },
  { id: "students", label: "Students", icon: "people-outline" },
  { id: "teachers", label: "Teachers", icon: "person-outline" },
  { id: "batches", label: "Batches", icon: "albums-outline" },
  { id: "courses", label: "Academic Classes", icon: "book-outline" },
  { id: "attendance", label: "Student Attendance", icon: "calendar-outline" },
  { id: "exams", label: "Exams", icon: "document-text-outline" },
  { id: "results", label: "Results", icon: "bar-chart-outline" },
  { id: "examTypes", label: "Exam Types", icon: "list-outline" },
];

const inquiryStatuses: InquiryStatus[] = [
  "new",
  "contacted",
  "interested",
  "demo-scheduled",
  "demo-completed",
  "negotiation",
  "converted",
  "lost",
  "not-interested",
];

const quickActions: Array<{
  label: string;
  description: string;
  module: ModuleId;
  create: boolean;
  intent?: "batch-report" | "fee-picker";
}> = [
  {
    label: "Add New Student",
    description: "Register a new student",
    module: "students",
    create: true,
  },
  {
    label: "Review Attendance",
    description: "View monthly student records",
    module: "attendance",
    create: false,
  },
  {
    label: "Create Batch",
    description: "Start a new batch",
    module: "batches",
    create: true,
  },
  {
    label: "Collect Fees",
    description: "Choose a student",
    module: "students",
    create: false,
    intent: "fee-picker",
  },
  {
    label: "Batch Reports",
    description: "Enrollment and capacity",
    module: "batches",
    create: false,
    intent: "batch-report",
  },
];

const statusLabel = (value: string) =>
  value.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "Admin demo data could not be loaded.";
}

function getProfilePhotoMimeType(asset: ImagePickerAsset) {
  const mimeType = asset.mimeType?.toLowerCase();
  if (mimeType) return mimeType === "image/jpg" ? "image/jpeg" : mimeType;
  const fileName = (asset.fileName ?? asset.uri).toLowerCase();
  if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (fileName.endsWith(".png")) return "image/png";
  if (fileName.endsWith(".webp")) return "image/webp";
  return "";
}

function getBase64ByteLength(base64: string) {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function getLocalDateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatAdmissionsMonth(
  value: string,
  month: "short" | "long" = "short",
  includeYear = false,
) {
  const [year, monthNumber] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month,
    ...(includeYear ? { year: "numeric" as const } : {}),
  }).format(new Date(year, monthNumber - 1, 1));
}

function getGreeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getExamStatus(
  exam: PortalData["exams"][number],
  now: Date,
): "scheduled" | "ongoing" | "completed" {
  const today = getLocalDateKey(now);
  if (!exam.examDate || exam.examDate > today) return "scheduled";
  if (exam.examDate < today) return "completed";
  const start = new Date(`${exam.examDate}T${exam.startTime || "00:00"}:00`);
  const end = new Date(start.getTime() + exam.durationMinutes * 60_000);
  if (now < start) return "scheduled";
  return now <= end ? "ongoing" : "completed";
}

function formatRelativeDate(value: string) {
  const difference = Date.parse(value) - Date.now();
  if (Number.isNaN(difference)) return "—";
  const absoluteDifference = Math.abs(difference);
  if (absoluteDifference < 60_000) return "just now";
  const units: Array<[number, string]> = [
    [60_000, "minute"],
    [3_600_000, "hour"],
    [86_400_000, "day"],
    [2_592_000_000, "month"],
    [31_536_000_000, "year"],
  ];
  let unitIndex = 0;
  while (
    unitIndex < units.length - 1 &&
    absoluteDifference >= units[unitIndex + 1][0]
  ) {
    unitIndex += 1;
  }
  const [unitDuration, unitLabel] = units[unitIndex];
  const count = Math.round(absoluteDifference / unitDuration);
  const label = `${count} ${unitLabel}${count === 1 ? "" : "s"}`;
  return difference > 0 ? `in ${label}` : `${label} ago`;
}

function sumExactAmounts(amounts: string[]) {
  const decimalPlaces = Math.max(
    0,
    ...amounts.map((amount) => amount.split(".")[1]?.length ?? 0),
  );
  const total = amounts.reduce((sum, amount) => {
    const [whole, fraction = ""] = amount.split(".");
    const digits = `${whole}${fraction.padEnd(decimalPlaces, "0")}`;
    let carry = 0;
    let result = "";
    for (
      let left = sum.length - 1, right = digits.length - 1;
      left >= 0 || right >= 0 || carry > 0;
      left -= 1, right -= 1
    ) {
      const digitSum =
        Number(sum[left] ?? "0") + Number(digits[right] ?? "0") + carry;
      result = `${digitSum % 10}${result}`;
      carry = Math.floor(digitSum / 10);
    }
    return result.replace(/^0+(?=\d)/, "");
  }, "0");
  const paddedTotal = total.padStart(decimalPlaces + 1, "0");
  const whole = decimalPlaces
    ? paddedTotal.slice(0, -decimalPlaces)
    : paddedTotal;
  const fraction = decimalPlaces
    ? paddedTotal.slice(-decimalPlaces).replace(/0+$/, "")
    : "";
  return fraction ? `${whole}.${fraction}` : whole;
}

function readData(service: AdminDataService): PortalData {
  return {
    students: service.students.list(),
    teachers: service.teachers.list(),
    inquiries: service.inquiries.list(),
    courses: service.courses.list(),
    batches: service.batches.list(),
    teacherBatchAssignments: service.teacherBatchAssignments.list(),
    enrollments: service.enrollments.list(),
    attendanceSessions: service.attendanceSessions.list(),
    attendanceRecords: service.attendanceRecords.list(),
    feeRecords: service.fees.list(),
    examTypes: service.examTypes.list(),
    exams: service.exams.list(),
    examResultReferences: service.examResults.listReferences(),
  };
}

function initializePortal(): PortalState {
  try {
    const service = createMobileAdminDataService();
    return { service, data: readData(service), error: "" };
  } catch (error) {
    return { service: null, data: null, error: getErrorMessage(error) };
  }
}

function makeFields(
  module: ModuleId,
  data: PortalData,
  feeMode: boolean,
  editing: boolean,
  guardianCount: number,
): FieldConfig[] {
  const options = (values: Array<{ id: string; name: string }>): Option[] =>
    values.map(({ id, name }) => ({ label: name, value: id }));

  switch (module) {
    case "inquiries":
      return [
        { key: "contactName", label: "Student name", required: true },
        { key: "phone", label: "Student phone", kind: "phone", required: true },
        {
          key: "gender",
          label: "Gender",
          optional: true,
          options: [
            { label: "Male", value: "Male" },
            { label: "Female", value: "Female" },
            { label: "Other", value: "Other" },
          ],
        },
        { key: "email", label: "Email", kind: "email", optional: true },
        { key: "school", label: "School", optional: true },
        { key: "grade", label: "Class / grade", optional: true },
        { key: "guardianName", label: "Guardian name", required: true },
        {
          key: "guardianPhone",
          label: "Guardian phone",
          kind: "phone",
          required: true,
        },
        {
          key: "guardianEmail",
          label: "Guardian email",
          kind: "email",
          optional: true,
        },
        {
          key: "guardianRelation",
          label: "Relation",
          optional: true,
          options: ["Father", "Mother", "Guardian", "Other"].map((value) => ({
            label: value,
            value,
          })),
        },
        { key: "source", label: "Source", optional: true },
        {
          key: "preferredBatchTiming",
          label: "Preferred batch / timing",
          optional: true,
        },
        { key: "remarks", label: "Remarks", kind: "multiline", optional: true },
        ...(editing
          ? [
              {
                key: "status",
                label: "Status",
                options: inquiryStatuses.map((value) => ({
                  label: statusLabel(value),
                  value,
                })),
              },
            ]
          : []),
      ];
    case "students":
      return feeMode
        ? [
            { key: "description", label: "Fee description", required: true },
            { key: "amount", label: "Amount (INR)", kind: "number", required: true },
          ]
        : [
            { key: "firstName", label: "First name", required: true },
            { key: "lastName", label: "Last name", required: true },
            { key: "email", label: "Email", kind: "email", optional: true },
            { key: "phone", label: "Phone", kind: "phone", optional: true },
            { key: "dateOfBirth", label: "Date of birth", kind: "date", optional: true },
            { key: "gender", label: "Gender", required: true },
            { key: "bloodGroup", label: "Blood group", optional: true },
            { key: "address", label: "Street address", optional: true },
            { key: "city", label: "City", optional: true },
            { key: "state", label: "State", optional: true },
            { key: "pincode", label: "Pincode", kind: "digits", optional: true },
            { key: "currentSchool", label: "Current school", optional: true },
            {
              key: "currentClass",
              label: "Current class",
              required: true,
              options: COURSE_CLASS_OPTIONS.map((value) => ({
                label: value,
                value,
              })),
            },
            { key: "medium", label: "Teaching language", optional: true },
            {
              key: "primaryCourseId",
              label: "Primary course",
              optional: true,
              options: options(data.courses),
            },
            { key: "educationBoard", label: "Education board", optional: true },
            { key: "joinDate", label: "Join date", kind: "date", optional: true },
            ...Array.from({ length: guardianCount }, (_, index) => {
              const prefix = `guardian_${index}_`;
              return [
                {
                  key: `${prefix}name`,
                  label: `Guardian ${index + 1} name`,
                  required: true,
                },
                {
                  key: `${prefix}relation`,
                  label: `Guardian ${index + 1} relation`,
                  required: true,
                  options: [
                    "Father",
                    "Mother",
                    "Guardian",
                    "Brother",
                    "Sister",
                    "Other",
                  ].map((value) => ({ label: value, value })),
                },
                {
                  key: `${prefix}phone`,
                  label: `Guardian ${index + 1} phone`,
                  kind: "phone" as const,
                  required: true,
                },
                {
                  key: `${prefix}email`,
                  label: `Guardian ${index + 1} email`,
                  kind: "email" as const,
                  optional: true,
                },
                {
                  key: `${prefix}occupation`,
                  label: `Guardian ${index + 1} occupation`,
                  optional: true,
                },
                {
                  key: `${prefix}primary`,
                  label: `Guardian ${index + 1} primary contact`,
                  options: [
                    { label: "Yes", value: "yes" },
                    { label: "No", value: "no" },
                  ],
                },
                {
                  key: `${prefix}canPickup`,
                  label: `Guardian ${index + 1} can pick up`,
                  options: [
                    { label: "Yes", value: "yes" },
                    { label: "No", value: "no" },
                  ],
                },
              ] satisfies FieldConfig[];
            }).flat(),
            {
              key: "accountState",
              label: "Account status",
              options: [
                { label: "Active", value: "active" },
                { label: "Invited", value: "invited" },
                { label: "Suspended", value: "suspended" },
              ],
            },
          ];
    case "teachers":
      return [
        { key: "firstName", label: "First name", required: true },
        { key: "lastName", label: "Last name", required: true },
        { key: "email", label: "Email", kind: "email", required: true },
        {
          key: "password",
          label: editing ? "New password (optional)" : "Initial password",
          kind: "password",
          required: !editing,
        },
        {
          key: "confirmPassword",
          label: "Confirm password",
          kind: "password",
          required: !editing,
        },
        { key: "phone", label: "Phone", kind: "phone", optional: true },
        { key: "employeeId", label: "Employee ID", optional: true },
        {
          key: "employmentType",
          label: "Employment type",
          required: true,
          options: ["Full Time", "Part Time", "Visiting", "Contract"].map(
            (value) => ({ label: value, value }),
          ),
        },
        { key: "joiningDate", label: "Joining date", kind: "date", optional: true },
        { key: "specialization", label: "Specialization", optional: true },
        { key: "biography", label: "Biography", kind: "multiline", optional: true },
        ...(editing
          ? [
              {
                key: "accountState",
                label: "Account status",
                options: [
                  { label: "Active", value: "active" },
                  { label: "Invited", value: "invited" },
                  { label: "Suspended", value: "suspended" },
                ],
              },
            ]
          : []),
      ];
    case "batches":
      return [
        { key: "name", label: "Batch name" },
        {
          key: "courseId",
          label: "Course",
          options: options(data.courses),
          required: true,
        },
        { key: "code", label: "Batch code", optional: true },
        { key: "startDate", label: "Start date", kind: "date", required: true },
        { key: "endDate", label: "End date", kind: "date", optional: true },
        { key: "capacity", label: "Capacity", kind: "number", required: true },
        { key: "description", label: "Description", kind: "multiline", optional: true },
      ];
    case "courses":
      return [
        { key: "name", label: "Course name" },
        { key: "code", label: "Course code", required: true },
        { key: "category", label: "Category", optional: true },
        {
          key: "academicClass",
          label: "Academic class",
          optional: true,
          options: COURSE_CLASS_OPTIONS.map((value) => ({
            label: value,
            value,
          })),
        },
        { key: "board", label: "Education board", optional: true },
        { key: "medium", label: "Teaching language", optional: true },
        {
          key: "entrancePreparation",
          label: "JEE / NEET preparation",
          optional: true,
          options: COURSE_ENTRANCE_PREPARATION_OPTIONS.map((value) => ({
            label: value,
            value,
          })),
        },
        {
          key: "subjects",
          label: "Subjects (comma-separated)",
          kind: "multiline",
          optional: true,
        },
        { key: "monthlyFee", label: "Monthly fee (INR)", kind: "number", optional: true },
        { key: "yearlyFee", label: "Yearly fee (INR)", kind: "number", optional: true },
        { key: "duration", label: "Duration", optional: true },
        {
          key: "sessionCount",
          label: "Number of sessions",
          kind: "number",
          optional: true,
        },
        {
          key: "description",
          label: "Description",
          kind: "multiline",
          optional: true,
        },
      ];
    case "attendance":
      return [
        {
          key: "batchId",
          label: "Batch",
          options: options(data.batches),
          required: true,
        },
        { key: "date", label: "Session date", kind: "date", required: true },
        { key: "startTime", label: "Start time", kind: "time", optional: true },
        { key: "endTime", label: "End time", kind: "time", optional: true },
        { key: "topic", label: "Topic", optional: true },
        { key: "notes", label: "Notes", kind: "multiline", optional: true },
      ];
    case "exams":
      return [
        {
          key: "examTypeId",
          label: "Exam type",
          options: options(data.examTypes),
          required: true,
        },
        {
          key: "courseId",
          label: "Course",
          options: options(data.courses),
          required: true,
        },
        {
          key: "batchId",
          label: "Batch (optional)",
          optional: true,
          options: [
            { label: "No batch", value: "" },
            ...options(data.batches),
          ],
        },
        { key: "name", label: "Exam name", required: true },
        { key: "examDate", label: "Exam date", kind: "date", required: true },
        { key: "startTime", label: "Start time", kind: "time", required: true },
        {
          key: "durationMinutes",
          label: "Duration (minutes)",
          kind: "duration",
          required: true,
        },
        {
          key: "totalMarks",
          label: "Total marks",
          kind: "number",
          required: true,
        },
        {
          key: "passingMarks",
          label: "Passing marks",
          kind: "number",
          required: true,
        },
        { key: "venue", label: "Venue", optional: true },
        {
          key: "instructions",
          label: "Instructions",
          kind: "multiline",
          optional: true,
        },
      ];
    case "examTypes":
      return [{ key: "name", label: "Exam type name" }];
    case "results":
    case "dashboard":
      return [];
  }
}

function makeFilters(module: ModuleId, data: PortalData): FilterConfig[] {
  const allOption = (label: string): Option => ({ label, value: "all" });
  const uniqueOptions = (values: string[]): Option[] =>
    [...new Set(values.filter(Boolean))]
      .sort((left, right) => left.localeCompare(right))
      .map((value) => ({ label: statusLabel(value), value }));
  const periods: Option[] = [
    allOption("Any date"),
    { label: "Last 7 days", value: "7-days" },
    { label: "Last 30 days", value: "30-days" },
  ];

  switch (module) {
    case "inquiries":
      return [
        {
          key: "status",
          label: "Status",
          options: [
            allOption("All statuses"),
            ...inquiryStatuses.map((value) => ({
              label: statusLabel(value),
              value,
            })),
          ],
        },
        {
          key: "source",
          label: "Source",
          options: [
            allOption("All sources"),
            ...uniqueOptions(data.inquiries.map(({ source }) => source)),
          ],
        },
        {
          key: "conversion",
          label: "Conversion",
          options: [
            allOption("All enquiries"),
            { label: "Not converted", value: "not-converted" },
            { label: "Converted", value: "converted" },
          ],
        },
        { key: "period", label: "Date", options: periods },
      ];
    case "students":
      return [
        {
          key: "accountState",
          label: "Account status",
          options: [
            allOption("All statuses"),
            { label: "Active", value: "active" },
            { label: "Invited", value: "invited" },
            { label: "Suspended", value: "suspended" },
          ],
        },
        {
          key: "enrollment",
          label: "Enrollment",
          options: [
            allOption("All students"),
            { label: "Enrolled", value: "enrolled" },
            { label: "Not enrolled", value: "not-enrolled" },
          ],
        },
      ];
    case "teachers":
      return [
        {
          key: "accountState",
          label: "Status",
          options: [
            allOption("All statuses"),
            { label: "Invited", value: "invited" },
            { label: "Active", value: "active" },
            { label: "Suspended", value: "suspended" },
          ],
        },
        {
          key: "employmentType",
          label: "Type",
          options: [
            allOption("All types"),
            ...uniqueOptions(
              data.teachers.map(({ employmentType }) => employmentType),
            ),
          ],
        },
        {
          key: "assignment",
          label: "Batch assignment",
          options: [
            allOption("All teachers"),
            { label: "Assigned", value: "assigned" },
            { label: "Unassigned", value: "unassigned" },
          ],
        },
      ];
    case "batches":
      return [
        {
          key: "courseId",
          label: "Course",
          options: [
            allOption("All courses"),
            ...data.courses.map(({ id, name }) => ({ label: name, value: id })),
          ],
        },
        {
          key: "assignment",
          label: "Teacher assignment",
          options: [
            allOption("All batches"),
            { label: "Assigned", value: "assigned" },
            { label: "Unassigned", value: "unassigned" },
          ],
        },
        {
          key: "enrollment",
          label: "Enrollment",
          options: [
            allOption("All batches"),
            { label: "Has students", value: "enrolled" },
            { label: "No students", value: "empty" },
          ],
        },
      ];
    case "courses":
      return [
        {
          key: "category",
          label: "Stream / category",
          options: [
            allOption("All categories"),
            ...uniqueOptions(data.courses.map(({ category }) => category)),
          ],
        },
        {
          key: "academicClass",
          label: "Academic class",
          options: [
            allOption("All classes"),
            ...uniqueOptions(data.courses.map(({ academicClass }) => academicClass ?? "")),
          ],
        },
        {
          key: "board",
          label: "Board",
          options: [
            allOption("All boards"),
            ...uniqueOptions(data.courses.map(({ board }) => board ?? "")),
          ],
        },
        {
          key: "medium",
          label: "Teaching language",
          options: [
            allOption("All languages"),
            ...uniqueOptions(data.courses.map(({ medium }) => medium ?? "")),
          ],
        },
        {
          key: "entrancePreparation",
          label: "JEE / NEET",
          options: [
            allOption("All tracks"),
            ...uniqueOptions(
              data.courses.map(({ entrancePreparation }) => entrancePreparation ?? ""),
            ),
          ],
        },
        {
          key: "batchRelationship",
          label: "Batch relationship",
          options: [
            allOption("All courses"),
            { label: "With batches", value: "with-batches" },
            { label: "Without batches", value: "without-batches" },
          ],
        },
      ];
    case "attendance":
      return [
        {
          key: "batchId",
          label: "Batch",
          options: [
            allOption("All batches"),
            ...data.batches.map(({ id, name }) => ({ label: name, value: id })),
          ],
        },
      ];
    case "exams":
      return [
        {
          key: "status",
          label: "Status",
          options: [
            allOption("All exams"),
            { label: "Scheduled", value: "scheduled" },
            { label: "Ongoing", value: "ongoing" },
            { label: "Completed", value: "completed" },
          ],
        },
        {
          key: "examTypeId",
          label: "Exam type",
          options: [
            allOption("All types"),
            ...data.examTypes.map(({ id, name }) => ({ label: name, value: id })),
          ],
        },
        {
          key: "batchId",
          label: "Batch",
          options: [
            allOption("All batches"),
            ...data.batches.map(({ id, name }) => ({ label: name, value: id })),
          ],
        },
      ];
    case "examTypes":
      return [
        {
          key: "usage",
          label: "Usage",
          options: [
            allOption("All exam types"),
            { label: "Used by exams", value: "linked" },
            { label: "Not yet used", value: "unlinked" },
          ],
        },
      ];
    case "results":
    case "dashboard":
      return [];
  }
}

function isWithinDateFilter(date: string, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "upcoming" || filter === "past") {
    const today = getLocalDateKey();
    return filter === "upcoming" ? date >= today : date < today;
  }
  const recordDate = new Date(date);
  if (Number.isNaN(recordDate.getTime())) return false;
  const days = filter === "7-days" ? 7 : filter === "30-days" ? 30 : 0;
  if (days === 0) return true;
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - days);
  return recordDate >= cutoff && recordDate <= new Date();
}

function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === value
  );
}

function getSummaryMetrics(
  module: ModuleId,
  data: PortalData,
): Array<{ label: string; value: number }> {
  const distinctCount = (values: string[]) => new Set(values).size;
  switch (module) {
    case "inquiries":
      return [
        { label: "Total inquiries", value: data.inquiries.length },
        {
          label: "Not converted",
          value: data.inquiries.filter(({ studentId }) => !studentId).length,
        },
        {
          label: "Converted",
          value: data.inquiries.filter(({ studentId }) => Boolean(studentId)).length,
        },
      ];
    case "students":
      return [
        { label: "Total students", value: data.students.length },
        {
          label: "Active",
          value: data.students.filter(({ accountState }) => accountState === "active").length,
        },
        {
          label: "Invited",
          value: data.students.filter(({ accountState }) => accountState === "invited").length,
        },
        {
          label: "Enrolled in a batch",
          value: distinctCount(data.enrollments.map(({ studentId }) => studentId)),
        },
      ];
    case "teachers":
      return [
        { label: "Total teachers", value: data.teachers.length },
        {
          label: "Active",
          value: data.teachers.filter(({ accountState }) => accountState === "active").length,
        },
        {
          label: "Invited",
          value: data.teachers.filter(({ accountState }) => accountState === "invited").length,
        },
        {
          label: "Assigned to a batch",
          value: distinctCount(
            data.teacherBatchAssignments.map(({ teacherId }) => teacherId),
          ),
        },
      ];
    case "batches":
      return [
        { label: "Total batches", value: data.batches.length },
        {
          label: "With teachers",
          value: distinctCount(
            data.teacherBatchAssignments.map(({ batchId }) => batchId),
          ),
        },
        {
          label: "Students enrolled",
          value: distinctCount(data.enrollments.map(({ studentId }) => studentId)),
        },
        {
          label: "Courses in use",
          value: distinctCount(data.batches.map(({ courseId }) => courseId)),
        },
      ];
    case "courses": {
      const coursesWithBatches = data.courses.filter((course) =>
        data.batches.some(({ courseId }) => courseId === course.id),
      ).length;
      return [
        { label: "Total courses", value: data.courses.length },
        { label: "With batches", value: coursesWithBatches },
        {
          label: "Without batches",
          value: data.courses.length - coursesWithBatches,
        },
        { label: "Related batches", value: data.batches.length },
      ];
    }
    case "attendance":
      return [
        { label: "Total sessions", value: data.attendanceSessions.length },
        { label: "Records marked", value: data.attendanceRecords.length },
        {
          label: "Present",
          value: data.attendanceRecords.filter(({ status }) => status === "present").length,
        },
        {
          label: "Absent",
          value: data.attendanceRecords.filter(({ status }) => status === "absent").length,
        },
      ];
    case "exams": {
      const examsWithResults = data.exams.filter((exam) =>
        data.examResultReferences.some(({ examId }) => examId === exam.id),
      ).length;
      return [
        { label: "Total Exams", value: data.exams.length },
        { label: "With result records", value: examsWithResults },
        {
          label: "Without result records",
          value: data.exams.length - examsWithResults,
        },
      ];
    }
    case "examTypes": {
      const linkedExamTypes = distinctCount(
        data.exams.map(({ examTypeId }) => examTypeId),
      );
      return [
        { label: "Total Exam Types", value: data.examTypes.length },
        { label: "Used by Exams", value: linkedExamTypes },
        {
          label: "Not yet used",
          value: data.examTypes.length - linkedExamTypes,
        },
      ];
    }
    case "dashboard":
    case "results":
      return [];
  }
}

function ActionButton({
  label,
  onPress,
  tone = "primary",
  compact = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  tone?: "primary" | "secondary" | "danger";
  compact?: boolean;
  disabled?: boolean;
}) {
  const { styles } = useAdminTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        styles[`button_${tone}`],
        compact && styles.buttonCompact,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          styles[`buttonText_${tone}`],
          compact && styles.buttonTextCompact,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function RecordCard({
  title,
  subtitle,
  selected,
  onPress,
}: {
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { styles } = useAdminTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.recordCard, selected && styles.recordCardSelected]}
    >
      <View style={styles.recordCopy}>
        <Text style={styles.recordTitle}>{title}</Text>
        <Text style={styles.recordSubtitle}>{subtitle || "—"}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

function pickerDate(mode: "date" | "time", value: string) {
  const date = new Date();
  if (mode === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    date.setFullYear(year, month - 1, day);
  } else if (mode === "time" && /^\d{2}:\d{2}$/.test(value)) {
    const [hours, minutes] = value.split(":").map(Number);
    date.setHours(hours, minutes, 0, 0);
  }
  return date;
}

function DateTimeField({
  label,
  mode,
  onChange,
  onClear,
  style,
  value,
}: {
  label: string;
  mode: "date" | "time";
  onChange: (value: string) => void;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
  value: string;
}) {
  const { palette, styles } = useAdminTheme();
  const [pickerOpen, setPickerOpen] = useState(false);
  const selectedDate = pickerDate(mode, value);

  function handlePickerChange(event: { type: string }, date?: Date) {
    if (event.type === "dismissed") {
      setPickerOpen(false);
      return;
    }
    if (event.type !== "set" || !date) return;
    const formatted =
      mode === "date"
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
        : `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    onChange(formatted);
    if (Platform.OS === "android") setPickerOpen(false);
  }

  const picker = (
    <DateTimePicker
      display={Platform.OS === "ios" ? "spinner" : "default"}
      mode={mode}
      onChange={handlePickerChange}
      value={selectedDate}
    />
  );

  return (
    <>
      <View style={styles.dateTimeFieldRow}>
        <Pressable
          accessibilityHint={`Opens a ${mode} picker`}
          accessibilityLabel={`${label}: ${value || "not selected"}`}
          accessibilityRole="button"
          onPress={() => setPickerOpen(true)}
          style={[styles.input, styles.dateTimeInput, style]}
        >
          <Text
            style={[
              styles.dateTimeValue,
              !value && styles.dateTimePlaceholder,
            ]}
          >
            {value || (mode === "date" ? "Select date" : "Select time")}
          </Text>
          <Ionicons
            color={palette.textMuted}
            name={mode === "date" ? "calendar-outline" : "time-outline"}
            size={18}
          />
        </Pressable>
        {value && onClear ? (
          <Pressable
            accessibilityLabel={`Clear ${label.toLocaleLowerCase()}`}
            accessibilityRole="button"
            onPress={onClear}
            style={styles.dateTimeClearButton}
          >
            <Ionicons color={palette.textMuted} name="close-circle" size={18} />
          </Pressable>
        ) : null}
      </View>
      {pickerOpen && Platform.OS === "ios" ? (
        <Modal
          animationType="fade"
          onRequestClose={() => setPickerOpen(false)}
          transparent
          visible
        >
          <View style={styles.dateTimeModalOverlay}>
            <View style={styles.dateTimeModalSheet}>
              <View style={styles.dateTimeModalHeader}>
                <Text style={styles.dateTimeModalTitle}>{label}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPickerOpen(false)}
                  style={styles.dateTimeDoneButton}
                >
                  <Text style={styles.dateTimeDoneText}>Done</Text>
                </Pressable>
              </View>
              {picker}
            </View>
          </View>
        </Modal>
      ) : pickerOpen ? (
        picker
      ) : null}
    </>
  );
}

function FormField({
  field,
  value,
  onChange,
}: {
  field: FieldConfig;
  value: string;
  onChange: (value: string) => void;
}) {
  const { palette, styles } = useAdminTheme();
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {field.label}
        {field.required ? " *" : field.optional ? " (optional)" : ""}
      </Text>
      {field.options ? (
        <ScrollView
          contentContainerStyle={styles.optionRow}
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
        >
          {field.options.map((option) => (
            <Pressable
              accessibilityLabel={`${field.label}: ${option.label}`}
              accessibilityRole="button"
              accessibilityState={{ selected: option.value === value }}
              accessibilityHint={
                field.required ? "Required field" : "Optional field"
              }
              key={`${field.key}-${option.value}`}
              onPress={() => onChange(option.value)}
              style={[
                styles.option,
                option.value === value && styles.optionSelected,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  option.value === value && styles.optionTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : field.kind === "date" || field.kind === "time" ? (
        <DateTimeField
          label={field.label}
          mode={field.kind}
          onClear={field.optional ? () => onChange("") : undefined}
          onChange={onChange}
          value={value}
        />
      ) : (
        <TextInput
          autoCapitalize={
            field.kind === "email" ||
            field.kind === "phone" ||
            field.kind === "digits" ||
            field.kind === "number" ||
            field.kind === "duration" ||
            field.kind === "password"
              ? "none"
              : "sentences"
          }
          accessibilityHint={
            field.required ? "Required field" : "Optional field"
          }
          accessibilityLabel={field.label}
          autoComplete={
            field.kind === "password" ? "new-password" : "off"
          }
          keyboardType={
            field.kind === "email"
              ? "email-address"
              : field.kind === "phone"
                ? "phone-pad"
                : field.kind === "digits" || field.kind === "duration"
                  ? "number-pad"
                  : field.kind === "number"
                  ? "decimal-pad"
                  : "default"
          }
          multiline={field.kind === "multiline"}
          onChangeText={onChange}
          placeholder={
            field.optional
              ? "Optional"
              : field.kind === "duration"
                ? "Minutes"
                : "Enter value"
          }
          placeholderTextColor={palette.textMuted}
          secureTextEntry={field.kind === "password"}
          style={[
            styles.input,
            field.kind === "multiline" && styles.inputMultiline,
          ]}
          value={value}
        />
      )}
    </View>
  );
}

export default function AdminPortal({
  onReady,
  onLogout,
  onThemeChange,
  userId,
}: {
  onReady: () => void;
  onLogout: () => void;
  onThemeChange: (theme: AdminTheme) => void;
  userId: string;
}) {
  const [portal, setPortal] = useState<PortalState>(initializePortal);
  const [activeModule, setActiveModule] = useState<ModuleId>("dashboard");
  const [themeState, setThemeState] = useState(() => {
    try {
      return { theme: readMobileAdminTheme(), error: "" };
    } catch (caught) {
      return {
        theme: "dark" as AdminTheme,
        error: `Unable to load your saved theme preference: ${getErrorMessage(caught)}`,
      };
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [headerDialog, setHeaderDialog] = useState<"notifications" | "profile" | null>(
    null,
  );
  const [receiptSelection, setReceiptSelection] = useState<{
    studentId: string;
    feeId: string;
  } | null>(null);
  const [receiptPrinting, setReceiptPrinting] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [listSearch, setListSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isBatchReportVisible, setIsBatchReportVisible] = useState(false);
  const [feeStudentPickerOpen, setFeeStudentPickerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feeMode, setFeeMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [guardianCount, setGuardianCount] = useState(1);
  const [batchCodeCustomized, setBatchCodeCustomized] = useState(false);
  const [attendanceMarks, setAttendanceMarks] = useState<
    Record<string, AttendanceStatus>
  >({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [photoPicking, setPhotoPicking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    onReady();
  }, [onReady]);

  const service = portal.service;
  const data = portal.data;
  const theme = themeState.theme;
  const themeError = themeState.error;
  const palette = palettes[theme];
  const styles = useMemo(() => createStyles(palette), [palette]);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    try {
      writeMobileAdminTheme(nextTheme);
      setThemeState({ theme: nextTheme, error: "" });
      onThemeChange(nextTheme);
    } catch (caught) {
      setThemeState((current) => ({
        ...current,
        error: `Unable to save your theme preference: ${getErrorMessage(caught)}`,
      }));
    }
  }

  async function pickProfilePhoto() {
    setError("");
    setPhotoPicking(true);
    try {
      const ImagePicker = await import("expo-image-picker");
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError(
          permission.canAskAgain
            ? "Photo library access is required to select a profile photo."
            : "Enable photo library access in Android Settings to select a profile photo.",
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) {
        setError("The selected photo could not be read. Please choose another.");
        return;
      }
      const mimeType = getProfilePhotoMimeType(asset);
      if (!isSupportedProfilePhotoMimeType(mimeType)) {
        setError("Choose a JPG, PNG, or WebP profile photo.");
        return;
      }
      const size = Math.max(
        asset.fileSize ?? 0,
        getBase64ByteLength(asset.base64),
      );
      if (size > PROFILE_PHOTO_SIZE_LIMIT) {
        setError("Profile photos must be 1 MB or smaller.");
        return;
      }
      setDraft((current) => ({
        ...current,
        photoDataUrl: `data:${mimeType};base64,${asset.base64}`,
      }));
      setNotice("Profile photo selected.");
    } catch (caught) {
      setError(`Unable to select profile photo: ${getErrorMessage(caught)}`);
    } finally {
      setPhotoPicking(false);
    }
  }

  function closeReceipt() {
    setReceiptSelection(null);
    setReceiptError("");
  }

  async function printReceipt(
    student: StudentRecord,
    fee: PortalData["feeRecords"][number],
  ) {
    if (fee.status !== "paid" || !fee.paidAt) {
      setReceiptError("Only confirmed payments can be printed as receipts.");
      return;
    }
    setReceiptPrinting(true);
    setReceiptError("");
    try {
      const Print = await import("expo-print");
      await Print.printAsync({
        html: buildFeeReceiptHtml({
          studentName: student.displayName,
          description: fee.description,
          amount: fee.amount,
          paidAt: fee.paidAt,
          receiptReference: fee.id,
        }),
      });
    } catch (caught) {
      setReceiptError(`Unable to print receipt: ${getErrorMessage(caught)}`);
    } finally {
      setReceiptPrinting(false);
    }
  }

  function closeForm() {
    setFormOpen(false);
    setFeeMode(false);
    setEditingId(null);
    setError("");
  }

  function run(action: () => void, success: string, clearSelection = false) {
    if (!service) return false;
    try {
      action();
      const nextData = readData(service);
      setPortal({ service, data: nextData, error: "" });
      setNotice(success);
      setError("");
      setFormOpen(false);
      setFeeMode(false);
      if (clearSelection) setSelectedId(null);
      return true;
    } catch (caught) {
      setError(getErrorMessage(caught));
      setNotice("");
      return false;
    }
  }

  function navigate(module: ModuleId, create = false) {
    setActiveModule(module);
    setIsBatchReportVisible(false);
    setDrawerOpen(false);
    setGlobalSearch("");
    setGlobalSearchOpen(false);
    setListSearch("");
    setFiltersOpen(false);
    setFilters({});
    setBatchCodeCustomized(false);
    setSelectedId(null);
    setEditingId(null);
    setDraft(
      module === "attendance"
        ? { date: getLocalDateKey() }
        : module === "exams"
          ? { examDate: getLocalDateKey() }
          : module === "students"
            ? {
                guardian_0_primary: "yes",
                guardian_0_canPickup: "no",
                accountState: "invited",
              }
          : {},
    );
    setGuardianCount(1);
    setFormOpen(create);
    setFeeMode(false);
    setAttendanceMarks({});
    setNotice("");
    setError("");
  }

  function startCreate() {
    setSelectedId(null);
    setEditingId(null);
    setDraft(
      activeModule === "attendance"
        ? { date: getLocalDateKey() }
        : activeModule === "exams"
          ? { examDate: getLocalDateKey() }
          : activeModule === "students"
            ? {
                guardian_0_primary: "yes",
                guardian_0_canPickup: "no",
                accountState: "invited",
              }
          : {},
    );
    setGuardianCount(1);
    setBatchCodeCustomized(false);
    setFeeMode(false);
    setFormOpen(true);
    setAttendanceMarks({});
    setError("");
    setNotice("");
  }

  function startEdit() {
    if (!data || !selectedId) return;
    setEditingId(selectedId);
    setFeeMode(false);
    setError("");
    setNotice("");
    switch (activeModule) {
      case "inquiries": {
        const record = data.inquiries.find(({ id }) => id === selectedId);
        if (!record) return;
        setDraft({
          contactName: record.contactName,
          email: record.email,
          phone: record.phone,
          gender: record.gender,
          guardianName: record.guardianName,
          guardianEmail: record.guardianEmail,
          guardianPhone: record.guardianPhone,
          guardianRelation: record.guardianRelation,
          school: record.school,
          grade: record.grade,
          source: record.source,
          preferredBatchTiming: [record.preferredBatch, record.preferredTiming]
            .filter(Boolean)
            .join(" / "),
          remarks: record.remarks,
          status: record.status,
        });
        break;
      }
      case "students": {
        const student = data.students.find(({ id }) => id === selectedId);
        if (!student) return;
        const [firstName = "", ...lastNames] = student.displayName.split(" ");
        const studentGuardians = student.guardians.length
          ? student.guardians
          : [
              {
                id: "",
                name: student.guardianName,
                relation: "Guardian",
                phone: student.guardianPhone,
                email: student.guardianEmail,
                occupation: "",
                isPrimaryContact: true,
                canPickup: false,
              },
            ];
        setGuardianCount(studentGuardians.length);
        setDraft({
          firstName,
          lastName: lastNames.join(" "),
          photoDataUrl: student.photoDataUrl,
          email: student.email,
          phone: student.phone,
          dateOfBirth: student.dateOfBirth,
          gender: student.gender,
          bloodGroup: student.bloodGroup,
          address: student.address,
          city: student.city,
          state: student.state,
          pincode: student.pincode,
          currentSchool: student.currentSchool,
          currentClass: student.currentClass,
          educationBoard: student.educationBoard,
          medium: student.medium,
          primaryCourseId: student.primaryCourseId ?? "",
          joinDate: student.joinDate,
          accountState: student.accountState,
          ...Object.fromEntries(
            studentGuardians.flatMap((guardian, index) => {
              const prefix = `guardian_${index}_`;
              return [
                [`${prefix}name`, guardian.name],
                [`${prefix}relation`, guardian.relation],
                [`${prefix}phone`, guardian.phone],
                [`${prefix}email`, guardian.email],
                [`${prefix}occupation`, guardian.occupation],
                [`${prefix}primary`, guardian.isPrimaryContact ? "yes" : "no"],
                [`${prefix}canPickup`, guardian.canPickup ? "yes" : "no"],
              ];
            }),
          ),
        });
        break;
      }
      case "teachers": {
        const record = data.teachers.find(({ id }) => id === selectedId);
        if (!record) return;
        setDraft({
          firstName: record.displayName.split(" ")[0] ?? "",
          lastName: record.displayName.split(" ").slice(1).join(" "),
          photoDataUrl: record.photoDataUrl,
          email: record.email,
          phone: record.phone,
          employeeId: record.employeeId,
          employmentType: record.employmentType,
          joiningDate: record.joiningDate,
          specialization: record.specialization,
          biography: record.biography,
          accountState: record.accountState,
        });
        break;
      }
      case "batches": {
        const record = data.batches.find(({ id }) => id === selectedId);
        if (!record) return;
        setBatchCodeCustomized(true);
        setDraft({
          name: record.name,
          courseId: record.courseId,
          code: record.code,
          description: record.description,
          startDate: record.startDate,
          endDate: record.endDate,
          capacity: String(record.capacity),
        });
        break;
      }
      case "courses": {
        const record = data.courses.find(({ id }) => id === selectedId);
        if (!record) return;
        setDraft({
          name: record.name,
          code: record.code,
          category: record.category,
          academicClass: record.academicClass ?? "",
          board: record.board ?? "",
          medium: record.medium ?? "",
          entrancePreparation: record.entrancePreparation ?? "",
          subjects: (record.subjects ?? []).join(", "),
          monthlyFee:
            record.monthlyFee === undefined ? "" : String(record.monthlyFee),
          yearlyFee:
            record.yearlyFee === undefined ? "" : String(record.yearlyFee),
          duration: record.duration,
          sessionCount: String(record.sessionCount),
          description: record.description,
        });
        break;
      }
      case "exams": {
        const record = data.exams.find(({ id }) => id === selectedId);
        if (!record) return;
        setDraft({
          examTypeId: record.examTypeId,
          batchId: record.batchId ?? "",
          name: record.name,
          courseId: record.courseId,
          examDate: record.examDate,
          startTime: record.startTime,
          durationMinutes: String(record.durationMinutes),
          totalMarks: String(record.totalMarks),
          passingMarks: String(record.passingMarks),
          venue: record.venue,
          instructions: record.instructions,
        });
        break;
      }
      case "examTypes": {
        const record = data.examTypes.find(({ id }) => id === selectedId);
        if (!record) return;
        setDraft({ name: record.name });
        break;
      }
      case "attendance":
      case "dashboard":
        return;
    }
    setFormOpen(true);
  }

  async function submitForm() {
    if (!service || !data) return;
    const value = (key: string) => draft[key]?.trim() ?? "";
    const editing = editingId;
    const requiredField = formFields.find(
      (field) => field.required && !value(field.key),
    );
    if (requiredField) {
      setError(`${requiredField.label} is required.`);
      return;
    }
    const emailFields = ["email", "guardianEmail"];
    if (
      emailFields.some(
        (key) =>
          value(key) &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value(key)),
      )
    ) {
      setError("Enter a valid email address.");
      return;
    }
    if (activeModule === "teachers") {
      const password = value("password");
      if (password) {
        const passwordError = validateLocalPassword(password);
        if (passwordError) {
          setError(passwordError);
          return;
        }
        if (password !== value("confirmPassword")) {
          setError("Passwords do not match.");
          return;
        }
      }
      const currentTeacher = editing
        ? data.teachers.find(({ id }) => id === editing)
        : undefined;
      if (
        currentTeacher &&
        normalizeLocalUserId(currentTeacher.email) !==
          normalizeLocalUserId(value("email")) &&
        !password
      ) {
        setError("Set a new password when changing the Teacher email.");
        return;
      }
    }
    if (value("pincode") && !/^\d{6}$/.test(value("pincode"))) {
      setError("Enter a six-digit pincode.");
      return;
    }
    if (activeModule === "students" && !feeMode) {
      const primaryGuardianCount = Array.from(
        { length: guardianCount },
        (_, index) => draft[`guardian_${index}_primary`] === "yes",
      ).filter(Boolean).length;
      if (primaryGuardianCount !== 1) {
        setError("Select exactly one primary guardian contact.");
        return;
      }
    }
    if (
      activeModule === "batches" &&
      (!Number.isInteger(Number(value("capacity"))) ||
        Number(value("capacity")) < 1 ||
        Number(value("capacity")) > 1000)
    ) {
      setError("Capacity must be between 1 and 1000.");
      return;
    }
    if (activeModule === "students" && feeMode && selectedId) {
      run(
        () =>
          service.fees.create(selectedId, {
            description: value("description"),
            amount: value("amount"),
          }),
        "Fee recorded.",
      );
      return;
    }

    switch (activeModule) {
      case "inquiries": {
        const input: CreateInquiryInput = {
          contactName: value("contactName"),
          email: value("email"),
          phone: value("phone"),
          gender: value("gender"),
          guardianName: value("guardianName"),
          guardianPhone: value("guardianPhone"),
          guardianEmail: value("guardianEmail"),
          guardianRelation: value("guardianRelation"),
          school: value("school"),
          grade: value("grade"),
          source: value("source"),
          preferredBatch: value("preferredBatchTiming").split(" / ")[0] ?? "",
          preferredTiming:
            value("preferredBatchTiming").split(" / ").slice(1).join(" / "),
          remarks: value("remarks"),
          ...(editing && draft.status
            ? { status: draft.status as InquiryStatus }
            : {}),
        };
        run(
          () =>
            editing
              ? service.inquiries.update(editing, input)
              : service.inquiries.create(input),
          editing ? "Enquiry updated." : "Enquiry recorded.",
        );
        break;
      }
      case "students": {
        const guardians = Array.from({ length: guardianCount }, (_, index) => {
          const prefix = `guardian_${index}_`;
          return {
            id: `mobile-${Date.now()}-${index}`,
            name: value(`${prefix}name`),
            relation: value(`${prefix}relation`),
            phone: value(`${prefix}phone`),
            email: value(`${prefix}email`),
            occupation: value(`${prefix}occupation`),
            isPrimaryContact: draft[`${prefix}primary`] === "yes",
            canPickup: draft[`${prefix}canPickup`] === "yes",
          };
        });
        const primaryGuardian =
          guardians.find(({ isPrimaryContact }) => isPrimaryContact) ??
          guardians[0];
        const input: CreatePersonInput = {
          displayName: `${value("firstName")} ${value("lastName")}`.trim(),
          photoDataUrl: draft.photoDataUrl ?? "",
          email: value("email"),
          phone: value("phone"),
          dateOfBirth: value("dateOfBirth"),
          gender: value("gender"),
          bloodGroup: value("bloodGroup"),
          address: [
            value("address"),
            value("city"),
            value("state"),
            value("pincode"),
          ]
            .filter(Boolean)
            .join(", "),
          city: value("city"),
          state: value("state"),
          pincode: value("pincode"),
          currentSchool: value("currentSchool"),
          currentClass: value("currentClass"),
          educationBoard: value("educationBoard"),
          medium: value("medium"),
          primaryCourseId: value("primaryCourseId"),
          joinDate: value("joinDate"),
          guardians,
          guardianName: primaryGuardian.name,
          guardianPhone: primaryGuardian.phone,
          guardianEmail: primaryGuardian.email,
          accountState:
            draft.accountState === "suspended"
              ? "suspended"
              : draft.accountState === "invited"
                ? "invited"
                : "invited",
        };
        run(
          () =>
            editing
              ? service.students.update(editing, input)
              : service.students.create(input),
          editing ? "Student updated." : "Student added.",
        );
        break;
      }
      case "teachers": {
        const input: CreatePersonInput = {
          displayName: `${value("firstName")} ${value("lastName")}`.trim(),
          photoDataUrl: draft.photoDataUrl ?? "",
          email: value("email"),
          phone: value("phone"),
          employeeId: value("employeeId"),
          specialization: value("specialization"),
          employmentType: value("employmentType"),
          joiningDate: value("joiningDate"),
          biography: value("biography"),
          accountState:
            value("accountState") === "active"
              ? "active"
              : value("accountState") === "suspended"
                ? "suspended"
                : "invited",
        };
        setIsSaving(true);
        try {
          const previousTeacher = editing
            ? service.teachers.get(editing)
            : null;
          const verifier = value("password")
            ? await createPasswordVerifier(
                value("password"),
                mobileSecureRandomBytes,
              )
            : null;
          const teacher = previousTeacher
            ? service.teachers.update(previousTeacher.id, input)
            : service.teachers.create(input);
          try {
            if (verifier) {
              await saveTeacherPasswordVerifier(
                createMobileCredentialStorage(),
                service,
                teacher.id,
                verifier,
              );
            }
          } catch (caught) {
            try {
              if (previousTeacher) {
                service.teachers.update(previousTeacher.id, previousTeacher);
              } else {
                service.teachers.delete(teacher.id);
              }
            } catch (rollbackError) {
              throw new Error(
                `Teacher credentials could not be saved (${getErrorMessage(caught)}), and the Teacher record could not be restored (${getErrorMessage(rollbackError)}).`,
                { cause: rollbackError },
              );
            }
            throw caught;
          }
          run(
            () => undefined,
            editing ? "Teacher updated." : "Teacher added.",
          );
        } catch (caught) {
          setError(getErrorMessage(caught));
          setNotice("");
        } finally {
          setIsSaving(false);
        }
        break;
      }
      case "batches": {
        const input: CreateBatchInput = {
          name: value("name"),
          courseId: value("courseId"),
          code: value("code"),
          startDate: value("startDate"),
          endDate: value("endDate"),
          capacity: Number(value("capacity")),
          description: value("description"),
        };
        run(
          () =>
            editing
              ? service.batches.update(editing, input)
              : service.batches.create(input),
          editing ? "Batch updated." : "Batch created.",
        );
        break;
      }
      case "courses": {
        const input: CreateCourseInput = {
          name: value("name"),
          code: value("code"),
          category: value("category"),
          academicClass: value("academicClass"),
          board: value("board"),
          medium: value("medium"),
          entrancePreparation: value("entrancePreparation"),
          subjects: value("subjects")
            .split(",")
            .map((subject) => subject.trim())
            .filter(Boolean),
          monthlyFee: draft.monthlyFee ? Number(draft.monthlyFee) : undefined,
          yearlyFee: draft.yearlyFee ? Number(draft.yearlyFee) : undefined,
          duration: value("duration"),
          ...(draft.sessionCount
            ? { sessionCount: Number(draft.sessionCount) }
            : {}),
          description: value("description"),
        };
        run(
          () =>
            editing
              ? service.courses.update(editing, input)
              : service.courses.create(input),
          editing ? "Course updated." : "Course created.",
        );
        break;
      }
      case "attendance": {
        let sessionId = "";
        const succeeded = run(() => {
          const session = service.attendanceSessions.create({
            batchId: value("batchId"),
            date: value("date"),
            startTime: value("startTime"),
            endTime: value("endTime"),
            topic: value("topic"),
            notes: value("notes"),
          });
          sessionId = session.id;
        }, "Attendance session created. Mark the enrolled students below.");
        if (succeeded) setSelectedId(sessionId);
        break;
      }
      case "exams": {
        const input: CreateExamInput = {
          examTypeId: value("examTypeId"),
          batchId: value("batchId") || null,
          name: value("name"),
          courseId: value("courseId"),
          examDate: value("examDate"),
          startTime: value("startTime"),
          durationMinutes: Number(value("durationMinutes")),
          totalMarks: Number(value("totalMarks")),
          passingMarks: Number(value("passingMarks")),
          venue: value("venue"),
          instructions: value("instructions"),
        };
        run(
          () =>
            editing
              ? service.exams.update(editing, input)
              : service.exams.create(input),
          editing ? "Exam updated." : "Exam scheduled.",
        );
        break;
      }
      case "examTypes": {
        const input: CreateExamTypeInput = { name: value("name") };
        run(
          () =>
            editing
              ? service.examTypes.update(editing, input)
              : service.examTypes.create(input),
          editing ? "Exam type updated." : "Exam type added.",
        );
        break;
      }
      case "dashboard":
        break;
    }
  }

  function selectRecord(id: string) {
    setSelectedId(id);
    setFormOpen(false);
    setFeeMode(false);
    setEditingId(null);
    setNotice("");
    setError("");
    if (activeModule === "attendance" && data) {
      setAttendanceMarks(
        Object.fromEntries(
          data.attendanceRecords
            .filter((record) => record.sessionId === id)
            .map((record) => [record.studentId, record.status]),
        ),
      );
    }
  }

  function getVisibleRecordIds() {
    if (!data) return [];
    const query = listSearch.trim().toLocaleLowerCase();
    const filterValue = (key: string) => filters[key] ?? "all";
    const dateFrom = filterValue("dateFrom");
    const dateTo = filterValue("dateTo");
    const invalidAttendanceDateRange =
      activeModule === "attendance" &&
      ((dateFrom !== "all" && !isValidDateKey(dateFrom)) ||
        (dateTo !== "all" && !isValidDateKey(dateTo)) ||
        (dateFrom !== "all" && dateTo !== "all" && dateFrom > dateTo));
    const matchesText = (...values: Array<string | number | null | undefined>) =>
      !query ||
      values
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLocaleLowerCase()
        .includes(query);

    switch (activeModule) {
      case "inquiries":
        return data.inquiries
          .filter(
            (record) =>
              matchesText(
                record.contactName,
                record.email,
                record.phone,
                record.guardianName,
                record.guardianPhone,
                record.source,
                record.remarks,
              ) &&
              (filterValue("status") === "all" ||
                record.status === filterValue("status")) &&
              (filterValue("source") === "all" ||
                record.source === filterValue("source")) &&
              (filterValue("conversion") === "all" ||
                (filterValue("conversion") === "converted"
                  ? Boolean(record.studentId)
                  : !record.studentId)) &&
              isWithinDateFilter(record.createdAt, filterValue("period")),
          )
          .map(({ id }) => id);
      case "students":
        return data.students
          .filter((record) => {
            const enrolled = data.enrollments.some(
              ({ studentId }) => studentId === record.id,
            );
            return (
              matchesText(
                record.displayName,
                record.email,
                record.phone,
                record.admissionNumber,
                record.currentClass,
              ) &&
              (filterValue("accountState") === "all" ||
                record.accountState === filterValue("accountState")) &&
              (filterValue("enrollment") === "all" ||
                (filterValue("enrollment") === "enrolled"
                  ? enrolled
                  : !enrolled))
            );
          })
          .map(({ id }) => id);
      case "teachers":
        return data.teachers
          .filter((record) => {
            const assigned = data.teacherBatchAssignments.some(
              ({ teacherId }) => teacherId === record.id,
            );
            return (
              matchesText(
                record.displayName,
                record.email,
                record.phone,
                record.employeeId,
                record.specialization,
              ) &&
              (filterValue("accountState") === "all" ||
                record.accountState === filterValue("accountState")) &&
              (filterValue("employmentType") === "all" ||
                record.employmentType === filterValue("employmentType")) &&
              (filterValue("assignment") === "all" ||
                (filterValue("assignment") === "assigned"
                  ? assigned
                  : !assigned))
            );
          })
          .map(({ id }) => id);
      case "batches":
        return data.batches
          .filter((record) => {
            const course = data.courses.find(
              ({ id }) => id === record.courseId,
            );
            const assigned = data.teacherBatchAssignments.some(
              ({ batchId }) => batchId === record.id,
            );
            const enrolled = data.enrollments.some(
              ({ batchId }) => batchId === record.id,
            );
            const teacherNames = data.teacherBatchAssignments
              .filter(({ batchId }) => batchId === record.id)
              .map(({ teacherId }) =>
                data.teachers.find(({ id }) => id === teacherId)?.displayName,
              );
            const studentNames = data.enrollments
              .filter(({ batchId }) => batchId === record.id)
              .flatMap(({ studentId }) => {
                const student = data.students.find(({ id }) => id === studentId);
                return student ? [student.displayName, student.email] : [];
              });
            return (
              matchesText(
                record.name,
                record.code,
                record.description,
                course?.name,
                ...teacherNames,
                ...studentNames,
              ) &&
              (filterValue("courseId") === "all" ||
                record.courseId === filterValue("courseId")) &&
              (filterValue("assignment") === "all" ||
                (filterValue("assignment") === "assigned"
                  ? assigned
                  : !assigned)) &&
              (filterValue("enrollment") === "all" ||
                (filterValue("enrollment") === "enrolled"
                  ? enrolled
                  : !enrolled))
            );
          })
          .map(({ id }) => id);
      case "courses":
        return data.courses
          .filter(
            (record) => {
              const relatedBatches = data.batches.filter(
                ({ courseId }) => courseId === record.id,
              );
              return (
                matchesText(
                  record.name,
                  record.code,
                  record.category,
                  record.academicClass ?? "",
                  record.board ?? "",
                  record.medium ?? "",
                  record.entrancePreparation ?? "",
                  record.description,
                  ...(record.subjects ?? []),
                  ...relatedBatches.map(({ name }) => name),
                ) &&
                (filterValue("category") === "all" ||
                  record.category === filterValue("category")) &&
                  (filterValue("academicClass") === "all" ||
                    record.academicClass === filterValue("academicClass")) &&
                  (filterValue("board") === "all" ||
                    record.board === filterValue("board")) &&
                  (filterValue("medium") === "all" ||
                    record.medium === filterValue("medium")) &&
                  (filterValue("entrancePreparation") === "all" ||
                    record.entrancePreparation === filterValue("entrancePreparation")) &&
                (filterValue("batchRelationship") === "all" ||
                  (filterValue("batchRelationship") === "with-batches"
                    ? relatedBatches.length > 0
                    : relatedBatches.length === 0))
              );
            },
          )
          .map(({ id }) => id);
      case "attendance":
        if (invalidAttendanceDateRange) return [];
        return data.attendanceSessions
          .filter((record) => {
            const batchName = data.batches.find(
              ({ id }) => id === record.batchId,
            )?.name;
            const studentNames = data.enrollments
              .filter(({ batchId }) => batchId === record.batchId)
              .flatMap(({ studentId }) => {
                const student = data.students.find(({ id }) => id === studentId);
                return student ? [student.displayName, student.email] : [];
              });
            const markedStudentNames = data.attendanceRecords
              .filter(({ sessionId }) => sessionId === record.id)
              .flatMap(({ studentId }) => {
                const student = data.students.find(({ id }) => id === studentId);
                return student ? [student.displayName, student.email] : [];
              });
            return (
              matchesText(
                record.topic,
                record.notes,
                record.date,
                batchName,
                ...studentNames,
                ...markedStudentNames,
              ) &&
              (filterValue("batchId") === "all" ||
                record.batchId === filterValue("batchId")) &&
              (dateFrom === "all" || record.date >= dateFrom) &&
              (dateTo === "all" || record.date <= dateTo)
            );
          })
          .map(({ id }) => id);
      case "exams":
        return data.exams
          .filter((record) => {
            const examType = data.examTypes.find(
              ({ id }) => id === record.examTypeId,
            );
            const course = data.courses.find(
              ({ id }) => id === record.courseId,
            );
            const batch = data.batches.find(
              ({ id }) => id === record.batchId,
            );
            return (
              matchesText(
                record.name,
                record.venue,
                record.instructions,
                examType?.name,
                course?.name,
                batch?.name,
              ) &&
              (filterValue("status") === "all" ||
                getExamStatus(record, new Date()) === filterValue("status")) &&
              (filterValue("examTypeId") === "all" ||
                record.examTypeId === filterValue("examTypeId")) &&
              (filterValue("batchId") === "all" ||
                record.batchId === filterValue("batchId"))
            );
          })
          .map(({ id }) => id);
      case "examTypes":
        return data.examTypes
          .filter((record) => {
            const linkedExams = data.exams.filter(
              ({ examTypeId }) => examTypeId === record.id,
            );
            const linked = linkedExams.length > 0;
            return (
              matchesText(
                record.name,
                record.description,
                ...linkedExams.flatMap((exam) => [
                  exam.name,
                  data.batches.find(({ id }) => id === exam.batchId)?.name ??
                    "No Batch",
                ]),
              ) &&
              (filterValue("usage") === "all" ||
                (filterValue("usage") === "linked" ? linked : !linked))
            );
          })
          .map(({ id }) => id);
      case "results":
      case "dashboard":
        return [];
    }
  }

  function renderRecords() {
    if (!data) return null;
    const selected = (id: string) => selectedId === id;
    const visibleIds = new Set(getVisibleRecordIds());
    switch (activeModule) {
      case "inquiries":
        return data.inquiries.filter(({ id }) => visibleIds.has(id)).map((record) => (
          <RecordCard
            key={record.id}
            onPress={() => selectRecord(record.id)}
            selected={selected(record.id)}
            subtitle={`${statusLabel(record.status)} · ${record.phone || record.email}`}
            title={record.contactName}
          />
        ));
      case "students":
        return data.students.filter(({ id }) => visibleIds.has(id)).map((record) => (
            <RecordCard
              key={record.id}
              onPress={() => selectRecord(record.id)}
              selected={selected(record.id)}
              subtitle={`${record.accountState} · ${record.currentClass || record.email || "Student"} · ${data.courses.find(({ id }) => id === record.primaryCourseId)?.name ?? "No primary course"}`}
              title={record.displayName}
            />
          ));
      case "teachers":
        return data.teachers.filter(({ id }) => visibleIds.has(id)).map((record) => (
            <RecordCard
              key={record.id}
              onPress={() => selectRecord(record.id)}
              selected={selected(record.id)}
              subtitle={`${record.specialization || "Teacher"} · ${record.email || record.phone || "No contact"}`}
              title={record.displayName}
            />
          ));
      case "batches":
        return data.batches.filter(({ id }) => visibleIds.has(id)).map((record) => (
          <RecordCard
            key={record.id}
            onPress={() => selectRecord(record.id)}
            selected={selected(record.id)}
            subtitle={`${data.courses.find(({ id }) => id === record.courseId)?.name ?? "Course"} · ${record.code || "No code"}`}
            title={record.name}
          />
        ));
      case "courses":
        return data.courses.filter(({ id }) => visibleIds.has(id)).map((record) => (
          <RecordCard
            key={record.id}
            onPress={() => selectRecord(record.id)}
            selected={selected(record.id)}
            subtitle={[
              record.academicClass,
              record.board,
              record.medium,
              formatCourseFeeSchedule(record),
            ]
              .filter(Boolean)
              .join(" · ")}
            title={record.name}
          />
        ));
      case "attendance":
        return [...data.attendanceSessions]
          .filter(({ id }) => visibleIds.has(id))
          .sort((left, right) => right.date.localeCompare(left.date))
          .map((record) => (
            <RecordCard
              key={record.id}
              onPress={() => selectRecord(record.id)}
              selected={selected(record.id)}
              subtitle={`${record.date} · ${data.batches.find(({ id }) => id === record.batchId)?.name ?? "Batch"}`}
              title={record.topic || "Attendance session"}
            />
          ));
      case "exams":
        return [...data.exams]
          .filter(({ id }) => visibleIds.has(id))
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
          .map((record) => (
            <RecordCard
              key={record.id}
              onPress={() => selectRecord(record.id)}
              selected={selected(record.id)}
              subtitle={`${record.examDate} · ${data.examTypes.find(({ id }) => id === record.examTypeId)?.name ?? "Exam"}`}
              title={record.name}
            />
          ));
      case "examTypes":
        return data.examTypes.filter(({ id }) => visibleIds.has(id)).map((record) => (
          <RecordCard
            key={record.id}
            onPress={() => selectRecord(record.id)}
            selected={selected(record.id)}
            subtitle={`${data.exams.filter(({ examTypeId }) => examTypeId === record.id).length} exams`}
            title={record.name}
          />
        ));
      case "results":
      case "dashboard":
        return null;
    }
  }

  function renderSelectedDetails() {
    if (!data || !service || !selectedId) return null;
    const panelActions = () => (
      <View style={styles.actionRow}>
        <ActionButton label="Edit" onPress={startEdit} tone="secondary" />
      </View>
    );

    switch (activeModule) {
      case "inquiries": {
        const record = data.inquiries.find(({ id }) => id === selectedId);
        if (!record) return null;
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Enquiry details</Text>
            <Text style={styles.detailText}>
              {record.email || "No email"} · {record.phone || "No phone"}
            </Text>
            <Text style={styles.detailText}>
              {record.school || "School not provided"} · {record.grade || "Class not provided"}
            </Text>
            <Text style={styles.detailText}>
              Guardian: {record.guardianName || "Not provided"} ·{" "}
              {record.guardianPhone || "No phone"}
            </Text>
            {record.source ? (
              <Text style={styles.detailText}>Source: {record.source}</Text>
            ) : null}
            {record.remarks ? (
              <Text style={styles.detailText}>{record.remarks}</Text>
            ) : null}
            <Text style={styles.fieldLabel}>Update status</Text>
            <View style={styles.optionWrap}>
              {inquiryStatuses.map((status) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: record.status === status }}
                  key={status}
                  onPress={() =>
                    run(
                      () => service.inquiries.update(record.id, { status }),
                      "Enquiry status updated.",
                    )
                  }
                  style={[
                    styles.option,
                    record.status === status && styles.optionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      record.status === status && styles.optionTextSelected,
                    ]}
                  >
                    {statusLabel(status)}
                  </Text>
                </Pressable>
              ))}
            </View>
            {record.studentId ? (
              <Text style={styles.successText}>Linked to a student record.</Text>
            ) : (
              <ActionButton
                label="Convert to student"
                onPress={() =>
                  run(
                    () => service.inquiries.convertToStudent(record.id),
                    "Enquiry converted to a student.",
                  )
                }
              />
            )}
            {panelActions()}
          </View>
        );
      }
      case "students": {
        const student = data.students.find(({ id }) => id === selectedId);
        if (!student) return null;
        const primaryCourse = data.courses.find(
          ({ id }) => id === student.primaryCourseId,
        );
        const fees = service.fees.listForStudent(student.id);
        const openFeeForm = () => {
          setDraft({});
          setFeeMode(true);
          setFormOpen(true);
          setEditingId(null);
        };
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Student details</Text>
            {student.photoDataUrl ? (
              <Image
                accessibilityLabel={`${student.displayName} profile photo`}
                resizeMode="cover"
                source={{ uri: student.photoDataUrl }}
                style={styles.profilePhotoDetail}
              />
            ) : null}
            <Text style={styles.detailText}>
              {student.email || "No email"} · {student.phone || "No phone"}
            </Text>
            <Text style={styles.detailText}>
              {student.currentClass || "Class not set"} ·{" "}
              {student.educationBoard || "Board not set"}
            </Text>
            <Text style={styles.detailText}>
              Teaching language: {student.medium || "Not set"}
            </Text>
            <Text style={styles.detailText}>
              Primary course: {primaryCourse?.name || "Not selected"}
            </Text>
            {primaryCourse ? (
              <Text style={styles.detailText}>
                Course fee schedule: {formatCourseFeeSchedule(primaryCourse)}
              </Text>
            ) : null}
            <Text style={styles.detailText}>
              {student.gender || "Gender not set"} ·{" "}
              {student.dateOfBirth || "Date of birth not set"}
            </Text>
            <Text style={styles.detailText}>
              Guardian: {student.guardianName || "Not provided"} ·{" "}
              {student.guardianPhone || "No phone"}
            </Text>
            {student.guardians.map((guardian) => (
              <Text key={guardian.id} style={styles.detailText}>
                {guardian.name} · {guardian.relation} · {guardian.phone}
                {guardian.isPrimaryContact ? " · Primary" : ""}
              </Text>
            ))}
            {panelActions()}
            <View style={styles.sectionDivider} />
            <View style={styles.sectionHeadingRow}>
              <Text style={styles.sectionTitle}>Fees</Text>
              <ActionButton
                compact
                label="Add fee"
                onPress={openFeeForm}
                tone="secondary"
              />
            </View>
            {fees.length === 0 ? (
              <Text style={styles.emptyText}>No fee records yet.</Text>
            ) : (
              fees.map((fee) => (
                <View key={fee.id} style={styles.inlineRow}>
                  <View style={styles.recordCopy}>
                    <Text style={styles.recordTitle}>{fee.description}</Text>
                    <Text style={styles.recordSubtitle}>
                      ₹{fee.amount} · {fee.status}
                    </Text>
                  </View>
                  {fee.status === "unpaid" && (
                    <ActionButton
                      compact
                      label="Confirm paid"
                      onPress={() =>
                        run(
                          () => service.fees.confirmPayment(fee.id),
                          "Payment confirmed.",
                        )
                      }
                    />
                  )}
                  {fee.status === "paid" && (
                    <ActionButton
                      compact
                      label="Receipt"
                      onPress={() => {
                        setReceiptError("");
                        setReceiptSelection({
                          studentId: student.id,
                          feeId: fee.id,
                        });
                      }}
                      tone="secondary"
                    />
                  )}
                </View>
              ))
            )}
            <View style={styles.sectionDivider} />
            <Text style={styles.sectionTitle}>Batch enrollment</Text>
            {data.batches.length === 0 ? (
              <Text style={styles.emptyText}>No batches are available yet.</Text>
            ) : (
              data.batches.map((batch) => {
                const enrollment = data.enrollments.find(
                  (item) =>
                    item.studentId === student.id && item.batchId === batch.id,
                );
                return (
                  <View key={batch.id} style={styles.inlineRow}>
                    <View style={styles.recordCopy}>
                      <Text style={styles.recordTitle}>{batch.name}</Text>
                      <Text style={styles.recordSubtitle}>
                        {data.courses.find(({ id }) => id === batch.courseId)?.name ??
                          "Course"}
                      </Text>
                    </View>
                    <ActionButton
                      compact
                      label={enrollment ? "Remove" : "Enroll"}
                      onPress={() =>
                        run(
                          () =>
                            enrollment
                              ? service.enrollments.delete(enrollment.id)
                              : service.enrollments.create(student.id, batch.id),
                          enrollment ? "Student removed." : "Student enrolled.",
                        )
                      }
                      tone="secondary"
                    />
                  </View>
                );
              })
            )}
          </View>
        );
      }
      case "teachers": {
        const teacher = data.teachers.find(({ id }) => id === selectedId);
        if (!teacher) return null;
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Teacher details</Text>
            {teacher.photoDataUrl ? (
              <Image
                accessibilityLabel={`${teacher.displayName} profile photo`}
                resizeMode="cover"
                source={{ uri: teacher.photoDataUrl }}
                style={styles.profilePhotoDetail}
              />
            ) : null}
            <Text style={styles.detailText}>
              {teacher.email || "No email"} · {teacher.phone || "No phone"}
            </Text>
            <Text style={styles.detailText}>
              {teacher.employeeId || "No employee ID"} ·{" "}
              {teacher.employmentType || "Employment type not set"}
            </Text>
            <Text style={styles.detailText}>
              {teacher.specialization || "Specialization not set"} ·{" "}
              {teacher.joiningDate || "Joining date not set"}
            </Text>
            {teacher.biography ? (
              <Text style={styles.detailText}>{teacher.biography}</Text>
            ) : null}
            {panelActions()}
            <View style={styles.sectionDivider} />
            <Text style={styles.sectionTitle}>Batch assignments</Text>
            {data.batches.map((batch) => {
              const assigned = data.teacherBatchAssignments.some(
                (item) =>
                  item.teacherId === teacher.id && item.batchId === batch.id,
              );
              return (
                <View key={batch.id} style={styles.inlineRow}>
                  <Text style={styles.recordTitle}>{batch.name}</Text>
                  <ActionButton
                    compact
                    label={assigned ? "Unassign" : "Assign"}
                    onPress={() =>
                      run(
                        () =>
                          assigned
                            ? service.teacherBatchAssignments.remove(
                                teacher.id,
                                batch.id,
                              )
                            : service.teacherBatchAssignments.assign(
                                teacher.id,
                                batch.id,
                              ),
                        assigned ? "Teacher unassigned." : "Teacher assigned.",
                      )
                    }
                    tone="secondary"
                  />
                </View>
              );
            })}
          </View>
        );
      }
      case "batches": {
        const batch = data.batches.find(({ id }) => id === selectedId);
        if (!batch) return null;
        const batchCourse = data.courses.find(
          ({ id }) => id === batch.courseId,
        );
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Batch details</Text>
            <Text style={styles.detailText}>
              Course: {batchCourse?.name ?? "—"}
            </Text>
            <Text style={styles.detailText}>
              Course fee schedule:{" "}
              {batchCourse
                ? formatCourseFeeSchedule(batchCourse)
                : "No course selected"}
            </Text>
            <Text style={styles.detailText}>
              Code: {batch.code || "—"} · Capacity: {batch.capacity}
            </Text>
            <Text style={styles.detailText}>
              {batch.startDate || "Start date not set"} –{" "}
              {batch.endDate || "No end date"}
            </Text>
            {batch.description ? (
              <Text style={styles.detailText}>{batch.description}</Text>
            ) : null}
            {panelActions()}
            <View style={styles.sectionDivider} />
            <Text style={styles.sectionTitle}>Enroll students</Text>
            {data.students.map((student) => {
                const enrollment = data.enrollments.find(
                  (item) =>
                    item.studentId === student.id && item.batchId === batch.id,
                );
                return (
                  <View key={student.id} style={styles.inlineRow}>
                    <Text style={styles.recordTitle}>{student.displayName}</Text>
                    <ActionButton
                      compact
                      label={enrollment ? "Remove" : "Enroll"}
                      onPress={() =>
                        run(
                          () =>
                            enrollment
                              ? service.enrollments.delete(enrollment.id)
                              : service.enrollments.create(
                                  student.id,
                                  batch.id,
                                ),
                          enrollment ? "Student removed." : "Student enrolled.",
                          false,
                        )
                      }
                      tone="secondary"
                    />
                  </View>
                );
              })}
            <View style={styles.sectionDivider} />
            <Text style={styles.sectionTitle}>Assigned teachers</Text>
            {data.teachers.map((teacher) => {
                const assigned = data.teacherBatchAssignments.some(
                  (item) =>
                    item.teacherId === teacher.id && item.batchId === batch.id,
                );
                return (
                  <View key={teacher.id} style={styles.inlineRow}>
                    <Text style={styles.recordTitle}>{teacher.displayName}</Text>
                    <ActionButton
                      compact
                      label={assigned ? "Unassign" : "Assign"}
                      onPress={() =>
                        run(
                          () =>
                            assigned
                              ? service.teacherBatchAssignments.remove(
                                  teacher.id,
                                  batch.id,
                                )
                              : service.teacherBatchAssignments.assign(
                                  teacher.id,
                                  batch.id,
                                ),
                          assigned ? "Teacher unassigned." : "Teacher assigned.",
                          false,
                        )
                      }
                      tone="secondary"
                    />
                  </View>
                );
              })}
          </View>
        );
      }
      case "courses": {
        const course = data.courses.find(({ id }) => id === selectedId);
        if (!course) return null;
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Course details</Text>
            <Text style={styles.detailText}>
              {course.academicClass || "Class not set"} ·{" "}
              {course.board || "Board not set"} · {course.medium || "Medium not set"}
            </Text>
            <Text style={styles.detailText}>
              Stream / category: {course.category || "—"}
            </Text>
            <Text style={styles.detailText}>
              Entrance preparation: {course.entrancePreparation || "Not set"}
            </Text>
            <Text style={styles.detailText}>
              Subjects: {course.subjects?.join(", ") || "Not set"}
            </Text>
            <Text style={styles.detailText}>
              Fee schedule: {formatCourseFeeSchedule(course)}
            </Text>
            <Text style={styles.detailText}>
              Duration: {course.duration || "Not set"} ·{" "}
              Code: {course.code || "—"} · {course.sessionCount} sessions
            </Text>
            {course.description ? (
              <Text style={styles.detailText}>{course.description}</Text>
            ) : null}
            {panelActions()}
            <View style={styles.sectionDivider} />
            <Text style={styles.sectionTitle}>Related batches</Text>
            {data.batches.filter(({ courseId }) => courseId === course.id).length
              ? data.batches
                  .filter(({ courseId }) => courseId === course.id)
                  .map((batch) => (
                    <Text key={batch.id} style={styles.detailText}>
                      {batch.name} · {batch.code || "No code"}
                    </Text>
                  ))
              : <Text style={styles.emptyText}>No batches use this course yet.</Text>}
          </View>
        );
      }
      case "attendance": {
        const session = data.attendanceSessions.find(
          ({ id }) => id === selectedId,
        );
        if (!session) return null;
        const enrolledStudents = data.enrollments
          .filter(({ batchId }) => batchId === session.batchId)
          .map(({ studentId }) =>
            data.students.find(({ id }) => id === studentId),
          )
          .filter((student): student is NonNullable<typeof student> =>
            Boolean(student),
          );
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Mark attendance</Text>
            <Text style={styles.detailText}>
              {session.date} ·{" "}
              {data.batches.find(({ id }) => id === session.batchId)?.name ??
                "Batch"}
            </Text>
            <Text style={styles.detailText}>
              {session.startTime || "Time not set"}
              {session.endTime ? ` – ${session.endTime}` : ""}
              {session.topic ? ` · ${session.topic}` : ""}
            </Text>
            {session.notes ? (
              <Text style={styles.detailText}>{session.notes}</Text>
            ) : null}
            {enrolledStudents.length === 0 ? (
              <Text style={styles.emptyText}>
                Enroll students in this batch before marking attendance.
              </Text>
            ) : (
              enrolledStudents.map((student) => (
                <View key={student.id} style={styles.rosterRow}>
                  <Text style={styles.recordTitle}>{student.displayName}</Text>
                  <View style={styles.actionRow}>
                    {(["present", "absent"] as const).map((status) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: attendanceMarks[student.id] === status,
                        }}
                        key={status}
                        onPress={() =>
                          setAttendanceMarks((current) => ({
                            ...current,
                            [student.id]: status,
                          }))
                        }
                        style={[
                          styles.option,
                          attendanceMarks[student.id] === status &&
                            styles.optionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionText,
                            attendanceMarks[student.id] === status &&
                              styles.optionTextSelected,
                          ]}
                        >
                          {statusLabel(status)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))
            )}
            <ActionButton
              label="Save attendance"
              onPress={() => {
                const marks = Object.entries(attendanceMarks).map(
                  ([studentId, status]) => ({ studentId, status }),
                );
                if (marks.length === 0) {
                  setError("Mark at least one enrolled student before saving.");
                  return;
                }
                run(
                  () =>
                    service.attendanceRecords.saveForSession(
                      session.id,
                      marks,
                    ),
                  "Attendance saved.",
                );
              }}
            />
          </View>
        );
      }
      case "exams": {
        const exam = data.exams.find(({ id }) => id === selectedId);
        if (!exam) return null;
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Exam details</Text>
            <Text style={styles.detailText}>
              {data.courses.find(({ id }) => id === exam.courseId)?.name ?? "Course"} ·{" "}
              {exam.totalMarks} marks · {exam.durationMinutes} min
            </Text>
            <Text style={styles.detailText}>
              {exam.examDate} · {exam.startTime || "Time not set"} ·{" "}
              {statusLabel(getExamStatus(exam, new Date()))}
            </Text>
            {exam.venue ? (
              <Text style={styles.detailText}>Venue: {exam.venue}</Text>
            ) : null}
            {exam.instructions ? (
              <Text style={styles.detailText}>{exam.instructions}</Text>
            ) : null}
            {panelActions()}
          </View>
        );
      }
      case "examTypes": {
        const examType = data.examTypes.find(({ id }) => id === selectedId);
        if (!examType) return null;
        const linkedExams = data.exams.filter(
          ({ examTypeId }) => examTypeId === examType.id,
        );
        return (
          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Exam type</Text>
            <Text style={styles.detailText}>{examType.name}</Text>
            <View style={styles.sectionDivider} />
            <Text style={styles.sectionTitle}>Related Exams</Text>
            {linkedExams.length ? (
              linkedExams.map((exam) => (
                <Text key={exam.id} style={styles.detailText}>
                  {exam.name} · {exam.examDate}
                </Text>
              ))
            ) : (
              <Text style={styles.emptyText}>No exams use this type yet.</Text>
            )}
            {panelActions()}
          </View>
        );
      }
      case "results":
      case "dashboard":
        return null;
    }
  }

  const title =
    modules.find(({ id }) => id === activeModule)?.label ?? "Admin";
  const formFields =
    data && (formOpen || feeMode)
      ? makeFields(
          activeModule,
          data,
          feeMode,
          Boolean(editingId),
          guardianCount,
        )
      : [];
  const formSelectedCourseId =
    activeModule === "students"
      ? draft.primaryCourseId ?? ""
      : activeModule === "batches"
        ? draft.courseId ?? ""
        : "";
  const formSelectedCourse = data?.courses.find(
    ({ id }) => id === formSelectedCourseId,
  );
  const recordCount = data
    ? activeModule === "inquiries"
      ? data.inquiries.length
      : activeModule === "students"
        ? data.students.length
        : activeModule === "teachers"
          ? data.teachers.length
          : activeModule === "batches"
            ? data.batches.length
            : activeModule === "courses"
              ? data.courses.length
              : activeModule === "attendance"
                ? data.attendanceSessions.length
                : activeModule === "exams"
                  ? data.exams.length
                  : activeModule === "examTypes"
                    ? data.examTypes.length
                    : 0
    : 0;
  const visibleRecordIds = getVisibleRecordIds();
  const visibleRecordCount = visibleRecordIds.length;
  const batchReportRows =
    data && activeModule === "batches"
      ? buildAdminBatchReportRows(data, visibleRecordIds)
      : [];
  const filterFields = data ? makeFilters(activeModule, data) : [];
  const dateFromFilter = filters.dateFrom ?? "all";
  const dateToFilter = filters.dateTo ?? "all";
  const attendanceDateError =
    activeModule !== "attendance"
      ? ""
      : (dateFromFilter !== "all" && !isValidDateKey(dateFromFilter)) ||
          (dateToFilter !== "all" && !isValidDateKey(dateToFilter))
        ? "Enter dates in YYYY-MM-DD format."
        : dateFromFilter !== "all" &&
            dateToFilter !== "all" &&
            dateFromFilter > dateToFilter
          ? "The start date must be on or before the end date."
          : "";
  const summaryMetrics =
    data && activeModule !== "dashboard"
      ? getSummaryMetrics(activeModule, data)
      : [];
  const entityLabels: Partial<Record<ModuleId, string>> = {
    inquiries: "Enquiry",
    students: "Student",
    teachers: "Teacher",
    batches: "Batch",
    courses: "Academic Class",
    attendance: "Attendance session",
    exams: "Exam",
    examTypes: "Exam Type",
  };
  const entityLabel = entityLabels[activeModule] ?? title;
  const descriptions: Record<ModuleId, string> = {
    dashboard: "Here's what's happening with your tuition center today.",
    inquiries: "Manage and track prospective student enquiries.",
    students: "Manage student profiles, enrollments, and fees.",
    teachers: "Manage teacher profiles and their assigned batches.",
    batches: "Organize courses, teacher assignments, and enrolled students.",
    courses: "Manage the academic classes offered by your institute.",
    attendance: "Track attendance sessions and student participation.",
    exams: "Manage exams and schedules.",
    results: "Enter draft marks and publish results to eligible Students.",
    examTypes: "Manage the types used to organize exams.",
  };
  const globalSearchTerm = globalSearch.trim().toLocaleLowerCase();
  const globalSearchResults =
    data && globalSearchTerm
      ? [
          ...data.students.map((record) => ({
            id: record.id,
            module: "students" as const,
            label: record.displayName,
            detail: record.email || record.phone || "Student",
            searchText: `${record.displayName} ${record.email} ${record.phone} ${record.admissionNumber}`,
          })),
          ...data.batches.map((record) => ({
            id: record.id,
            module: "batches" as const,
            label: record.name,
            detail:
              data.courses.find(({ id }) => id === record.courseId)?.name ??
              "Batch",
            searchText: `${record.name} ${record.code} ${record.description}`,
          })),
          ...data.courses.map((record) => ({
            id: record.id,
            module: "courses" as const,
            label: record.name,
            detail: record.code || record.category || "Course",
            searchText: `${record.name} ${record.code} ${record.category}`,
          })),
        ]
          .filter(({ searchText }) =>
            searchText.toLocaleLowerCase().includes(globalSearchTerm),
          )
          .slice(0, 8)
      : [];
  const hasExamPrerequisites = Boolean(
    data && data.examTypes.length > 0 && data.courses.length > 0,
  );
  const todayKey = getLocalDateKey();
  const monthKey = todayKey.slice(0, 7);
  const activeBatches =
    data?.batches.filter(
      (batch) => !batch.endDate || batch.endDate >= todayKey,
    ) ?? [];
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndKey = `${weekEnd.getFullYear()}-${String(
    weekEnd.getMonth() + 1,
  ).padStart(2, "0")}-${String(weekEnd.getDate()).padStart(2, "0")}`;
  const batchesStartingThisWeek =
    data?.batches.filter(
      (batch) => batch.startDate >= todayKey && batch.startDate <= weekEndKey,
    ).length ?? 0;
  const monthRevenue = sumExactAmounts(
    (data?.feeRecords ?? [])
      .filter(
        (fee) =>
          fee.status === "paid" &&
          fee.paidAt !== null &&
          getLocalDateKey(new Date(fee.paidAt)).slice(0, 7) === monthKey,
      )
      .map((fee) => fee.amount),
  );
  const dashboardSummary = getAdminDashboardSummary({
    feeRecords: data?.feeRecords ?? [],
    attendanceRecords: data?.attendanceRecords ?? [],
  });
  const admissionsTrend = getAdminAdmissionsTrend(data?.students ?? []);
  const maxMonthlyAdmissions = Math.max(
    1,
    ...admissionsTrend.map((month) => month.total),
  );
  const hasAdmissions = admissionsTrend.some((month) => month.total > 0);
  const admissionStatusColors: Record<AccountState, string> = {
    active: palette.successText,
    invited: palette.warningText,
    suspended: palette.dangerText,
  };
  const recentInquiries = [...(data?.inquiries ?? [])]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 5);
  const todaysSchedule =
    data?.attendanceSessions
      .filter((session) => session.date === todayKey)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt)) ??
    [];

  return (
    <ThemeContext.Provider value={{ palette, styles }}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Open admin navigation"
            accessibilityRole="button"
            onPress={() => setDrawerOpen(true)}
            style={styles.menuButton}
          >
            <Ionicons color={palette.textSecondary} name="menu-outline" size={21} />
          </Pressable>
          <View style={styles.searchWrap}>
            <Ionicons
              color={palette.textMuted}
              name="search-outline"
              size={17}
              style={styles.searchIcon}
            />
            <TextInput
              accessibilityLabel="Search students, batches, and academic classes"
              onBlur={() => {
                if (!globalSearch.trim()) setGlobalSearchOpen(false);
              }}
              onChangeText={(value) => {
                setGlobalSearch(value);
                setGlobalSearchOpen(true);
              }}
              onFocus={() => setGlobalSearchOpen(true)}
              onSubmitEditing={() => {
                const result = globalSearchResults[0];
                if (!result) return;
                navigate(result.module);
                setSelectedId(result.id);
              }}
              placeholder="Search students, batches, academic classes..."
              placeholderTextColor={palette.textMuted}
              returnKeyType="search"
              style={styles.searchInput}
              value={globalSearch}
            />
            {globalSearchOpen && globalSearchTerm ? (
              <View style={styles.searchResults}>
                {globalSearchResults.length ? (
                  globalSearchResults.map((result) => (
                    <Pressable
                      accessibilityRole="button"
                      key={`${result.module}-${result.id}`}
                      onPress={() => {
                        navigate(result.module);
                        setSelectedId(result.id);
                      }}
                      style={styles.searchResult}
                    >
                      <Text style={styles.searchResultText}>
                        {result.label}
                      </Text>
                      <Text style={styles.searchResultMeta}>
                        {result.detail}
                      </Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.searchResultMeta}>
                    No matching students, batches, or courses.
                  </Text>
                )}
              </View>
            ) : null}
          </View>
          <Pressable
            accessibilityLabel="Notifications"
            accessibilityRole="button"
            onPress={() => setHeaderDialog("notifications")}
            style={styles.headerAction}
          >
            <Ionicons color={palette.textSecondary} name="notifications-outline" size={19} />
          </Pressable>
          <Pressable
            accessibilityLabel={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            accessibilityRole="button"
            accessibilityState={{ selected: theme === "dark" }}
            onPress={toggleTheme}
            style={styles.headerAction}
          >
            <Ionicons
              color={palette.textSecondary}
              name={theme === "dark" ? "sunny-outline" : "moon-outline"}
              size={18}
            />
          </Pressable>
          <Pressable
            accessibilityLabel="Admin profile menu"
            accessibilityRole="button"
            onPress={() => setHeaderDialog("profile")}
            style={styles.headerAction}
          >
            <Ionicons color={palette.textSecondary} name="person-circle-outline" size={20} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.pageContent}
          keyboardShouldPersistTaps="handled"
        >
        {activeModule !== "dashboard" ? (
          <View style={styles.pageHeading}>
            <View>
              <Text style={styles.eyebrow}>ADMINISTRATION</Text>
              <Text style={styles.pageTitle}>{title}</Text>
              <Text style={styles.headerSubtitle}>{descriptions[activeModule]}</Text>
            </View>
            {activeModule !== "attendance" &&
              activeModule !== "results" &&
              (activeModule !== "students" || !feeMode) && (
                <ActionButton
                  compact
                  label={`+ Add ${entityLabel}`}
                  onPress={startCreate}
                  disabled={
                    (activeModule === "exams" && !hasExamPrerequisites) ||
                    (activeModule === "batches" && !data?.courses.length)
                  }
                />
              )}
            {activeModule === "attendance" && (
              <ActionButton
                compact
                label="+ Add Session"
                onPress={startCreate}
                disabled={!data?.batches.length}
              />
            )}
          </View>
        ) : null}

          {(portal.error || error) && (
            <View
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={styles.errorBanner}
            >
              <Text style={styles.errorText}>{portal.error || error}</Text>
              {!service && (
                <ActionButton
                  compact
                  label="Retry"
                  onPress={() => setPortal(initializePortal())}
                  tone="secondary"
                />
              )}
            </View>
          )}
          {notice ? (
            <Text accessibilityLiveRegion="polite" style={styles.notice}>
              {notice}
            </Text>
          ) : null}
          {activeModule === "batches" && data?.courses.length === 0 ? (
            <View
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={styles.errorBanner}
            >
              <Text style={styles.errorText}>
                Add a course before creating batches.
              </Text>
            </View>
          ) : null}
          {activeModule === "exams" && !hasExamPrerequisites ? (
            <View
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={styles.errorBanner}
            >
              <Text style={styles.errorText}>
                Add an Exam Type and a Course before creating Exams.
              </Text>
            </View>
          ) : null}

          {activeModule === "results" ? (
            service ? (
              <AdminResultsManagement
                palette={{
                  surface: palette.surface,
                  surfaceMuted: palette.surfaceMuted,
                  text: palette.text,
                  textSecondary: palette.textSecondary,
                  textMuted: palette.textMuted,
                  border: palette.border,
                  primary: palette.primary,
                  successText: palette.successText,
                  dangerText: palette.dangerText,
                }}
                service={service}
              />
            ) : null
          ) : activeModule === "dashboard" && data ? (
            <View>
              <View style={styles.welcomeCard}>
                <Text style={styles.welcomeTitle}>
                  {getGreeting()}, <Text style={{ color: palette.primary }}>Admin!</Text>{" "}
                  <Text>👋</Text>
                </Text>
                <Text style={styles.welcomeText}>
                  Here's what's happening with your tuition center today.
                </Text>
              </View>
              <View style={styles.metrics}>
                {[
                  {
                    label: "Total Students",
                    value: String(data.students.length),
                    note: `${data.students.filter(({ accountState }) => accountState === "active").length} active`,
                    icon: "people-outline" as const,
                  },
                  {
                    label: "Active Batches",
                    value: String(activeBatches.length),
                    note: `${batchesStartingThisWeek} starting this week`,
                    icon: "calendar-outline" as const,
                  },
                  {
                    label: "Academic classes",
                    value: String(data.courses.length),
                    note: "Class offerings",
                    icon: "book-outline" as const,
                  },
                  {
                    label: "This Month Revenue",
                    value: `₹${monthRevenue}`,
                    note: "All fees collected",
                    icon: "cash-outline" as const,
                  },
                ].map((metric) => (
                  <View key={metric.label} style={styles.metricCard}>
                    <View style={styles.metricIcon}>
                      <Ionicons color={palette.primary} name={metric.icon} size={18} />
                    </View>
                    <Text style={styles.metricLabel}>{metric.label}</Text>
                    <Text style={styles.metricValue}>{metric.value}</Text>
                    <Text style={styles.metricNote}>{metric.note}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <View style={styles.quickActions}>
                {quickActions.map(({ label, description, module, create, intent }) => (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    onPress={() => {
                      if (intent === "fee-picker") {
                        setFeeStudentPickerOpen(true);
                        return;
                      }
                      if (intent === "batch-report") {
                        navigate("batches");
                        setIsBatchReportVisible(true);
                        return;
                      }
                      navigate(module, create);
                    }}
                    style={styles.quickActionCard}
                  >
                    <View style={styles.quickActionIcon}>
                      <Ionicons
                        color={palette.primary}
                        name={
                          intent === "fee-picker"
                            ? "card-outline"
                            : intent === "batch-report"
                              ? "bar-chart-outline"
                              : module === "students"
                                ? "person-add-outline"
                                : module === "attendance"
                                  ? "calendar-outline"
                                  : module === "batches"
                                    ? "albums-outline"
                                    : "card-outline"
                        }
                        size={19}
                      />
                    </View>
                    <View style={styles.quickActionCopy}>
                      <Text numberOfLines={1} style={styles.quickActionTitle}>{label}</Text>
                      <Text numberOfLines={1} style={styles.quickActionDescription}>
                        {description}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryTitle}>Fee Collection</Text>
                  <Text style={styles.summaryNote}>
                    All recorded fee entries
                  </Text>
                  <View style={styles.summaryValues}>
                    {(["paid", "unpaid"] as const).map((status) => {
                      const feeSummary = dashboardSummary.fees[status];
                      return (
                        <View key={status} style={styles.summaryValueCard}>
                          <Text style={styles.summaryLabel}>
                            {status === "paid" ? "Paid" : "Unpaid"}
                          </Text>
                          <Text style={styles.summaryValue}>
                            ₹{feeSummary.amount}
                          </Text>
                          <Text style={styles.summaryNote}>
                            {feeSummary.count}{" "}
                            {feeSummary.count === 1 ? "fee record" : "fee records"}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryTitle}>Attendance Summary</Text>
                  <Text style={styles.summaryNote}>
                    All recorded marks; unmarked sessions are excluded
                  </Text>
                  <View style={styles.summaryValues}>
                    {[
                      {
                        label: "Present",
                        count: dashboardSummary.attendance.presentCount,
                      },
                      {
                        label: "Absent",
                        count: dashboardSummary.attendance.absentCount,
                      },
                    ].map(({ label, count }) => (
                      <View key={label} style={styles.summaryValueCard}>
                        <Text style={styles.summaryLabel}>{label}</Text>
                        <Text style={styles.summaryValue}>{count}</Text>
                        <Text style={styles.summaryNote}>
                          {count === 1 ? "recorded mark" : "recorded marks"}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
              <View style={styles.admissionsCard}>
                <Text style={styles.sectionTitle}>Admissions Trend</Text>
                <Text style={styles.admissionsNote}>
                  Recorded Join Dates ·{" "}
                  {formatAdmissionsMonth(
                    admissionsTrend[0]?.month ?? "",
                    "short",
                    true,
                  )}
                  {" – "}
                  {formatAdmissionsMonth(
                    admissionsTrend[admissionsTrend.length - 1]?.month ?? "",
                    "short",
                    true,
                  )}
                  {" · Grouped by current account state"}
                </Text>
                {hasAdmissions ? (
                  <>
                    <View style={styles.admissionsLegend}>
                      {ADMIN_ADMISSION_TREND_ACCOUNT_STATES.map((status) => (
                        <View key={status} style={styles.admissionsLegendItem}>
                          <View
                            style={[
                              styles.admissionsLegendDot,
                              { backgroundColor: admissionStatusColors[status] },
                            ]}
                          />
                          <Text style={styles.admissionsLegendText}>
                            {status[0].toUpperCase() + status.slice(1)}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator
                      style={styles.admissionsChartScroll}
                    >
                      <View style={styles.admissionsChart}>
                        {admissionsTrend.map((month) => {
                          const statusDescription =
                            ADMIN_ADMISSION_TREND_ACCOUNT_STATES.map(
                              (status) =>
                                `${status} ${month.statusCounts[status]}`,
                            ).join(", ");
                          return (
                            <View
                              accessible
                              accessibilityLabel={`${formatAdmissionsMonth(month.month, "long", true)}: ${month.total} recorded admissions; ${statusDescription}`}
                              key={month.month}
                              style={styles.admissionsMonth}
                            >
                              <Text style={styles.admissionsCount}>
                                {month.total}
                              </Text>
                              <View style={styles.admissionsBar}>
                                {ADMIN_ADMISSION_TREND_ACCOUNT_STATES.map(
                                  (status) => {
                                    const count =
                                      month.statusCounts[status];
                                    return count > 0 ? (
                                      <View
                                        key={status}
                                        style={[
                                          styles.admissionsSegment,
                                          {
                                            backgroundColor:
                                              admissionStatusColors[status],
                                            height:
                                              (count / maxMonthlyAdmissions) *
                                              116,
                                          },
                                        ]}
                                      />
                                    ) : null;
                                  },
                                )}
                              </View>
                              <Text style={styles.admissionsMonthLabel}>
                                {formatAdmissionsMonth(month.month)}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </ScrollView>
                    <Text style={styles.admissionsNote}>
                      Only Students with a valid, explicit Join Date through today are
                      counted. Status is current account state; zero means no matching
                      stored Student records.
                    </Text>
                  </>
                ) : (
                  <Text style={styles.emptyText}>
                    No recorded admissions with a valid Join Date in the last
                    12 months.
                  </Text>
                )}
              </View>
              <View style={styles.sectionHeadingRow}>
                <Text style={styles.sectionTitle}>Recent Enquiries</Text>
                <ActionButton
                  compact
                  label="View all"
                  onPress={() => navigate("inquiries")}
                  tone="secondary"
                />
              </View>
              <Text style={styles.dashboardSectionSubtitle}>
                Latest enquiries from prospective students
              </Text>
              {recentInquiries.length === 0 ? (
                <Text style={styles.emptyText}>No enquiries recorded yet.</Text>
              ) : (
                recentInquiries.map((record) => (
                  <Pressable
                      accessibilityRole="button"
                      key={record.id}
                      onPress={() => {
                        navigate("inquiries");
                        setSelectedId(record.id);
                      }}
                      style={styles.dashboardInquiryRow}
                    >
                      <View style={styles.dashboardInquiryAvatar}>
                        <Text style={styles.dashboardInquiryInitial}>
                          {record.contactName.slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.dashboardInquiryCopy}>
                        <Text numberOfLines={1} style={styles.recordTitle}>
                          {record.contactName}
                        </Text>
                        <Text numberOfLines={1} style={styles.recordSubtitle}>
                          {record.phone || record.email || "—"}
                        </Text>
                      </View>
                      <View style={styles.dashboardInquiryMeta}>
                        <View
                          style={[
                            styles.dashboardInquiryStatus,
                            record.studentId
                              ? styles.dashboardInquiryStatusLinked
                              : styles.dashboardInquiryStatusUnlinked,
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.dashboardInquiryStatusText,
                              record.studentId
                                ? styles.dashboardInquiryStatusTextLinked
                                : styles.dashboardInquiryStatusTextUnlinked,
                            ]}
                          >
                            {record.status.replaceAll("-", "_").toUpperCase()}
                          </Text>
                        </View>
                        <Text style={styles.dashboardInquiryDate}>
                          {formatRelativeDate(record.createdAt)}
                        </Text>
                      </View>
                    </Pressable>
                  ))
              )}
              <View style={styles.sectionHeadingRow}>
                <Text style={styles.sectionTitle}>Today's Schedule</Text>
                <ActionButton
                  compact
                  label="View attendance"
                  onPress={() => navigate("attendance")}
                  tone="secondary"
                />
              </View>
              <Text style={styles.dashboardSectionSubtitle}>
                Classes scheduled for today
              </Text>
              {todaysSchedule.length ? (
                todaysSchedule.map((session) => (
                  <RecordCard
                    key={session.id}
                    onPress={() => {
                      navigate("attendance");
                      setSelectedId(session.id);
                    }}
                    selected={false}
                    subtitle={`${session.startTime || "Time not set"} · Attendance session`}
                    title={data.batches.find(({ id }) => id === session.batchId)?.name ?? "Unknown batch"}
                  />
                ))
              ) : (
                <View style={styles.dashboardScheduleEmpty}>
                  <Ionicons color={palette.textMuted} name="time-outline" size={24} />
                  <Text style={styles.dashboardScheduleEmptyText}>
                    No classes scheduled for today
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => navigate("attendance")}
                  >
                    <Text style={styles.dashboardScheduleLink}>
                      Review student attendance →
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          ) : activeModule !== "dashboard" && data ? (
            <View>
              {summaryMetrics.length > 0 && (
                <View style={styles.metrics}>
                  {summaryMetrics.map((metric) => (
                    <View key={metric.label} style={styles.metricCard}>
                      <Text style={styles.metricLabel}>{metric.label}</Text>
                      <Text style={styles.metricValue}>{metric.value}</Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={styles.listToolbar}>
                <TextInput
                  accessibilityLabel={`Search ${title.toLowerCase()}`}
                  onChangeText={setListSearch}
                  placeholder={`Search ${title.toLowerCase()}...`}
                  placeholderTextColor={palette.textMuted}
                  style={[styles.searchInput, styles.listSearchInput]}
                  value={listSearch}
                />
                {filterFields.length > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: filtersOpen }}
                    onPress={() => setFiltersOpen((open) => !open)}
                    style={styles.filterToggle}
                  >
                    <Text style={styles.filterToggleText}>
                      Filters{filtersOpen ? " −" : " +"}
                    </Text>
                  </Pressable>
                )}
              </View>
              {filtersOpen && filterFields.length > 0 && (
                <View style={styles.filterPanel}>
                  {filterFields.map((field) => (
                    <View key={field.key}>
                      <Text style={styles.filterLabel}>{field.label}</Text>
                      <View style={styles.filterRow}>
                        {field.options.map((option) => {
                          const selected =
                            (filters[field.key] ?? "all") === option.value;
                          return (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityState={{ selected }}
                              key={`${field.key}-${option.value}`}
                              onPress={() =>
                                setFilters((current) => ({
                                  ...current,
                                  [field.key]: option.value,
                                }))
                              }
                              style={[
                                styles.option,
                                selected && styles.optionSelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.optionText,
                                  selected && styles.optionTextSelected,
                                ]}
                              >
                                {option.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                  {activeModule === "attendance" ? (
                    <View>
                      <Text style={styles.filterLabel}>Session date</Text>
                      <View style={styles.filterRow}>
                        <View style={styles.dateFilterField}>
                          <Text style={styles.filterLabel}>From</Text>
                          <DateTimeField
                            label="From date"
                            mode="date"
                            onChange={(value) =>
                              setFilters((current) => ({
                                ...current,
                                dateFrom: value || "all",
                              }))
                            }
                            onClear={() =>
                              setFilters((current) => ({
                                ...current,
                                dateFrom: "all",
                              }))
                            }
                            style={[styles.searchInput, styles.dateFilterInput]}
                            value={dateFromFilter === "all" ? "" : dateFromFilter}
                          />
                        </View>
                        <View style={styles.dateFilterField}>
                          <Text style={styles.filterLabel}>To</Text>
                          <DateTimeField
                            label="To date"
                            mode="date"
                            onChange={(value) =>
                              setFilters((current) => ({
                                ...current,
                                dateTo: value || "all",
                              }))
                            }
                            onClear={() =>
                              setFilters((current) => ({
                                ...current,
                                dateTo: "all",
                              }))
                            }
                            style={[styles.searchInput, styles.dateFilterInput]}
                            value={dateToFilter === "all" ? "" : dateToFilter}
                          />
                        </View>
                      </View>
                      {attendanceDateError ? (
                        <Text
                          accessibilityLiveRegion="polite"
                          style={styles.errorText}
                        >
                          {attendanceDateError}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                  <ActionButton
                    compact
                    label="Clear filters"
                    onPress={() => {
                      setFilters({});
                      setListSearch("");
                    }}
                    tone="secondary"
                  />
                </View>
              )}
              {activeModule === "batches" && (
                <View style={styles.sectionHeadingRow}>
                  <Text style={styles.sectionTitle}>Batch report</Text>
                  <ActionButton
                    compact
                    label={isBatchReportVisible ? "Back to batches" : "View report"}
                    onPress={() =>
                      setIsBatchReportVisible((visible) => !visible)
                    }
                    tone="secondary"
                  />
                </View>
              )}
              <Text style={styles.listSummary}>
                {activeModule === "batches" && isBatchReportVisible
                  ? `Report: showing ${batchReportRows.length} of ${recordCount} batches`
                  : `Showing ${visibleRecordCount} of ${recordCount} ${
                      recordCount === 1 ? "record" : "records"
                    }`}
              </Text>
              {activeModule === "batches" && isBatchReportVisible ? (
                <View style={styles.detailCard}>
                  <Text style={styles.detailText}>
                    Uses existing batch records and the current search and
                    filters. This report is view-only.
                  </Text>
                  {batchReportRows.length === 0 ? (
                    <Text style={styles.emptyText}>No matching batches.</Text>
                  ) : (
                    batchReportRows.map((row) => (
                      <View key={row.id}>
                        <View style={styles.sectionDivider} />
                        <Text style={styles.recordTitle}>{row.name}</Text>
                        <Text style={styles.detailText}>
                          {row.courseName} · {row.code || "No code"}
                        </Text>
                        <Text style={styles.detailText}>
                          Schedule: {row.startDate || "Start date not set"} –{" "}
                          {row.endDate || "No end date"}
                        </Text>
                        <Text style={styles.detailText}>
                          Enrolled: {row.enrolledCount} · Capacity:{" "}
                          {row.capacity > 0 ? row.capacity : "Not set"} ·
                          {" "}Utilization:{" "}
                          {row.capacityUtilizationPercent === null
                            ? "Not set"
                            : `${row.capacityUtilizationPercent}%`}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              ) : visibleRecordCount === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>
                    {recordCount === 0 ? "Nothing here yet" : "No matching records"}
                  </Text>
                  <Text style={styles.emptyText}>
                    {recordCount === 0
                      ? `Add your first ${entityLabel.toLowerCase()} to get started.`
                      : "Try changing the search or filters."}
                  </Text>
                  {recordCount === 0 && activeModule !== "attendance" && (
                    <ActionButton
                      label={`Add ${entityLabel.toLowerCase()}`}
                      onPress={startCreate}
                    />
                  )}
                </View>
              ) : (
                renderRecords()
              )}
            </View>
          ) : null}

          <Text style={styles.footerNote}>
            Demo data stays on this device. Supabase is not connected.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        animationType="slide"
        onRequestClose={() => setDrawerOpen(false)}
        transparent
        visible={drawerOpen}
      >
        <View style={styles.drawerScrim}>
          <View style={styles.drawerPanel}>
            <View style={styles.drawerHeader}>
              <View style={styles.brandMark}>
                <Ionicons color={palette.primaryText} name="book-outline" size={21} />
              </View>
              <View>
                <Text style={styles.brandName}>Coaching ERP</Text>
                <Text style={styles.headerSubtitle}>Admin workspace</Text>
              </View>
            </View>
            <ScrollView>
              <Text style={styles.drawerGroupLabel}>Main</Text>
              {modules.slice(0, 6).map((module) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: activeModule === module.id }}
                  key={module.id}
                  onPress={() => navigate(module.id)}
                  style={[
                    styles.drawerNavItem,
                    activeModule === module.id && styles.drawerNavItemActive,
                  ]}
                >
                  <Ionicons
                    color={
                      activeModule === module.id
                        ? palette.primary
                        : palette.textMuted
                    }
                    name={module.icon}
                    size={19}
                    style={styles.drawerNavIcon}
                  />
                  <Text
                    style={[
                      styles.drawerNavText,
                      activeModule === module.id && styles.drawerNavTextActive,
                    ]}
                  >
                    {module.label}
                  </Text>
                </Pressable>
              ))}
              <Text style={styles.drawerGroupLabel}>Academic</Text>
              {modules.slice(6).map((module) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: activeModule === module.id }}
                  key={module.id}
                  onPress={() => navigate(module.id)}
                  style={[
                    styles.drawerNavItem,
                    activeModule === module.id && styles.drawerNavItemActive,
                  ]}
                >
                  <Ionicons
                    color={
                      activeModule === module.id
                        ? palette.primary
                        : palette.textMuted
                    }
                    name={module.icon}
                    size={19}
                    style={styles.drawerNavIcon}
                  />
                  <Text
                    style={[
                      styles.drawerNavText,
                      activeModule === module.id && styles.drawerNavTextActive,
                    ]}
                  >
                    {module.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.drawerFooter}>
              <Text style={styles.brandName}>Admin</Text>
              <Text style={styles.headerSubtitle}>{userId}</Text>
              <Pressable
                accessibilityLabel="Sign out"
                accessibilityRole="button"
                onPress={() => {
                  setDrawerOpen(false);
                  onLogout();
                }}
                style={styles.drawerNavItem}
              >
                <Ionicons
                  color={palette.textMuted}
                  name="log-out-outline"
                  size={19}
                  style={styles.drawerNavIcon}
                />
                <Text style={styles.drawerNavText}>Sign out</Text>
              </Pressable>
            </View>
          </View>
          <Pressable
            accessibilityLabel="Close navigation"
            onPress={() => setDrawerOpen(false)}
            style={styles.drawerDismiss}
          />
        </View>
      </Modal>
      <Modal
        animationType="slide"
        onRequestClose={() => setFeeStudentPickerOpen(false)}
        transparent
        visible={feeStudentPickerOpen}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose a student</Text>
              <Pressable
                accessibilityLabel="Close student selection"
                accessibilityRole="button"
                onPress={() => setFeeStudentPickerOpen(false)}
                style={styles.modalClose}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </Pressable>
            </View>
            <Text style={styles.detailText}>
              Select a student to open their fee-entry form.
            </Text>
            <ScrollView
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
            >
              {data?.students.length ? (
                data.students.map((student) => (
                  <Pressable
                    accessibilityRole="button"
                    key={student.id}
                    onPress={() => {
                      setFeeStudentPickerOpen(false);
                      navigate("students");
                      setSelectedId(student.id);
                      setFeeMode(true);
                      setFormOpen(true);
                    }}
                    style={styles.feeStudentRow}
                  >
                    <View style={styles.recordCopy}>
                      <Text style={styles.feeStudentName}>
                        {student.displayName}
                      </Text>
                      <Text style={styles.detailText}>
                        {student.admissionNumber || student.phone || "Student"}
                      </Text>
                    </View>
                    <Ionicons
                      color={palette.primary}
                      name="chevron-forward"
                      size={18}
                    />
                  </Pressable>
                ))
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>No students available</Text>
                  <Text style={styles.emptyText}>
                    Add a student before recording a fee.
                  </Text>
                  <ActionButton
                    label="Add student"
                    onPress={() => {
                      setFeeStudentPickerOpen(false);
                      navigate("students", true);
                    }}
                    tone="primary"
                  />
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="slide"
        onRequestClose={closeForm}
        transparent
        visible={formOpen}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {feeMode
                  ? "Record a fee"
                  : editingId
                    ? `Edit ${entityLabel}`
                    : `New ${entityLabel}`}
              </Text>
              <Pressable
                accessibilityLabel="Close form"
                accessibilityRole="button"
                onPress={closeForm}
                style={styles.modalClose}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
            >
              {(portal.error || error) && (
                <View
                  accessibilityLiveRegion="polite"
                  accessibilityRole="alert"
                  style={styles.errorBanner}
                >
                  <Text style={styles.errorText}>{portal.error || error}</Text>
                </View>
              )}
              {formFields.length === 0 ? (
                <Text style={styles.emptyText}>
                  {activeModule === "batches"
                    ? "Add a course before creating a batch."
                    : activeModule === "exams"
                      ? "Add an Exam Type and a Course before creating Exams."
                      : "Add the prerequisite records before continuing."}
                </Text>
              ) : (
                <>
                  {(activeModule === "students" ||
                    activeModule === "teachers") &&
                    !feeMode && (
                      <View style={styles.profilePhotoField}>
                        <Text style={styles.fieldLabel}>Profile photo</Text>
                        <View style={styles.profilePhotoRow}>
                          {draft.photoDataUrl ? (
                            <Image
                              accessibilityLabel="Selected profile photo preview"
                              resizeMode="cover"
                              source={{ uri: draft.photoDataUrl }}
                              style={styles.profilePhotoPreview}
                            />
                          ) : (
                            <View
                              accessibilityLabel="No profile photo selected"
                              style={styles.profilePhotoPlaceholder}
                            >
                              <Text style={styles.profilePhotoPlaceholderText}>
                                No photo
                              </Text>
                            </View>
                          )}
                          <View style={styles.profilePhotoActions}>
                            <ActionButton
                              compact
                              disabled={photoPicking}
                              label={photoPicking ? "Opening photos…" : "Choose photo"}
                              onPress={() => void pickProfilePhoto()}
                              tone="secondary"
                            />
                            {draft.photoDataUrl ? (
                              <ActionButton
                                compact
                                label="Remove photo"
                                onPress={() =>
                                  setDraft((current) => ({
                                    ...current,
                                    photoDataUrl: "",
                                  }))
                                }
                                tone="danger"
                              />
                            ) : null}
                          </View>
                        </View>
                        <Text style={styles.detailText}>
                          JPG, PNG, or WebP · maximum 1 MB
                        </Text>
                      </View>
                    )}
                  {formFields.map((field) => (
                    <FormField
                      field={field}
                      key={field.key}
                      onChange={(value) => {
                        if (activeModule === "batches" && field.key === "code") {
                          const generated = generateBatchCode(
                            draft.courseId ?? "",
                            draft.startDate ?? "",
                            data?.courses ?? [],
                          );
                          setBatchCodeCustomized(
                            Boolean(value.trim()) && value !== generated,
                          );
                        }
                        setDraft((current) => {
                          const nextDraft = {
                            ...current,
                            [field.key]: value,
                          };
                          if (
                            activeModule === "batches" &&
                            !editingId &&
                            !batchCodeCustomized &&
                            (field.key === "courseId" ||
                              field.key === "startDate")
                          ) {
                            const code = generateBatchCode(
                              nextDraft.courseId ?? "",
                              nextDraft.startDate ?? "",
                              data?.courses ?? [],
                            );
                            if (code) nextDraft.code = code;
                          }
                          return nextDraft;
                        });
                      }}
                      value={draft[field.key] ?? ""}
                    />
                  ))}
                  {(activeModule === "students" || activeModule === "batches") &&
                  formSelectedCourse ? (
                    <View style={styles.detailCard}>
                      <Text style={styles.fieldLabel}>Course fee schedule</Text>
                      <Text style={styles.detailText}>
                        {formatCourseFeeSchedule(formSelectedCourse)}
                      </Text>
                      {formSelectedCourse.subjects?.length ? (
                        <Text style={styles.detailText}>
                          Subjects: {formSelectedCourse.subjects.join(", ")}
                        </Text>
                      ) : null}
                      {formSelectedCourse.duration ? (
                        <Text style={styles.detailText}>
                          Duration: {formSelectedCourse.duration}
                        </Text>
                      ) : null}
                      <Text style={styles.detailText}>
                        Informational only; no fee record is created.
                      </Text>
                    </View>
                  ) : null}
                  {activeModule === "teachers" ? (
                    <Text style={styles.detailText}>
                      Teachers sign in with their email. Passwords require 12–128
                      characters and are stored only as salted PBKDF2 verifiers.
                    </Text>
                  ) : null}
                </>
              )}
              {activeModule === "students" && !feeMode && (
                <View style={styles.actionRow}>
                  <ActionButton
                    compact
                    label="Add guardian"
                    onPress={() => setGuardianCount((count) => count + 1)}
                    tone="secondary"
                  />
                  {guardianCount > 1 && (
                    <ActionButton
                      compact
                      label="Remove last guardian"
                      onPress={() => {
                        const lastPrefix = `guardian_${guardianCount - 1}_`;
                        setDraft((current) =>
                          Object.fromEntries(
                            Object.entries(current).filter(
                              ([key]) => !key.startsWith(lastPrefix),
                            ),
                          ),
                        );
                        setGuardianCount((count) => Math.max(1, count - 1));
                      }}
                      tone="danger"
                    />
                  )}
                </View>
              )}
              {formFields.length > 0 && (
                <ActionButton
                  disabled={photoPicking || isSaving}
                  label={editingId ? "Save changes" : "Save"}
                  onPress={submitForm}
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedId(null)}
        transparent
        visible={Boolean(selectedId) && !formOpen}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{entityLabel} details</Text>
              <Pressable
                accessibilityLabel="Close details"
                accessibilityRole="button"
                onPress={() => setSelectedId(null)}
                style={styles.modalClose}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
            >
              {renderSelectedDetails()}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={() => setHeaderDialog(null)}
        transparent
        visible={headerDialog !== null}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {headerDialog === "notifications" ? "Notifications" : "Admin profile"}
              </Text>
              <Pressable
                accessibilityLabel="Close"
                accessibilityRole="button"
                onPress={() => setHeaderDialog(null)}
                style={styles.modalClose}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </Pressable>
            </View>
            {headerDialog === "notifications" ? (
              service ? (
                <AdminNotificationCenter
                  service={service}
                  storage={createMobileKeyValueStorage()}
                  theme={theme}
                />
              ) : (
                <Text style={styles.detailText}>
                  {portal.error || "Local notification drafts are unavailable."}
                </Text>
              )
            ) : (
              <View>
                <Text style={styles.fieldLabel}>Signed in as</Text>
                <Text style={styles.detailText}>{userId}</Text>
                <View style={styles.demoBadge}>
                  <Text style={styles.demoBadgeText}>LOCAL DEMO</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={closeReceipt}
        transparent
        visible={receiptSelection !== null}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payment receipt</Text>
              <Pressable
                accessibilityLabel="Close receipt"
                accessibilityRole="button"
                onPress={closeReceipt}
                style={styles.modalClose}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </Pressable>
            </View>
            {receiptSelection && data ? (
              (() => {
                const student = data.students.find(
                  ({ id }) => id === receiptSelection.studentId,
                );
                const fee = data.feeRecords.find(
                  ({ id }) => id === receiptSelection.feeId,
                );
                if (!student || !fee) {
                  return (
                    <Text style={styles.errorText}>
                      The receipt record is no longer available.
                    </Text>
                  );
                }
                return (
                  <View>
                    <Text style={styles.detailText}>
                      Student: {student.displayName}
                    </Text>
                    <Text style={styles.detailText}>
                      Fee: {fee.description}
                    </Text>
                    <Text style={styles.detailText}>Amount: ₹{fee.amount}</Text>
                    <Text style={styles.detailText}>
                      Receipt reference: {fee.id}
                    </Text>
                    <Text style={styles.detailText}>
                      Status: {statusLabel(fee.status)}
                    </Text>
                    <Text style={styles.detailText}>
                      Payment confirmed:{" "}
                      {fee.paidAt
                        ? new Date(fee.paidAt).toLocaleDateString()
                        : "—"}
                    </Text>
                    {fee.status === "paid" ? (
                      <View style={styles.receiptActions}>
                        <ActionButton
                          compact
                          disabled={receiptPrinting}
                          label={receiptPrinting ? "Preparing…" : "Print receipt"}
                          onPress={() => void printReceipt(student, fee)}
                          tone="secondary"
                        />
                      </View>
                    ) : null}
                    {receiptError ? (
                      <Text
                        accessibilityLiveRegion="polite"
                        style={styles.errorText}
                      >
                        {receiptError}
                      </Text>
                    ) : null}
                  </View>
                );
              })()
            ) : null}
          </View>
        </View>
      </Modal>
      {themeError ? (
        <Text accessibilityLiveRegion="polite" style={styles.footerNote}>
          {themeError}
        </Text>
      ) : null}
      </SafeAreaView>
    </ThemeContext.Provider>
  );
}

function createStyles(palette: ThemePalette) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: palette.background },
    container: { flex: 1 },
    header: {
      alignItems: "center",
      backgroundColor: palette.background,
      borderBottomColor: palette.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      gap: 9,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    brandMark: {
      alignItems: "center",
      backgroundColor: palette.primary,
      borderRadius: 10,
      height: 36,
      justifyContent: "center",
      width: 36,
    },
    headerCopy: { flex: 1, marginLeft: 1 },
    brandName: { color: palette.textStrong, fontSize: 14, fontWeight: "800" },
    headerSubtitle: { color: palette.textMuted, fontSize: 11, marginTop: 1 },
    menuButton: {
      alignItems: "center",
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 9,
      borderWidth: 1,
      height: 38,
      justifyContent: "center",
      width: 38,
    },
    headerAction: {
      alignItems: "center",
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 9,
      borderWidth: 1,
      height: 38,
      justifyContent: "center",
      width: 38,
    },
    searchWrap: { flex: 1, minWidth: 60, position: "relative" },
    searchIcon: { left: 10, position: "absolute", top: 11, zIndex: 1 },
    searchInput: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 9,
      borderWidth: 1,
      color: palette.text,
      fontSize: 13,
      height: 38,
      paddingLeft: 34,
      paddingRight: 10,
    },
    dateTimeFieldRow: { alignItems: "center", flexDirection: "row", gap: 6 },
    dateTimeInput: {
      alignItems: "center",
      flex: 1,
      flexDirection: "row",
      justifyContent: "space-between",
    },
    dateTimeValue: { color: palette.text, flex: 1, fontSize: 13 },
    dateTimePlaceholder: { color: palette.textMuted },
    dateTimeClearButton: {
      alignItems: "center",
      height: 36,
      justifyContent: "center",
      width: 30,
    },
    dateTimeModalOverlay: {
      backgroundColor: palette.overlay,
      flex: 1,
      justifyContent: "flex-end",
    },
    dateTimeModalSheet: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderTopLeftRadius: 18,
      borderTopRightRadius: 18,
      paddingBottom: 22,
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    dateTimeModalHeader: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      width: "100%",
    },
    dateTimeModalTitle: { color: palette.textStrong, fontSize: 15, fontWeight: "700" },
    dateTimeDoneButton: {
      backgroundColor: palette.primarySoft,
      borderRadius: 8,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    dateTimeDoneText: { color: palette.primary, fontSize: 12, fontWeight: "700" },
    searchResults: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 10,
      borderWidth: 1,
      elevation: 8,
      left: 0,
      maxHeight: 260,
      position: "absolute",
      right: 0,
      top: 44,
      zIndex: 5,
    },
    searchResult: {
      borderBottomColor: palette.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: 12,
      paddingVertical: 11,
    },
    searchResultText: { color: palette.text, fontSize: 13, fontWeight: "600" },
    searchResultMeta: { color: palette.textMuted, fontSize: 11, marginTop: 3 },
    demoBadge: {
      backgroundColor: palette.successBackground,
      borderRadius: 20,
      paddingHorizontal: 9,
      paddingVertical: 6,
    },
    demoBadgeText: { color: palette.successText, fontSize: 9, fontWeight: "800" },
    drawerScrim: {
      backgroundColor: palette.overlay,
      flex: 1,
      flexDirection: "row",
    },
    drawerPanel: {
      backgroundColor: palette.sidebar,
      borderRightColor: palette.border,
      borderRightWidth: 1,
      maxWidth: 300,
      paddingHorizontal: 14,
      paddingTop: 20,
      width: "82%",
    },
    drawerHeader: {
      alignItems: "center",
      borderBottomColor: palette.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      gap: 10,
      marginBottom: 14,
      paddingBottom: 16,
    },
    drawerGroupLabel: {
      color: palette.textMuted,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 1,
      marginBottom: 7,
      marginTop: 13,
      textTransform: "uppercase",
    },
    drawerNavItem: {
      alignItems: "center",
      borderRadius: 8,
      flexDirection: "row",
      gap: 11,
      marginBottom: 3,
      minHeight: 42,
      paddingHorizontal: 11,
    },
    drawerNavItemActive: {
      backgroundColor: palette.surfaceActive,
      borderLeftColor: palette.primary,
      borderLeftWidth: 3,
      paddingLeft: 8,
    },
    drawerNavIcon: { width: 20 },
    drawerNavText: { color: palette.textSecondary, fontSize: 13, fontWeight: "600" },
    drawerNavTextActive: { color: palette.primary, fontWeight: "700" },
    drawerFooter: {
      borderTopColor: palette.border,
      borderTopWidth: 1,
      marginTop: "auto",
      paddingBottom: 22,
      paddingTop: 14,
    },
    drawerDismiss: { flex: 1 },
    pageContent: { padding: 16, paddingBottom: 36 },
    pageHeading: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    eyebrow: {
      color: palette.textMuted,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 1.1,
      textTransform: "uppercase",
    },
    pageTitle: { color: palette.textStrong, fontSize: 25, fontWeight: "700", marginTop: 3 },
    welcomeCard: { marginBottom: 18, paddingHorizontal: 0, paddingVertical: 2 },
    welcomeTitle: {
      color: palette.textStrong,
      fontSize: 27,
      fontWeight: "600",
      letterSpacing: -0.5,
    },
    welcomeText: { color: palette.textMuted, fontSize: 14, lineHeight: 21, marginTop: 6 },
    metrics: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      marginBottom: 18,
    },
    metricCard: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 14,
      borderWidth: 1,
      marginBottom: 10,
      minHeight: 118,
      padding: 16,
      position: "relative",
      width: "48%",
    },
    metricIcon: {
      alignItems: "center",
      backgroundColor: palette.surfaceAccent,
      borderRadius: 10,
      height: 34,
      justifyContent: "center",
      position: "absolute",
      right: 12,
      top: 12,
      width: 34,
    },
    metricLabel: { color: palette.textMuted, fontSize: 12, marginRight: 34, minHeight: 30 },
    metricValue: { color: palette.textStrong, fontSize: 25, fontWeight: "700", marginTop: 4 },
    metricNote: { color: palette.textMuted, fontSize: 11, marginTop: 5 },
    summaryGrid: { gap: 10, marginBottom: 16 },
    summaryCard: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 12,
      borderWidth: 1,
      padding: 14,
    },
    summaryTitle: { color: palette.textStrong, fontSize: 14, fontWeight: "700" },
    summaryValues: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 10,
    },
    summaryValueCard: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 9,
      borderWidth: 1,
      flex: 1,
      marginHorizontal: 3,
      minWidth: 0,
      padding: 10,
    },
    summaryLabel: { color: palette.textMuted, fontSize: 11 },
    summaryValue: {
      color: palette.textStrong,
      fontSize: 18,
      fontWeight: "800",
      marginTop: 6,
    },
    summaryNote: { color: palette.textMuted, fontSize: 10, marginTop: 4 },
    admissionsCard: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 12,
      borderWidth: 1,
      marginBottom: 16,
      padding: 14,
    },
    admissionsNote: {
      color: palette.textMuted,
      fontSize: 10,
      lineHeight: 15,
      marginTop: 5,
    },
    admissionsLegend: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      marginTop: 12,
    },
    admissionsLegendItem: {
      alignItems: "center",
      flexDirection: "row",
      gap: 5,
    },
    admissionsLegendDot: { borderRadius: 5, height: 9, width: 9 },
    admissionsLegendText: { color: palette.textSecondary, fontSize: 10 },
    admissionsChartScroll: { marginTop: 12 },
    admissionsChart: {
      alignItems: "flex-end",
      flexDirection: "row",
      gap: 7,
      paddingBottom: 4,
    },
    admissionsMonth: {
      alignItems: "center",
      justifyContent: "flex-end",
      width: 38,
    },
    admissionsCount: {
      color: palette.textSecondary,
      fontSize: 10,
      fontWeight: "700",
      marginBottom: 4,
    },
    admissionsBar: {
      backgroundColor: palette.surfaceMuted,
      borderRadius: 5,
      flexDirection: "column-reverse",
      height: 120,
      justifyContent: "flex-start",
      overflow: "hidden",
      width: 22,
    },
    admissionsSegment: { width: 22 },
    admissionsMonthLabel: {
      color: palette.textMuted,
      fontSize: 9,
      marginTop: 5,
      textAlign: "center",
    },
    sectionTitle: { color: palette.textStrong, fontSize: 15, fontWeight: "700" },
    dashboardSectionSubtitle: {
      color: palette.textMuted,
      fontSize: 11,
      marginBottom: 10,
      marginTop: -4,
    },
    quickActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 12 },
    quickActionCard: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 11,
      borderWidth: 1,
      flexDirection: "row",
      gap: 11,
      minHeight: 72,
      paddingHorizontal: 10,
      paddingVertical: 9,
      width: "48%",
    },
    quickActionIcon: {
      alignItems: "center",
      backgroundColor: palette.surfaceAccent,
      borderRadius: 9,
      height: 38,
      justifyContent: "center",
      width: 38,
    },
    quickActionCopy: { flex: 1 },
    quickActionTitle: { color: palette.textStrong, fontSize: 13, fontWeight: "700" },
    quickActionDescription: { color: palette.textMuted, fontSize: 11, marginTop: 3 },
    dashboardInquiryRow: {
      alignItems: "center",
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 10,
      borderWidth: 1,
      flexDirection: "row",
      gap: 9,
      marginBottom: 8,
      minHeight: 56,
      paddingHorizontal: 9,
      paddingVertical: 7,
    },
    dashboardInquiryAvatar: {
      alignItems: "center",
      backgroundColor: palette.surfaceAccent,
      borderColor: palette.borderStrong,
      borderRadius: 18,
      borderWidth: 1,
      height: 32,
      justifyContent: "center",
      width: 32,
    },
    dashboardInquiryInitial: { color: palette.primary, fontSize: 12, fontWeight: "700" },
    dashboardInquiryCopy: { flex: 1, minWidth: 0 },
    dashboardInquiryMeta: { alignItems: "flex-end", gap: 4, maxWidth: 112 },
    dashboardInquiryStatus: {
      borderRadius: 999,
      borderWidth: 1,
      maxWidth: 112,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    dashboardInquiryStatusLinked: {
      backgroundColor: palette.successBackground,
      borderColor: palette.successText,
    },
    dashboardInquiryStatusUnlinked: {
      backgroundColor: palette.surfaceAccent,
      borderColor: palette.borderStrong,
    },
    dashboardInquiryStatusText: { fontSize: 8, fontWeight: "700" },
    dashboardInquiryStatusTextLinked: { color: palette.successText },
    dashboardInquiryStatusTextUnlinked: { color: palette.textSecondary },
    dashboardInquiryDate: { color: palette.textMuted, fontSize: 10 },
    dashboardScheduleEmpty: {
      alignItems: "center",
      gap: 8,
      justifyContent: "center",
      minHeight: 120,
      paddingVertical: 16,
    },
    dashboardScheduleEmptyText: { color: palette.textSecondary, fontSize: 13, fontWeight: "600" },
    dashboardScheduleLink: { color: palette.primary, fontSize: 12, fontWeight: "600" },
    sectionHeadingRow: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
      marginTop: 10,
    },
    recordCard: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 11,
      borderWidth: 1,
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
      minHeight: 64,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    recordCardSelected: { borderColor: palette.primary, borderWidth: 1.5 },
    recordCopy: { flex: 1, paddingRight: 8 },
    recordTitle: { color: palette.textStrong, fontSize: 13, fontWeight: "700" },
    recordSubtitle: { color: palette.textMuted, fontSize: 11, marginTop: 4 },
    chevron: { color: palette.textMuted, fontSize: 23, marginLeft: 8 },
    listSummary: { color: palette.textMuted, fontSize: 12, marginBottom: 10 },
    filterToggle: {
      alignItems: "center",
      alignSelf: "flex-start",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      gap: 7,
      marginBottom: 0,
      paddingHorizontal: 11,
      paddingVertical: 9,
    },
    filterToggleText: { color: palette.textSecondary, fontSize: 12, fontWeight: "600" },
    filterPanel: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 11,
      borderWidth: 1,
      marginBottom: 12,
      padding: 12,
    },
    listToolbar: {
      alignItems: "center",
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },
    listSearchInput: { flex: 1 },
    filterLabel: { color: palette.textMuted, fontSize: 11, fontWeight: "700", marginTop: 5 },
    filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10, marginTop: 7 },
    dateFilterField: { flex: 1, minWidth: 120 },
    dateFilterInput: { flex: 1, minWidth: 120 },
    detailCard: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 14,
      borderWidth: 1,
      padding: 16,
    },
    profilePhotoField: { marginBottom: 14 },
    profilePhotoRow: { alignItems: "center", flexDirection: "row", gap: 12 },
    profilePhotoActions: { alignItems: "flex-start", gap: 8 },
    profilePhotoPreview: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 40,
      borderWidth: 1,
      height: 80,
      width: 80,
    },
    profilePhotoPlaceholder: {
      alignItems: "center",
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 40,
      borderStyle: "dashed",
      borderWidth: 1,
      height: 80,
      justifyContent: "center",
      width: 80,
    },
    profilePhotoPlaceholderText: { color: palette.textMuted, fontSize: 10 },
    profilePhotoDetail: {
      alignSelf: "flex-start",
      borderRadius: 48,
      height: 96,
      marginTop: 12,
      width: 96,
    },
    receiptActions: { alignItems: "flex-start", marginTop: 14 },
    detailText: { color: palette.textMuted, fontSize: 13, lineHeight: 19, marginTop: 8 },
    actionRow: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
    button: {
      alignItems: "center",
      alignSelf: "flex-start",
      borderRadius: 8,
      justifyContent: "center",
      marginTop: 8,
      minHeight: 40,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    button_primary: { backgroundColor: palette.primary },
    button_secondary: { backgroundColor: palette.primarySoft },
    button_danger: { backgroundColor: palette.dangerBackground },
    buttonDisabled: { opacity: 0.48 },
    buttonText: { fontSize: 12, fontWeight: "700" },
    buttonText_primary: { color: palette.primaryText },
    buttonText_secondary: { color: palette.primary },
    buttonText_danger: { color: palette.dangerText },
    buttonCompact: { minHeight: 33, marginTop: 0, paddingHorizontal: 10, paddingVertical: 6 },
    buttonTextCompact: { fontSize: 11 },
    field: { marginBottom: 12 },
    fieldLabel: { color: palette.textSecondary, fontSize: 12, fontWeight: "700", marginBottom: 6 },
    input: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.borderStrong,
      borderRadius: 8,
      borderWidth: 1,
      color: palette.text,
      fontSize: 14,
      minHeight: 44,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    inputMultiline: { minHeight: 78, textAlignVertical: "top" },
    formCard: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 14,
      borderWidth: 1,
      padding: 16,
    },
    optionRow: { alignItems: "center", flexDirection: "row", gap: 7, paddingVertical: 2 },
    optionWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginVertical: 8 },
    option: {
      backgroundColor: palette.surfaceMuted,
      borderColor: palette.border,
      borderRadius: 20,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    optionSelected: { backgroundColor: palette.primarySoft, borderColor: palette.primary },
    optionText: { color: palette.textSecondary, fontSize: 11, fontWeight: "600" },
    optionTextSelected: { color: palette.primary },
    sectionDivider: { backgroundColor: palette.border, height: 1, marginVertical: 14 },
    inlineRow: {
      alignItems: "center",
      borderBottomColor: palette.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: "row",
      justifyContent: "space-between",
      minHeight: 48,
      paddingVertical: 7,
    },
    rosterRow: {
      alignItems: "center",
      borderBottomColor: palette.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      paddingVertical: 8,
    },
    emptyCard: {
      alignItems: "flex-start",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 13,
      borderWidth: 1,
      marginTop: 8,
      padding: 18,
    },
    emptyTitle: { color: palette.textSecondary, fontSize: 14, fontWeight: "700" },
    emptyText: { color: palette.textMuted, fontSize: 12, lineHeight: 19, marginTop: 6 },
    errorBanner: {
      backgroundColor: palette.dangerBackground,
      borderColor: palette.dangerText,
      borderRadius: 10,
      borderWidth: 1,
      marginBottom: 12,
      padding: 12,
    },
    errorText: { color: palette.dangerText, fontSize: 13, lineHeight: 18 },
    notice: {
      backgroundColor: palette.successBackground,
      borderRadius: 9,
      color: palette.successText,
      fontSize: 12,
      marginBottom: 10,
      padding: 10,
    },
    successText: { color: palette.successText, fontSize: 13, marginTop: 10 },
    modalOverlay: {
      backgroundColor: palette.overlay,
      flex: 1,
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: palette.background,
      borderTopLeftRadius: 18,
      borderTopRightRadius: 18,
      maxHeight: "92%",
      paddingBottom: 16,
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    modalHeader: {
      alignItems: "center",
      borderBottomColor: palette.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 14,
      paddingBottom: 12,
    },
    modalTitle: { color: palette.textStrong, flex: 1, fontSize: 18, fontWeight: "700" },
    modalClose: {
      alignItems: "center",
      backgroundColor: palette.surfaceMuted,
      borderRadius: 18,
      height: 34,
      justifyContent: "center",
      width: 34,
    },
    modalCloseText: { color: palette.textSecondary, fontSize: 19 },
    modalScroll: { flexGrow: 0 },
    feeStudentRow: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 10,
      borderWidth: 1,
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 8,
      minHeight: 58,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    feeStudentName: {
      color: palette.textStrong,
      fontSize: 13,
      fontWeight: "700",
    },
    footerNote: {
      color: palette.textMuted,
      fontSize: 10,
      marginBottom: 8,
      marginTop: 24,
      textAlign: "center",
    },
  });
}
