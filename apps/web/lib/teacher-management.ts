import {
  emptyTeacherAdminRecord as sharedEmptyTeacherAdminRecord,
  getTeacherAttendanceForDate as sharedGetTeacherAttendanceForDate,
  markTeacherSelfAttendance as sharedMarkTeacherSelfAttendance,
  readTeacherAdminData as sharedReadTeacherAdminData,
  writeTeacherAdminData as sharedWriteTeacherAdminData,
} from "@coaching-erp/shared";
import type {
  TeacherAdminData,
  TeacherManagementStorage,
  TeacherSelfAttendanceResult,
  TeacherWorkStatus,
} from "@coaching-erp/shared";

export type {
  TeacherAdminAttendance,
  TeacherAdminData,
  TeacherAdminLeave,
  TeacherAdminPayment,
  TeacherAdminRecord,
  TeacherLeaveStatus,
  TeacherManagementStorage,
  TeacherPaymentType,
  TeacherSelfAttendanceResult,
  TeacherWorkStatus,
} from "@coaching-erp/shared";

export const emptyTeacherAdminRecord = sharedEmptyTeacherAdminRecord;

export function readTeacherAdminData(
  storage: Pick<TeacherManagementStorage, "getItem"> = window.localStorage,
): TeacherAdminData {
  return sharedReadTeacherAdminData(storage);
}

export function writeTeacherAdminData(
  data: TeacherAdminData,
  storage: Pick<TeacherManagementStorage, "setItem"> = window.localStorage,
) {
  sharedWriteTeacherAdminData(data, storage);
}

export function getTeacherAttendanceForDate(
  teacherId: string,
  date: string,
  storage: Pick<TeacherManagementStorage, "getItem"> = window.localStorage,
) {
  return sharedGetTeacherAttendanceForDate(teacherId, date, storage);
}

export function markTeacherSelfAttendance(
  teacherId: string,
  status: Extract<TeacherWorkStatus, "present" | "absent">,
  now = new Date(),
  storage: TeacherManagementStorage = window.localStorage,
): TeacherSelfAttendanceResult {
  return sharedMarkTeacherSelfAttendance(teacherId, status, now, storage);
}
