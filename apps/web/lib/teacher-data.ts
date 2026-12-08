import {
  createTeacherLiveClass as createSharedTeacherLiveClass,
  filterTeacherMyStudents,
  listTeacherDemoIdentities as listSharedTeacherDemoIdentities,
  loadTeacherDemoWorkspace as loadSharedTeacherDemoWorkspace,
  loadTeacherProfileName as loadSharedTeacherProfileName,
  saveTeacherAttendance as saveSharedTeacherAttendance,
  updateTeacherLiveClass as updateSharedTeacherLiveClass,
  buildTeacherDashboardSummary as buildSharedTeacherDashboardSummary,
  buildStudentLiveClasses as buildSharedStudentLiveClasses,
  filterTeacherAssignments,
  filterTeacherAttendanceSessions,
  filterTeacherMyBatches,
  filterTeacherExams,
  filterTeacherProjects,
  filterTeacherLiveClasses,
  filterTeacherCourseContentLessons,
  filterTeacherCourseContentModules,
  filterTeacherCourseContentResources,
  filterTeacherMyCourses,
  filterTeacherStudyMaterials,
  filterTeacherTimetableSessions,
  getTeacherTimetableDateKey,
  getTeacherTimetableDates,
  type KeyValueStorage,
  type TeacherAttendanceFilters,
  type TeacherAssignmentFilters,
  type TeacherAssignmentMetadata,
  type TeacherProjectFilters,
  type TeacherProjectMetadata,
  type TeacherDemoIdentity,
  type TeacherDashboardSummary,
  type StudentLiveClass,
  type TeacherExamFilters,
  type TeacherCourseContentModuleFilters,
  type TeacherDemoWorkspace,
  type TeacherLiveClass,
  type TeacherLiveClassFilters,
  type TeacherLiveClassInput,
  type TeacherMyBatchFilters,
  type TeacherMyCourseFilters,
  type TeacherMyStudentFilters,
  type TeacherStudyMaterialFilters,
  shiftTeacherTimetableDate,
  type TeacherTimetableView,
} from "@coaching-erp/shared";
import type { AttendanceMarkInput } from "@coaching-erp/shared";

import { createBrowserAdminDataService } from "./admin-data";

const storage: KeyValueStorage = {
  getItem(key) {
    if (typeof window === "undefined") {
      throw new Error("Local Teacher demo data is available only in a browser.");
    }
    return window.localStorage.getItem(key);
  },
  setItem(key, value) {
    if (typeof window === "undefined") {
      throw new Error("Local Teacher demo data is available only in a browser.");
    }
    window.localStorage.setItem(key, value);
  },
};

export type {
  StudentLiveClass,
  TeacherDemoIdentity,
  TeacherDashboardSummary,
  TeacherExamFilters,
  TeacherAttendanceFilters,
  TeacherAssignmentFilters,
  TeacherAssignmentMetadata,
  TeacherProjectFilters,
  TeacherProjectMetadata,
  TeacherCourseContentModuleFilters,
  TeacherDemoWorkspace,
  TeacherLiveClass,
  TeacherLiveClassFilters,
  TeacherLiveClassInput,
  TeacherMyBatchFilters,
  TeacherMyCourseFilters,
  TeacherMyStudentFilters,
  TeacherStudyMaterialFilters,
  TeacherTimetableView,
};

export {
  filterTeacherAssignments,
  filterTeacherAttendanceSessions,
  filterTeacherMyBatches,
  filterTeacherExams,
  filterTeacherProjects,
  filterTeacherLiveClasses,
  filterTeacherCourseContentLessons,
  filterTeacherCourseContentModules,
  filterTeacherCourseContentResources,
  filterTeacherMyStudents,
  filterTeacherMyCourses,
  filterTeacherStudyMaterials,
  filterTeacherTimetableSessions,
  getTeacherTimetableDateKey,
  getTeacherTimetableDates,
  shiftTeacherTimetableDate,
};

export function listTeacherDemoIdentities(): TeacherDemoIdentity[] {
  return listSharedTeacherDemoIdentities(createBrowserAdminDataService());
}

export function loadTeacherProfileName(teacherId: string) {
  return loadSharedTeacherProfileName(
    createBrowserAdminDataService(),
    teacherId,
  );
}

export function loadTeacherDemoWorkspace(
  teacherId: string,
): TeacherDemoWorkspace {
  return loadSharedTeacherDemoWorkspace(
    createBrowserAdminDataService(),
    storage,
    teacherId,
  );
}

export function buildTeacherDashboardSummary(
  workspace: TeacherDemoWorkspace,
): TeacherDashboardSummary {
  return buildSharedTeacherDashboardSummary(workspace);
}

export function saveTeacherAttendance(
  teacherId: string,
  sessionId: string,
  marks: AttendanceMarkInput[],
) {
  return saveSharedTeacherAttendance(
    createBrowserAdminDataService(),
    teacherId,
    sessionId,
    marks,
  );
}

export function createTeacherLiveClass(
  teacherId: string,
  input: TeacherLiveClassInput,
) {
  return createSharedTeacherLiveClass(
    createBrowserAdminDataService(),
    storage,
    teacherId,
    input,
  );
}

export function updateTeacherLiveClass(
  teacherId: string,
  id: string,
  input: Omit<TeacherLiveClassInput, "batchId">,
) {
  return updateSharedTeacherLiveClass(
    createBrowserAdminDataService(),
    storage,
    teacherId,
    id,
    input,
  );
}

export function loadStudentLiveClasses(studentId: string): StudentLiveClass[] {
  return buildSharedStudentLiveClasses(
    createBrowserAdminDataService(),
    storage,
    studentId,
  );
}
