export type TeacherWorkStatus = "present" | "absent" | "leave";
export type TeacherLeaveStatus = "pending" | "approved" | "rejected";
export type TeacherPaymentType = "salary" | "advance";

export interface TeacherAdminPayment {
  id: string;
  amount: number;
  type: TeacherPaymentType;
  method: "cash" | "upi" | "bank-transfer";
  date: string;
  month: string;
}

export interface TeacherAdminAttendance {
  date: string;
  status: TeacherWorkStatus;
  note: string;
  markedAt?: string;
}

export interface TeacherAdminLeave {
  id: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: TeacherLeaveStatus;
}

export interface TeacherAdminRecord {
  monthlySalary: number;
  payments: TeacherAdminPayment[];
  attendance: TeacherAdminAttendance[];
  leaves: TeacherAdminLeave[];
}

export type TeacherAdminData = Record<string, TeacherAdminRecord>;

const STORAGE_KEY = "coaching-erp-teacher-management-v1";

export interface TeacherManagementStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface TeacherSelfAttendanceResult {
  attendance: TeacherAdminAttendance;
  alreadyRecorded: boolean;
}

export function emptyTeacherAdminRecord(): TeacherAdminRecord {
  return { monthlySalary: 0, payments: [], attendance: [], leaves: [] };
}

export function readTeacherAdminData(
  storage: Pick<TeacherManagementStorage, "getItem"> = window.localStorage,
): TeacherAdminData {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return {};
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Teacher management data is invalid. Existing data was left untouched.");
  }
  return value as TeacherAdminData;
}

export function writeTeacherAdminData(
  data: TeacherAdminData,
  storage: Pick<TeacherManagementStorage, "setItem"> = window.localStorage,
) {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getLocalDateKey(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function getAttendanceForDate(
  attendance: TeacherAdminAttendance[],
  date: string,
) {
  const matches = attendance.filter((record) => record.date === date);
  if (matches.length > 1) {
    throw new Error(
      "Multiple Teacher attendance records exist for this date. Ask Admin to resolve them before marking.",
    );
  }
  return matches[0] ?? null;
}

export function getTeacherAttendanceForDate(
  teacherId: string,
  date: string,
  storage: Pick<TeacherManagementStorage, "getItem"> = window.localStorage,
) {
  const teacher = readTeacherAdminData(storage)[teacherId];
  if (!teacher) return null;
  if (!Array.isArray(teacher.attendance)) {
    throw new Error(
      "Teacher attendance data is invalid. Existing data was left untouched.",
    );
  }
  return getAttendanceForDate(teacher.attendance, date);
}

export function markTeacherSelfAttendance(
  teacherId: string,
  status: Extract<TeacherWorkStatus, "present" | "absent">,
  now = new Date(),
  storage: TeacherManagementStorage = window.localStorage,
): TeacherSelfAttendanceResult {
  if (!teacherId.trim()) throw new TypeError("A Teacher account is required.");
  if (status !== "present" && status !== "absent") {
    throw new TypeError("Choose Present or Absent.");
  }
  if (!Number.isFinite(now.getTime())) {
    throw new TypeError("The attendance date and time are invalid.");
  }

  const data = readTeacherAdminData(storage);
  const teacher = data[teacherId] ?? emptyTeacherAdminRecord();
  if (!Array.isArray(teacher.attendance)) {
    throw new Error(
      "Teacher attendance data is invalid. Existing data was left untouched.",
    );
  }
  const date = getLocalDateKey(now);
  const existing = getAttendanceForDate(teacher.attendance, date);
  if (existing) return { attendance: existing, alreadyRecorded: true };

  const attendance: TeacherAdminAttendance = {
    date,
    status,
    note: "",
    markedAt: now.toISOString(),
  };
  writeTeacherAdminData(
    {
      ...data,
      [teacherId]: {
        ...teacher,
        attendance: [...teacher.attendance, attendance].sort((left, right) =>
          right.date.localeCompare(left.date),
        ),
      },
    },
    storage,
  );
  return { attendance, alreadyRecorded: false };
}
