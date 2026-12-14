import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AdminDataError,
  TEACHER_MODULES,
  buildTeacherDashboardSummary,
  createTeacherLiveClass,
  filterTeacherAssignments,
  filterTeacherAttendanceSessions,
  filterTeacherExams,
  filterTeacherLiveClasses,
  filterTeacherMyBatches,
  filterTeacherProjects,
  filterTeacherCourseContentLessons,
  filterTeacherCourseContentModules,
  filterTeacherCourseContentResources,
  filterTeacherMyCourses,
  filterTeacherStudyMaterials,
  filterTeacherTimetableSessions,
  filterTeacherMyStudents,
  getTeacherTimetableDateKey,
  getTeacherTimetableDates,
  listTeacherDemoIdentities,
  loadTeacherDemoWorkspace,
  saveTeacherAttendance,
  shiftTeacherTimetableDate,
  updateTeacherLiveClass,
  type TeacherDemoWorkspace,
  type TeacherDemoIdentity,
  type TeacherLiveClass,
  type TeacherLiveClassInput,
  type TeacherModule,
  type TeacherStudyMaterialFilters,
  type TeacherTimetableView,
} from "@coaching-erp/shared";

import {
  type AdminTheme,
  createMobileAdminDataService,
  createMobileKeyValueStorage,
  readMobileTeacherTheme,
  writeMobileTeacherTheme,
} from "../../lib/admin-data";

type TeacherPalette = {
  background: string;
  sidebar: string;
  surface: string;
  surfaceSecondary: string;
  surfaceHover: string;
  text: string;
  textStrong: string;
  muted: string;
  border: string;
  primary: string;
  primaryButton: string;
  primarySoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
};

const palettes: Record<AdminTheme, TeacherPalette> = {
  dark: {
    background: "#0b1220",
    sidebar: "#111827",
    surface: "#111827",
    surfaceSecondary: "#182132",
    surfaceHover: "#202c40",
    text: "#d3dae6",
    textStrong: "#f8fafc",
    muted: "#9aa7ba",
    border: "#273449",
    primary: "#818cf8",
    primaryButton: "#5b5bd6",
    primarySoft: "#262957",
    success: "#34d399",
    successSoft: "#173c34",
    danger: "#fb7185",
    dangerSoft: "#3b202b",
    overlay: "rgba(2, 6, 23, 0.72)",
  },
  light: {
    background: "#f5f7fb",
    sidebar: "#111827",
    surface: "#ffffff",
    surfaceSecondary: "#f8fafc",
    surfaceHover: "#eef2ff",
    text: "#344054",
    textStrong: "#172033",
    muted: "#697386",
    border: "#e6eaf0",
    primary: "#5b5bd6",
    primaryButton: "#5b5bd6",
    primarySoft: "#eeeeff",
    success: "#15803d",
    successSoft: "#dcfce7",
    danger: "#be123c",
    dangerSoft: "#ffe4e6",
    overlay: "rgba(15, 23, 42, 0.3)",
  },
};

const TEACHER_MODULE_ICONS: Record<
  string,
  ComponentProps<typeof Ionicons>["name"]
> = {
  dashboard: "grid-outline",
  "my-batches": "layers-outline",
  "my-students": "people-outline",
  "my-timetable": "calendar-outline",
  "my-courses": "school-outline",
  "course-content": "book-outline",
  attendance: "checkmark-done-outline",
  "study-materials": "folder-open-outline",
  "live-classes": "videocam-outline",
  assignments: "clipboard-outline",
  "project-evaluation": "ribbon-outline",
  "tests-exams": "document-text-outline",
  "results-performance": "bar-chart-outline",
  "doubt-management": "help-circle-outline",
  announcements: "megaphone-outline",
  notifications: "notifications-outline",
  "my-profile": "person-circle-outline",
};

type TeacherStyles = ReturnType<typeof createStyles>;

const formatDate = (value: string) => {
  if (!value) return "Not set";
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
};

const formatAttendanceMonth = (value: string) => {
  const parsed = new Date(`${value}-01T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en", {
        month: "long",
        year: "numeric",
      }).format(parsed);
};

const formatTime = (value: string) => {
  if (!value) return "Not set";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
};

const formatTimetableDay = (value: string) => {
  const parsed = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);
};

const getTodayTimetableDate = () => getTeacherTimetableDateKey(new Date());

function isValidDateFilter(value: string) {
  const date = value.trim();
  if (!date) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The local Teacher demo is unavailable.";
}

function Panel({
  title,
  subtitle,
  children,
  styles,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  styles: TeacherStyles;
}) {
  return (
    <View style={styles.panel}>
      <View style={styles.panelHeader}>
        <Text style={styles.panelTitle}>{title}</Text>
        {subtitle ? <Text style={styles.panelSubtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function EmptyState({
  title,
  detail,
  styles,
}: {
  title: string;
  detail: string;
  styles: TeacherStyles;
}) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDetail}>{detail}</Text>
    </View>
  );
}

function DataCard({
  title,
  detail,
  meta,
  styles,
}: {
  title: string;
  detail: string;
  meta?: string;
  styles: TeacherStyles;
}) {
  return (
    <View style={styles.dataCard}>
      <Text style={styles.dataTitle}>{title}</Text>
      <Text style={styles.dataDetail}>{detail}</Text>
      {meta ? <Text style={styles.dataMeta}>{meta}</Text> : null}
    </View>
  );
}

function SelectableDataCard({
  title,
  detail,
  meta,
  selected,
  onPress,
  styles,
}: {
  title: string;
  detail: string;
  meta?: string;
  selected: boolean;
  onPress: () => void;
  styles: TeacherStyles;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.dataCard, selected && styles.dataCardSelected]}
    >
      <Text style={styles.dataTitle}>{title}</Text>
      <Text style={styles.dataDetail}>{detail}</Text>
      {meta ? <Text style={styles.dataMeta}>{meta}</Text> : null}
    </Pressable>
  );
}

function BatchRecordCard({
  batch,
  schedule,
  compact,
  selected,
  onPress,
  styles,
}: {
  batch: TeacherDemoWorkspace["batches"][number];
  schedule: string;
  compact: boolean;
  selected: boolean;
  onPress: () => void;
  styles: TeacherStyles;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.batchRecord,
        compact && styles.batchRecordCompact,
        selected && styles.dataCardSelected,
      ]}
    >
      <View style={styles.batchRecordHeading}>
        <Text style={styles.dataTitle}>{batch.name}</Text>
        <Text style={styles.tag}>{batch.code || "Assigned"}</Text>
      </View>
      <Text style={styles.dataDetail}>{batch.courseName}</Text>
      {!compact ? (
        <Text style={styles.dataMeta}>
          {formatDate(batch.startDate)} – {formatDate(batch.endDate)}
        </Text>
      ) : null}
      <Text style={styles.dataMeta}>{schedule}</Text>
      <Text style={styles.dataMeta}>{batch.studentCount} assigned learners</Text>
    </Pressable>
  );
}

function ScopeDetail({
  label,
  value,
  styles,
}: {
  label: string;
  value: string;
  styles: TeacherStyles;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function StatCard({
  label,
  value,
  detail,
  styles,
}: {
  label: string;
  value: number | string;
  detail: string;
  styles: TeacherStyles;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statDetail}>{detail}</Text>
    </View>
  );
}

function MobileTeacherDashboard({
  workspace,
  styles,
  iconColor,
  onNavigate,
}: {
  workspace: TeacherDemoWorkspace;
  styles: TeacherStyles;
  iconColor: string;
  onNavigate: (module: TeacherModule) => void;
}) {
  const summary = buildTeacherDashboardSummary(workspace);
  const actions = [
    {
      label: "My Batches",
      detail: `${workspace.batches.length} assigned batch${workspace.batches.length === 1 ? "" : "es"}`,
      slug: "my-batches",
      icon: TEACHER_MODULE_ICONS["my-batches"],
    },
    {
      label: "Mark attendance",
      detail: `${summary.pendingAttendance.length} existing session${summary.pendingAttendance.length === 1 ? "" : "s"} need marks`,
      slug: "attendance",
      icon: TEACHER_MODULE_ICONS.attendance,
    },
    {
      label: "My Timetable",
      detail: `${workspace.sessions.length} existing sessions`,
      slug: "my-timetable",
      icon: TEACHER_MODULE_ICONS["my-timetable"],
    },
    {
      label: "Live Classes",
      detail: "Manage assigned-batch session details",
      slug: "live-classes",
      icon: TEACHER_MODULE_ICONS["live-classes"],
    },
  ];
  const openModule = (slug: string) => {
    const target = TEACHER_MODULES.find((module) => module.slug === slug);
    if (target) onNavigate(target);
  };
  const kpis = [
    {
      label: "Assigned courses",
      value: workspace.courses.length,
      detail: "Linked to assigned batches",
      slug: "my-courses",
    },
    {
      label: "Assigned learners",
      value: workspace.roster.length,
      detail: "Anonymized roster count",
      slug: "my-students",
    },
    {
      label: "Today's classes",
      value: summary.todaySessions.length,
      detail: summary.todaySessions[0]
        ? `Next at ${formatTime(summary.todaySessions[0].startTime)}`
        : "No sessions scheduled",
      slug: "my-timetable",
    },
    {
      label: "Pending attendance",
      value: summary.pendingAttendance.length,
      detail: "Existing sessions only",
      slug: "attendance",
    },
  ];

  return (
    <>
      <View style={styles.statGrid}>
        {kpis.map((kpi) => (
          <Pressable
            accessibilityLabel={`${kpi.label}: ${kpi.value}`}
            accessibilityRole="button"
            key={kpi.label}
            onPress={() => openModule(kpi.slug)}
            style={styles.statCard}
          >
            <Text style={styles.statLabel}>{kpi.label}</Text>
            <Text style={styles.statValue}>{kpi.value}</Text>
            <Text style={styles.statDetail}>{kpi.detail}</Text>
          </Pressable>
        ))}
      </View>

      <Panel
        title="Attendance overview"
        subtitle="Assigned-batch marks only"
        styles={styles}
      >
        <View style={styles.dashboardAttendance}>
          <Text style={styles.attendancePercent}>
            {summary.attendance.markedCount
              ? `${summary.attendance.presentPercentage}%`
              : "—"}
          </Text>
          <Text style={styles.dataMeta}>
            Present among {summary.attendance.markedCount} recorded marks
          </Text>
          <View
            accessibilityLabel={`${summary.attendance.presentPercentage}% present among recorded attendance marks`}
            accessibilityRole="progressbar"
            accessibilityValue={{
              min: 0,
              max: 100,
              now: summary.attendance.presentPercentage,
            }}
            style={styles.attendanceBar}
          >
            <View
              style={[
                styles.attendanceBarFill,
                { width: `${summary.attendance.presentPercentage}%` },
              ]}
            />
          </View>
          <View style={styles.attendanceLegend}>
            <Text style={styles.attendancePresent}>
              {summary.attendance.presentCount} present
            </Text>
            <Text style={styles.attendanceAbsent}>
              {summary.attendance.absentCount} absent
            </Text>
          </View>
          <Text style={styles.caption}>
            Aggregate attendance only; no individual status or performance details are shown.
          </Text>
        </View>
      </Panel>

      <Panel
        title="Today's schedule"
        subtitle={new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(new Date())}
        styles={styles}
      >
        {summary.todaySessions.length ? (
          summary.todaySessions.map((session) => (
            <DataCard
              key={session.id}
              title={session.topic || session.courseName}
              detail={`${session.courseName} · ${session.batchName}`}
              meta={`${formatTime(session.startTime)} – ${formatTime(session.endTime)}`}
              styles={styles}
            />
          ))
        ) : (
          <EmptyState
            title="No classes scheduled today"
            detail="Only sessions linked to your assigned batches appear here."
            styles={styles}
          />
        )}
      </Panel>

      <Panel
        title="Pending tasks"
        subtitle="Attendance for existing sessions"
        styles={styles}
      >
        {summary.pendingAttendance.length ? (
          summary.pendingAttendance.slice(0, 4).map((item) => (
            <Pressable
              accessibilityRole="button"
              key={item.session.id}
              onPress={() => openModule("attendance")}
              style={styles.activityRow}
            >
              <View style={styles.activityDot} />
              <View style={styles.activityCopy}>
                <Text style={styles.dataTitle}>
                  {item.session.topic || "Complete attendance"}
                </Text>
                <Text style={styles.dataMeta}>
                  {item.markedCount} of {item.rosterCount} assigned learners marked · {formatDate(item.session.date)}
                </Text>
              </View>
              <Text style={styles.activityArrow}>›</Text>
            </Pressable>
          ))
        ) : (
          <EmptyState
            title="No pending attendance"
            detail="No current or past assigned session needs additional marks."
            styles={styles}
          />
        )}
      </Panel>

      <Panel
        title="Notifications"
        subtitle="Read-only reminders from your assigned schedule"
        styles={styles}
      >
        {summary.notices.length ? (
          summary.notices.map((notice) => (
            <Pressable
              accessibilityRole="button"
              key={notice.id}
              onPress={() => openModule(notice.moduleSlug)}
              style={styles.activityRow}
            >
              <View style={styles.activityDot} />
              <View style={styles.activityCopy}>
                <Text style={styles.dataTitle}>{notice.title}</Text>
                <Text style={styles.dataMeta}>{notice.detail}</Text>
              </View>
              <Text style={styles.activityArrow}>›</Text>
            </Pressable>
          ))
        ) : (
          <EmptyState
            title="You're up to date"
            detail="No schedule or attendance reminders are available."
            styles={styles}
          />
        )}
      </Panel>

      <Panel
        title="AI insights"
        subtitle="Local summaries from assigned schedule and attendance totals"
        styles={styles}
      >
        {summary.insights.map((insight) => (
          <View key={insight.title} style={styles.insightCard}>
            <Text style={styles.insightMark}>AI</Text>
            <View style={styles.insightCopy}>
              <Text style={styles.dataTitle}>{insight.title}</Text>
              <Text style={styles.dataMeta}>{insight.detail}</Text>
            </View>
          </View>
        ))}
        <Text style={styles.caption}>
          Generated locally from permitted aggregates; no external AI service is used.
        </Text>
      </Panel>

      <Panel
        title="Upcoming sessions"
        subtitle="Schedule metadata for assigned batches"
        styles={styles}
      >
        {summary.upcomingSessions.length ? (
          summary.upcomingSessions.map((session) => (
            <DataCard
              key={session.id}
              title={session.topic || session.courseName}
              detail={`${session.courseName} · ${session.batchName}`}
              meta={`${formatDate(session.date)} · ${formatTime(session.startTime)} – ${formatTime(session.endTime)}`}
              styles={styles}
            />
          ))
        ) : (
          <EmptyState
            title="No session details available"
            detail="Sessions from assigned batches will appear here."
            styles={styles}
          />
        )}
      </Panel>

      <Panel
        title="Quick actions"
        subtitle="Open permitted Teacher workflows"
        styles={styles}
      >
        {actions.map((action) => (
          <Pressable
            accessibilityRole="button"
            key={action.slug}
            onPress={() => openModule(action.slug)}
            style={styles.activityRow}
          >
            <View style={styles.quickActionIcon}>
              <Ionicons color={iconColor} name={action.icon} size={17} />
            </View>
            <View style={styles.activityCopy}>
              <Text style={styles.dataTitle}>{action.label}</Text>
              <Text style={styles.dataMeta}>{action.detail}</Text>
            </View>
            <Text style={styles.activityArrow}>›</Text>
          </Pressable>
        ))}
      </Panel>
    </>
  );
}

export default function TeacherPortal({
  onReady,
  onLogout,
  onThemeChange,
  teacherId,
}: {
  onReady: () => void;
  onLogout: () => void;
  onThemeChange: (theme: AdminTheme) => void;
  teacherId: string;
}) {
  const [themeState, setThemeState] = useState(() => {
    try {
      return { theme: readMobileTeacherTheme(), error: "" };
    } catch (error) {
      return {
        theme: "dark" as AdminTheme,
        error: `Unable to load the saved theme preference: ${getErrorMessage(error)}`,
      };
    }
  });
  const [workspace, setWorkspace] = useState<TeacherDemoWorkspace | null>(null);
  const [loadError, setLoadError] = useState("");
  const [teacherIdentities, setTeacherIdentities] = useState<
    TeacherDemoIdentity[]
  >([]);
  const [activeTeacherId, setActiveTeacherId] = useState<string | null>(teacherId);
  const [identityReady, setIdentityReady] = useState(false);
  const [identityError, setIdentityError] = useState("");
  const [activeSlug, setActiveSlug] = useState("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moduleSearch, setModuleSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<AdminTheme>(themeState.theme);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [attendanceDraft, setAttendanceDraft] = useState<
    Record<string, "present" | "absent">
  >({});
  const [attendanceCourseFilter, setAttendanceCourseFilter] = useState("");
  const [attendanceBatchFilter, setAttendanceBatchFilter] = useState("");
  const [attendanceMonthFilter, setAttendanceMonthFilter] = useState("");
  const [attendanceSearch, setAttendanceSearch] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedContentBatchId, setSelectedContentBatchId] = useState("");
  const [selectedContentModuleId, setSelectedContentModuleId] = useState("");
  const [selectedContentLessonId, setSelectedContentLessonId] = useState("");
  const [courseContentTab, setCourseContentTab] = useState<
    "lessons" | "resources"
  >("lessons");
  const [courseContentTopicSearch, setCourseContentTopicSearch] = useState("");
  const [courseContentSearch, setCourseContentSearch] = useState("");
  const [studyMaterialSearch, setStudyMaterialSearch] = useState("");
  const [studyMaterialCourseFilter, setStudyMaterialCourseFilter] =
    useState("");
  const [studyMaterialBatchFilter, setStudyMaterialBatchFilter] = useState("");
  const [studyMaterialCategoryFilter, setStudyMaterialCategoryFilter] =
    useState<TeacherStudyMaterialFilters["category"]>("");
  const [selectedStudyMaterialId, setSelectedStudyMaterialId] = useState("");
  const [liveClassSearch, setLiveClassSearch] = useState("");
  const [liveClassCourseFilter, setLiveClassCourseFilter] = useState("");
  const [liveClassBatchFilter, setLiveClassBatchFilter] = useState("");
  const [liveClassMonthFilter, setLiveClassMonthFilter] = useState("");
  const [selectedLiveClassId, setSelectedLiveClassId] = useState("");
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [assignmentCourseFilter, setAssignmentCourseFilter] = useState("");
  const [assignmentBatchFilter, setAssignmentBatchFilter] = useState("");
  const [assignmentMonthFilter, setAssignmentMonthFilter] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [projectCourseFilter, setProjectCourseFilter] = useState("");
  const [projectBatchFilter, setProjectBatchFilter] = useState("");
  const [projectMonthFilter, setProjectMonthFilter] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [examSearch, setExamSearch] = useState("");
  const [examCourseFilter, setExamCourseFilter] = useState("");
  const [examBatchFilter, setExamBatchFilter] = useState("");
  const [examMonthFilter, setExamMonthFilter] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");
  const [batchSearch, setBatchSearch] = useState("");
  const [batchStartDateFilter, setBatchStartDateFilter] = useState("");
  const [batchEndDateFilter, setBatchEndDateFilter] = useState("");
  const [batchScheduleFilter, setBatchScheduleFilter] = useState<
    "" | "scheduled" | "unscheduled"
  >("");
  const [batchFiltersExpanded, setBatchFiltersExpanded] = useState(false);
  const [batchCompactView, setBatchCompactView] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentBatchFilter, setStudentBatchFilter] = useState("");
  const [studentCourseFilter, setStudentCourseFilter] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [batchCourseFilter, setBatchCourseFilter] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [timetableBatchFilter, setTimetableBatchFilter] = useState("");
  const [timetableCourseFilter, setTimetableCourseFilter] = useState("");
  const [timetableSearch, setTimetableSearch] = useState("");
  const [timetableDate, setTimetableDate] = useState(getTodayTimetableDate);
  const [timetableDatePickerOpen, setTimetableDatePickerOpen] = useState(false);
  const [timetableView, setTimetableView] = useState<TeacherTimetableView>("week");
  const [selectedTimetableSessionId, setSelectedTimetableSessionId] = useState("");
  const [courseSearch, setCourseSearch] = useState("");
  const [courseCategoryFilter, setCourseCategoryFilter] = useState("");
  const [courseBatchFilter, setCourseBatchFilter] = useState("");
  const [selectedCoreCourseId, setSelectedCoreCourseId] = useState("");
  const [liveFormOpen, setLiveFormOpen] = useState(false);
  const [editingLiveClass, setEditingLiveClass] =
    useState<TeacherLiveClass | null>(null);
  const [liveDraft, setLiveDraft] = useState<TeacherLiveClassInput>({
    batchId: "",
    title: "",
    date: "",
    startTime: "",
    endTime: "",
    joinUrl: "",
  });

  const palette = palettes[theme];
  const styles = useMemo(() => createStyles(palette), [palette]);
  const activeModule =
    TEACHER_MODULES.find((module) => module.slug === activeSlug) ??
    TEACHER_MODULES[0];
  const filteredModules = useMemo(() => {
    const query = moduleSearch.trim().toLocaleLowerCase();
    return query
      ? TEACHER_MODULES.filter((module) =>
          module.label.toLocaleLowerCase().includes(query),
        )
      : TEACHER_MODULES;
  }, [moduleSearch]);
  const attendanceSessions = useMemo(
    () =>
      workspace
        ? filterTeacherAttendanceSessions(workspace, {
            courseId: attendanceCourseFilter,
            batchId: attendanceBatchFilter,
            month: attendanceMonthFilter,
            search: attendanceSearch,
          })
        : [],
    [
      attendanceBatchFilter,
      attendanceCourseFilter,
      attendanceMonthFilter,
      attendanceSearch,
      workspace,
    ],
  );
  const liveClasses = useMemo(
    () =>
      workspace
        ? filterTeacherLiveClasses(workspace, {
            search: liveClassSearch,
            courseId: liveClassCourseFilter,
            batchId: liveClassBatchFilter,
            month: liveClassMonthFilter,
          })
        : [],
    [
      liveClassBatchFilter,
      liveClassCourseFilter,
      liveClassMonthFilter,
      liveClassSearch,
      workspace,
    ],
  );
  const assignments = useMemo(
    () =>
      workspace
        ? filterTeacherAssignments(workspace, {
            search: assignmentSearch,
            courseId: assignmentCourseFilter,
            batchId: assignmentBatchFilter,
            month: assignmentMonthFilter,
          })
        : [],
    [
      assignmentBatchFilter,
      assignmentCourseFilter,
      assignmentMonthFilter,
      assignmentSearch,
      workspace,
    ],
  );
  const projects = useMemo(
    () =>
      workspace
        ? filterTeacherProjects(workspace, {
            search: projectSearch,
            courseId: projectCourseFilter,
            batchId: projectBatchFilter,
            month: projectMonthFilter,
          })
        : [],
    [
      projectBatchFilter,
      projectCourseFilter,
      projectMonthFilter,
      projectSearch,
      workspace,
    ],
  );
  const exams = useMemo(
    () =>
      workspace
        ? filterTeacherExams(workspace, {
            search: examSearch,
            courseId: examCourseFilter,
            batchId: examBatchFilter,
            month: examMonthFilter,
          })
        : [],
    [examBatchFilter, examCourseFilter, examMonthFilter, examSearch, workspace],
  );

  useEffect(() => {
    try {
      const service = createMobileAdminDataService();
      const identities = listTeacherDemoIdentities(service);
      const activeIdentity = identities.find(
        (identity) => identity.id === teacherId,
      );
      if (!activeIdentity) {
        throw new AdminDataError(
          "not-found",
          "The signed-in Teacher identity is unavailable.",
        );
      }
      setTeacherIdentities([activeIdentity]);
      setActiveTeacherId(activeIdentity?.id ?? null);
      setIdentityError("");
    } catch (caught) {
      setIdentityError(getErrorMessage(caught));
    } finally {
      setIdentityReady(true);
    }
  }, [teacherId]);

  useEffect(() => {
    if (!activeTeacherId) {
      setWorkspace(null);
      setLoadError("");
      return;
    }
    try {
      setWorkspace(
        loadTeacherDemoWorkspace(
          createMobileAdminDataService(),
          createMobileKeyValueStorage(),
          activeTeacherId,
        ),
      );
      setLoadError("");
    } catch (caught) {
      setWorkspace(null);
      setLoadError(getErrorMessage(caught));
    }
  }, [activeTeacherId, refreshKey]);

  useEffect(() => {
    if (identityReady && (workspace !== null || loadError !== "")) {
      onReady();
    }
  }, [identityReady, loadError, onReady, workspace]);

  useEffect(() => {
    setAttendanceCourseFilter("");
    setAttendanceBatchFilter("");
    setAttendanceMonthFilter("");
    setAttendanceSearch("");
    setSelectedSessionId("");
    setAttendanceDraft({});
    setError("");
    setNotice("");
    setStudyMaterialSearch("");
    setStudyMaterialCourseFilter("");
    setStudyMaterialBatchFilter("");
    setStudyMaterialCategoryFilter("");
    setSelectedStudyMaterialId("");
    setLiveClassSearch("");
    setLiveClassCourseFilter("");
    setLiveClassBatchFilter("");
    setLiveClassMonthFilter("");
    setSelectedLiveClassId("");
    setAssignmentSearch("");
    setAssignmentCourseFilter("");
    setAssignmentBatchFilter("");
    setAssignmentMonthFilter("");
    setSelectedAssignmentId("");
    setProjectSearch("");
    setProjectCourseFilter("");
    setProjectBatchFilter("");
    setProjectMonthFilter("");
    setSelectedProjectId("");
    setExamSearch("");
    setExamCourseFilter("");
    setExamBatchFilter("");
    setExamMonthFilter("");
    setSelectedExamId("");
  }, [activeTeacherId]);

  useEffect(() => {
    if (!workspace) return;
    if (!liveClasses.some((session) => session.id === selectedLiveClassId)) {
      setSelectedLiveClassId(liveClasses[0]?.id ?? "");
    }
    if (!assignments.some((assignment) => assignment.id === selectedAssignmentId)) {
      setSelectedAssignmentId(assignments[0]?.id ?? "");
    }
    if (!projects.some((project) => project.id === selectedProjectId)) {
      setSelectedProjectId(projects[0]?.id ?? "");
    }
    if (!exams.some((exam) => exam.id === selectedExamId)) {
      setSelectedExamId(exams[0]?.id ?? "");
    }
    if (!attendanceSessions.some((session) => session.id === selectedSessionId)) {
      setSelectedSessionId(attendanceSessions[0]?.id ?? "");
      setAttendanceDraft({});
      setError("");
      setNotice("");
    }
    if (!workspace.courses.some((course) => course.id === selectedCourseId)) {
      setSelectedCourseId(workspace.courses[0]?.id ?? "");
    }
    if (
      !workspace.batches.some(
        (batch) =>
          batch.id === selectedContentBatchId &&
          batch.courseId === selectedCourseId,
      )
    ) {
      setSelectedContentBatchId(
        workspace.batches.find((batch) => batch.courseId === selectedCourseId)
          ?.id ?? "",
      );
    }
    if (
      !workspace.courseContentModules.some(
        (module) =>
          module.id === selectedContentModuleId &&
          module.courseId === selectedCourseId &&
          module.batchId === selectedContentBatchId,
      )
    ) {
      setSelectedContentModuleId(
        workspace.courseContentModules.find(
          (module) =>
            module.courseId === selectedCourseId &&
            module.batchId === selectedContentBatchId,
        )?.id ?? "",
      );
    }
  }, [
    selectedContentBatchId,
    selectedContentModuleId,
    selectedCourseId,
    assignments,
    selectedAssignmentId,
    projects,
    selectedProjectId,
    exams,
    selectedExamId,
    liveClasses,
    selectedLiveClassId,
    attendanceSessions,
    selectedSessionId,
    workspace,
  ]);

  function navigate(module: TeacherModule) {
    setActiveSlug(module.slug);
    setDrawerOpen(false);
    setModuleSearch("");
    setNotice("");
    setError("");
  }

  function navigateToSlug(slug: string) {
    const module = TEACHER_MODULES.find((entry) => entry.slug === slug);
    if (!module) {
      setError("The requested Teacher module is unavailable.");
      return;
    }
    navigate(module);
  }

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    try {
      writeMobileTeacherTheme(nextTheme);
      setTheme(nextTheme);
      setThemeState({ theme: nextTheme, error: "" });
      onThemeChange(nextTheme);
    } catch (caught) {
      setThemeState((current) => ({
        ...current,
        error: `Unable to save the theme preference: ${getErrorMessage(caught)}`,
      }));
    }
  }

  function saveAttendance() {
    if (!workspace || !activeTeacherId) return;
    const session = attendanceSessions.find(
      (item) => item.id === selectedSessionId,
    );
    if (!session) {
      setError("Select an existing session from an assigned batch.");
      return;
    }
    const roster = workspace.roster.filter(
      (student) => student.batchId === session.batchId,
    );
    const marks = [];
    for (const student of roster) {
      const current = workspace.attendance.find(
        (mark) =>
          mark.sessionId === session.id && mark.studentId === student.studentId,
      );
      const status =
        attendanceDraft[student.studentId] ??
        (current?.status === "present" || current?.status === "absent"
          ? current.status
          : undefined);
      if (status !== "present" && status !== "absent") {
        setError("Choose Present or Absent for every learner before saving.");
        return;
      }
      marks.push({ studentId: student.studentId, status });
    }
    if (!roster.length) {
      setError("There are no enrolled learners to mark for this session.");
      return;
    }
    try {
      saveTeacherAttendance(
        createMobileAdminDataService(),
        activeTeacherId,
        session.id,
        marks,
      );
      setError("");
      setNotice("Attendance saved to local demo data.");
      setAttendanceDraft({});
      setRefreshKey((key) => key + 1);
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  function openLiveClassForm(record?: TeacherLiveClass) {
    if (!workspace) return;
    setEditingLiveClass(record ?? null);
    setLiveDraft(
      record
        ? { ...record }
        : {
            batchId: workspace.batches[0]?.id ?? "",
            title: "",
            date: "",
            startTime: "",
            endTime: "",
            joinUrl: "",
          },
    );
    setError("");
    setLiveFormOpen(true);
  }

  function saveLiveClass() {
    if (!workspace || !activeTeacherId) return;
    try {
      const service = createMobileAdminDataService();
      const storage = createMobileKeyValueStorage();
      let saved: TeacherLiveClass;
      if (editingLiveClass) {
        saved = updateTeacherLiveClass(
          service,
          storage,
          activeTeacherId,
          editingLiveClass.id,
          liveDraft,
        );
        setNotice("Session details updated in local demo data.");
      } else {
        saved = createTeacherLiveClass(
          service,
          storage,
          activeTeacherId,
          liveDraft,
        );
        setNotice("Session added to local demo data.");
      }
      setSelectedLiveClassId(saved.id);
      setLiveFormOpen(false);
      setEditingLiveClass(null);
      setError("");
      setRefreshKey((key) => key + 1);
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  async function openJoinLink(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      setError("Unable to open the external joining link on this device.");
    }
  }

  function renderModule(module: TeacherModule) {
    if (module.access === "blocked") {
      return (
        <Panel title="Access restricted" styles={styles}>
          <Text style={styles.bodyText}>
            {module.accessNote ??
              "This module is unavailable under the current Teacher permission matrix."}
          </Text>
          <Text style={styles.caption}>
            No module records or actions are loaded here.
          </Text>
        </Panel>
      );
    }
    if (!workspace) {
      return loadError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{loadError}</Text>
        </View>
      ) : (
        <Text style={styles.bodyText}>Loading assigned demo data…</Text>
      );
    }

    switch (module.slug) {
      case "dashboard":
        return (
          <MobileTeacherDashboard
            iconColor={palette.primary}
            onNavigate={navigate}
            styles={styles}
            workspace={workspace}
          />
        );
      case "my-batches": {
        const validDateFilters =
          isValidDateFilter(batchStartDateFilter) &&
          isValidDateFilter(batchEndDateFilter);
        const batches = filterTeacherMyBatches(workspace, {
          search: batchSearch,
          courseId: batchCourseFilter,
          schedule: batchScheduleFilter,
          startsOnOrAfter: batchStartDateFilter,
          endsOnOrBefore: batchEndDateFilter,
        });
        const selectedBatch = batches.find((batch) => batch.id === selectedBatchId);
        const selectedSessions = selectedBatch
          ? workspace.sessions
              .filter((session) => session.batchId === selectedBatch.id)
              .sort((left, right) =>
                `${left.date} ${left.startTime}`.localeCompare(
                  `${right.date} ${right.startTime}`,
                ),
              )
          : [];
        const selectedLearners = selectedBatch
          ? workspace.roster.filter(
              (student) =>
                student.batchId === selectedBatch.id &&
                student.isDashboardDemoStudent,
            )
          : [];
        const clearBatchFilters = () => {
          setBatchSearch("");
          setBatchCourseFilter("");
          setBatchScheduleFilter("");
          setBatchStartDateFilter("");
          setBatchEndDateFilter("");
        };
        return (
          <>
            <View style={styles.statGrid}>
              <StatCard
                label="Assigned batches"
                value={workspace.batches.length}
                detail="Current teaching scope"
                styles={styles}
              />
              <StatCard
                label="Linked courses"
                value={workspace.courses.length}
                detail="From assigned batches"
                styles={styles}
              />
              <StatCard
                label="Enrolled learners"
                value={workspace.roster.length}
                detail="Anonymized assigned roster"
                styles={styles}
              />
              <StatCard
                label="Scheduled sessions"
                value={workspace.sessions.length}
                detail="Existing assigned-batch sessions"
                styles={styles}
              />
            </View>
            <Panel
              title="My Batches"
              subtitle={`${batches.length} of ${workspace.batches.length} assigned batches`}
              styles={styles}
            >
              <TextInput
                accessibilityLabel="Search assigned batches"
                onChangeText={setBatchSearch}
                placeholder="Search batch or course..."
                placeholderTextColor={palette.muted}
                style={styles.filterInput}
                value={batchSearch}
              />
              <View style={styles.batchFilterActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: batchFiltersExpanded }}
                  onPress={() =>
                    setBatchFiltersExpanded((expanded) => !expanded)
                  }
                  style={styles.filterAction}
                >
                  <Text style={styles.filterActionText}>
                    {batchFiltersExpanded ? "Hide filters" : "More filters"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={clearBatchFilters}
                  style={styles.filterAction}
                >
                  <Text style={styles.filterActionText}>Clear filters</Text>
                </Pressable>
              </View>
              <ScrollView
                horizontal
                contentContainerStyle={styles.chipRow}
                showsHorizontalScrollIndicator={false}
              >
                {[{ id: "", name: "All courses" }, ...workspace.courses].map((course) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: batchCourseFilter === course.id }}
                    key={course.id || "all"}
                    onPress={() => setBatchCourseFilter(course.id)}
                    style={[
                      styles.sessionChip,
                      batchCourseFilter === course.id && styles.sessionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        batchCourseFilter === course.id && styles.sessionChipTextSelected,
                      ]}
                    >
                      {course.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              {batchFiltersExpanded ? (
                <View style={styles.batchDateFilters}>
                  <Text style={styles.fieldLabel}>Existing session schedule</Text>
                  <View style={styles.batchLayoutToggle}>
                    {(
                      [
                      { label: "Any schedule", value: "" },
                      { label: "Has sessions", value: "scheduled" },
                      { label: "No sessions", value: "unscheduled" },
                      ] as const
                    ).map((option) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: batchScheduleFilter === option.value,
                        }}
                        key={option.label}
                        onPress={() => setBatchScheduleFilter(option.value)}
                        style={[
                          styles.sessionChip,
                          batchScheduleFilter === option.value &&
                            styles.sessionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sessionChipText,
                            batchScheduleFilter === option.value &&
                              styles.sessionChipTextSelected,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.batchDateField}>
                    <Text style={styles.fieldLabel}>Starts on or after</Text>
                    <TextInput
                      accessibilityLabel="Filter batches starting on or after"
                      onChangeText={setBatchStartDateFilter}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={palette.muted}
                      style={styles.filterInput}
                      value={batchStartDateFilter}
                    />
                  </View>
                  <View style={styles.batchDateField}>
                    <Text style={styles.fieldLabel}>Ends on or before</Text>
                    <TextInput
                      accessibilityLabel="Filter batches ending on or before"
                      onChangeText={setBatchEndDateFilter}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={palette.muted}
                      style={styles.filterInput}
                      value={batchEndDateFilter}
                    />
                  </View>
                  {!validDateFilters ? (
                    <Text style={styles.errorText}>
                      Enter valid dates in YYYY-MM-DD format.
                    </Text>
                  ) : null}
                </View>
              ) : null}
              <Text style={styles.scopeCaption}>Assigned scope</Text>
              <View style={styles.batchLayoutToggle}>
                {[
                  { label: "Card view", compact: false },
                  { label: "Compact list", compact: true },
                ].map((layout) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: batchCompactView === layout.compact,
                    }}
                    key={layout.label}
                    onPress={() => setBatchCompactView(layout.compact)}
                    style={[
                      styles.sessionChip,
                      batchCompactView === layout.compact &&
                        styles.sessionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        batchCompactView === layout.compact &&
                          styles.sessionChipTextSelected,
                      ]}
                    >
                      {layout.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {batches.length ? (
                batches.map((batch) => (
                  <BatchRecordCard
                    key={batch.id}
                    batch={batch}
                    schedule={
                      workspace.sessions
                        .filter((session) => session.batchId === batch.id)
                        .sort((left, right) =>
                          `${left.date} ${left.startTime}`.localeCompare(
                            `${right.date} ${right.startTime}`,
                          ),
                        )
                        .map(
                          (session) =>
                            `${formatDate(session.date)} · ${formatTime(session.startTime)}`,
                        )
                        .join(" · ") || "No existing session schedule"
                    }
                    compact={batchCompactView}
                    selected={selectedBatchId === batch.id}
                    onPress={() => setSelectedBatchId(batch.id)}
                    styles={styles}
                  />
                ))
              ) : (
                <EmptyState
                  title={
                    workspace.batches.length
                      ? "No batches match these filters"
                      : "No batches assigned"
                  }
                  detail="Only batches assigned to this Teacher account are shown."
                  styles={styles}
                />
              )}
              {selectedBatch ? (
                <Panel
                  title={selectedBatch.name}
                  subtitle="Assigned batch details"
                  styles={styles}
                >
                  <ScopeDetail label="Course" value={selectedBatch.courseName} styles={styles} />
                  {selectedBatch.code ? (
                    <ScopeDetail label="Batch code" value={selectedBatch.code} styles={styles} />
                  ) : null}
                  {selectedBatch.startDate || selectedBatch.endDate ? (
                    <ScopeDetail
                      label="Batch date range"
                      value={`${formatDate(selectedBatch.startDate)} – ${formatDate(selectedBatch.endDate)}`}
                      styles={styles}
                    />
                  ) : null}
                  <ScopeDetail label="Enrolled learners" value={String(selectedBatch.studentCount)} styles={styles} />
                  <Text style={styles.sectionLabel}>Schedule</Text>
                  {selectedSessions.length ? (
                    selectedSessions.map((session) => (
                      <DataCard
                        key={session.id}
                        title={session.topic || session.courseName}
                        detail={`${formatDate(session.date)} · ${formatTime(session.startTime)} – ${formatTime(session.endTime)}`}
                        meta={`${session.courseName} · ${session.batchName}`}
                        styles={styles}
                      />
                    ))
                  ) : (
                    <Text style={styles.caption}>
                      No existing schedule sessions are linked to this batch.
                    </Text>
                  )}
                  <Text style={styles.caption}>
                    Schedule details come from existing assigned-batch sessions; no recurrence is inferred.
                  </Text>
                  <Text style={styles.sectionLabel}>Assigned learners</Text>
                  {selectedLearners.length ? (
                    <>
                      <View style={styles.batchLearnerList}>
                        {selectedLearners.map((learner) => (
                          <Text
                            key={learner.studentId}
                            style={styles.batchLearner}
                          >
                            {learner.label}
                          </Text>
                        ))}
                      </View>
                      <Text style={styles.caption}>
                        Five fictional demo learners are shown from this assigned batch. One pre-existing demo enrollment is preserved in the total of {selectedBatch.studentCount}; student IDs, names, contact, fee, and account details are hidden.
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.caption}>
                      No enrolled learners are linked to this assigned batch.
                    </Text>
                  )}
                  <View style={styles.actionRow}>
                    <ActionButton
                      label="View timetable"
                      onPress={() => navigateToSlug("my-timetable")}
                      styles={styles}
                      tone="secondary"
                    />
                    <ActionButton
                      label="Open attendance"
                      onPress={() => navigateToSlug("attendance")}
                      styles={styles}
                      tone="secondary"
                    />
                  </View>
                </Panel>
              ) : null}
            </Panel>
          </>
        );
      }
      case "my-students": {
        const roster = filterTeacherMyStudents(workspace);
        const students = filterTeacherMyStudents(workspace, {
          search: studentSearch,
          batchId: studentBatchFilter,
          courseId: studentCourseFilter,
        });
        const selectedStudent = students.find(
          (student) => student.studentId === selectedStudentId,
        );
        const clearStudentFilters = () => {
          setStudentSearch("");
          setStudentBatchFilter("");
          setStudentCourseFilter("");
          setSelectedStudentId("");
        };
        return (
          <>
            <View style={styles.statGrid}>
              <StatCard
                label="Assigned learners"
                value={roster.length}
                detail="Anonymized roster only"
                styles={styles}
              />
              <StatCard
                label="Linked courses"
                value={workspace.courses.length}
                detail="From assigned batches"
                styles={styles}
              />
              <StatCard
                label="Assigned batches"
                value={workspace.batches.length}
                detail="Current teaching scope"
                styles={styles}
              />
              <StatCard
                label="Profile access"
                value="Safe"
                detail="Sensitive student details hidden"
                styles={styles}
              />
            </View>
            <Panel
              title="My Students"
              subtitle={`${students.length} of ${roster.length} anonymized assigned learners`}
              styles={styles}
            >
            <TextInput
              accessibilityLabel="Search anonymized roster"
              onChangeText={setStudentSearch}
              placeholder="Search learner, course, or batch..."
              placeholderTextColor={palette.muted}
              style={styles.filterInput}
              value={studentSearch}
            />
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[{ id: "", name: "All assigned batches" }, ...workspace.batches].map(
                (batch) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: studentBatchFilter === batch.id,
                    }}
                    key={batch.id || "all"}
                    onPress={() => setStudentBatchFilter(batch.id)}
                    style={[
                      styles.sessionChip,
                      studentBatchFilter === batch.id &&
                        styles.sessionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        studentBatchFilter === batch.id &&
                          styles.sessionChipTextSelected,
                      ]}
                    >
                      {batch.name}
                    </Text>
                  </Pressable>
                ),
              )}
            </ScrollView>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[{ id: "", name: "All courses" }, ...workspace.courses].map((course) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: studentCourseFilter === course.id }}
                  key={course.id || "all"}
                  onPress={() => setStudentCourseFilter(course.id)}
                  style={[
                    styles.sessionChip,
                    studentCourseFilter === course.id && styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      studentCourseFilter === course.id && styles.sessionChipTextSelected,
                    ]}
                  >
                    {course.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              onPress={clearStudentFilters}
              style={styles.filterAction}
            >
              <Text style={styles.filterActionText}>Clear filters</Text>
            </Pressable>
            <Text style={styles.scopeCaption}>
              {students.length} assigned learner{students.length === 1 ? "" : "s"} · student identifiers and personal data are hidden
            </Text>
            {students.length ? (
              students.map((student) => (
                <SelectableDataCard
                  key={student.studentId}
                  title={student.label}
                  detail={student.courseName}
                  meta={student.batchName}
                  selected={selectedStudentId === student.studentId}
                  onPress={() => setSelectedStudentId(student.studentId)}
                  styles={styles}
                />
              ))
            ) : (
              <EmptyState
                title={
                  roster.length
                    ? "No learners match these filters"
                    : "No learners in this scope"
                }
                detail="Only anonymized roster entries from assigned batches are displayed."
                styles={styles}
              />
            )}
            {selectedStudent ? (
              <Panel
                title={selectedStudent.label}
                subtitle="Anonymized assigned-roster entry"
                styles={styles}
              >
                <ScopeDetail label="Course" value={selectedStudent.courseName} styles={styles} />
                <ScopeDetail label="Assigned batch" value={selectedStudent.batchName} styles={styles} />
                <Text style={styles.caption}>
                  Personal identifiers, contact details, attendance status,
                  fees, and account information are not shown.
                </Text>
                <ActionButton
                  label="Close profile"
                  onPress={() => setSelectedStudentId("")}
                  styles={styles}
                  tone="secondary"
                />
                <ActionButton
                  label="View assigned batches"
                  onPress={() => navigateToSlug("my-batches")}
                  styles={styles}
                  tone="secondary"
                />
              </Panel>
            ) : null}
          </Panel>
          </>
        );
      }
      case "my-timetable": {
        const dates = getTeacherTimetableDates(timetableDate, timetableView);
        const sessions = filterTeacherTimetableSessions(workspace, {
          date: timetableDate,
          view: timetableView,
          batchId: timetableBatchFilter,
          courseId: timetableCourseFilter,
          search: timetableSearch,
        });
        const selectedSession = sessions.find(
          (session) => session.id === selectedTimetableSessionId,
        );
        const rangeLabel =
          timetableView === "day"
            ? formatDate(timetableDate)
            : `${formatTimetableDay(dates[0])} – ${formatTimetableDay(dates[dates.length - 1])}`;
        const changeTimetableDate = (direction: -1 | 1) =>
          setTimetableDate(
            shiftTeacherTimetableDate(
              timetableDate,
              direction * (timetableView === "week" ? 7 : 1),
            ),
          );
        return (
          <Panel
            title="My Timetable"
            subtitle={`${sessions.length} existing assigned session${sessions.length === 1 ? "" : "s"} · read only`}
            styles={styles}
          >
            <View style={styles.timetableControls}>
              <View style={styles.batchLayoutToggle}>
                {(["day", "week"] as const).map((view) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: timetableView === view }}
                    key={view}
                    onPress={() => setTimetableView(view)}
                    style={[
                      styles.sessionChip,
                      timetableView === view && styles.sessionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        timetableView === view && styles.sessionChipTextSelected,
                      ]}
                    >
                      {view === "day" ? "Day" : "Week"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.timetableDateRow}>
                <Pressable
                  accessibilityLabel={`Previous ${timetableView}`}
                  accessibilityRole="button"
                  onPress={() => changeTimetableDate(-1)}
                  style={styles.timetableNavButton}
                >
                  <Text style={styles.timetableNavButtonText}>‹</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="Go to today"
                  accessibilityRole="button"
                  onPress={() => setTimetableDate(getTodayTimetableDate())}
                  style={styles.timetableNavButton}
                >
                  <Text style={styles.timetableNavButtonText}>Today</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="Choose timetable date"
                  accessibilityRole="button"
                  onPress={() => setTimetableDatePickerOpen(true)}
                  style={styles.timetableNavButton}
                >
                  <Text style={styles.timetableNavButtonText}>Choose date</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel={`Next ${timetableView}`}
                  accessibilityRole="button"
                  onPress={() => changeTimetableDate(1)}
                  style={styles.timetableNavButton}
                >
                  <Text style={styles.timetableNavButtonText}>›</Text>
                </Pressable>
                <Text accessibilityLiveRegion="polite" style={styles.timetableDateLabel}>
                  {rangeLabel}
                </Text>
              </View>
              {timetableDatePickerOpen ? (
                <View>
                  <DateTimePicker
                    display={Platform.OS === "ios" ? "inline" : "default"}
                    mode="date"
                    onChange={(event: DateTimePickerEvent, value?: Date) => {
                      if (event.type === "set" && value) {
                        setTimetableDate(getTeacherTimetableDateKey(value));
                      }
                      if (Platform.OS !== "ios" || event.type === "dismissed") {
                        setTimetableDatePickerOpen(false);
                      }
                    }}
                    value={new Date(
                      Number(timetableDate.slice(0, 4)),
                      Number(timetableDate.slice(5, 7)) - 1,
                      Number(timetableDate.slice(8, 10)),
                    )}
                  />
                  {Platform.OS === "ios" ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setTimetableDatePickerOpen(false)}
                      style={styles.filterAction}
                    >
                      <Text style={styles.filterActionText}>Done</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
            <TextInput
              accessibilityLabel="Search assigned sessions"
              onChangeText={setTimetableSearch}
              placeholder="Search topic, batch, or course..."
              placeholderTextColor={palette.muted}
              style={styles.filterInput}
              value={timetableSearch}
            />
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[{ id: "", name: "All assigned batches" }, ...workspace.batches].map(
                (batch) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: timetableBatchFilter === batch.id,
                    }}
                    key={batch.id || "all"}
                    onPress={() => setTimetableBatchFilter(batch.id)}
                    style={[
                      styles.sessionChip,
                      timetableBatchFilter === batch.id &&
                        styles.sessionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        timetableBatchFilter === batch.id &&
                          styles.sessionChipTextSelected,
                      ]}
                    >
                      {batch.name}
                    </Text>
                  </Pressable>
                ),
              )}
            </ScrollView>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[{ id: "", name: "All courses" }, ...workspace.courses].map(
                (course) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: timetableCourseFilter === course.id,
                    }}
                    key={course.id || "all"}
                    onPress={() => setTimetableCourseFilter(course.id)}
                    style={[
                      styles.sessionChip,
                      timetableCourseFilter === course.id &&
                        styles.sessionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        timetableCourseFilter === course.id &&
                          styles.sessionChipTextSelected,
                      ]}
                    >
                      {course.name}
                    </Text>
                  </Pressable>
                ),
              )}
            </ScrollView>
            <View style={styles.batchFilterActions}>
              <Text style={styles.scopeCaption}>
                {workspace.teacherName} · assigned scope
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setTimetableBatchFilter("");
                  setTimetableCourseFilter("");
                  setTimetableSearch("");
                  setSelectedTimetableSessionId("");
                }}
                style={styles.filterAction}
              >
                <Text style={styles.filterActionText}>Clear filters</Text>
              </Pressable>
            </View>
            {sessions.length ? (
              dates.map((day) => {
                const daySessions = sessions.filter(
                  (session) => session.date === day,
                );
                return (
                  <View key={day} style={styles.timetableDayGroup}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Show ${formatTimetableDay(day)} in day view`}
                      onPress={() => {
                        setTimetableDate(day);
                        setTimetableView("day");
                      }}
                      style={styles.timetableDayHeading}
                    >
                      <Text style={styles.timetableDayTitle}>
                        {formatTimetableDay(day)}
                      </Text>
                      <Text style={styles.timetableDayCount}>
                        {daySessions.length} session{daySessions.length === 1 ? "" : "s"}
                      </Text>
                    </Pressable>
                    {daySessions.length ? (
                      daySessions.map((session) => (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{
                            selected:
                              selectedTimetableSessionId === session.id,
                          }}
                          key={session.id}
                          onPress={() =>
                            setSelectedTimetableSessionId(session.id)
                          }
                          style={[
                            styles.timetableEvent,
                            selectedTimetableSessionId === session.id &&
                              styles.timetableEventSelected,
                          ]}
                        >
                          <Text style={styles.timetableEventTime}>
                            {formatTime(session.startTime)} – {formatTime(session.endTime)}
                          </Text>
                          <Text style={styles.timetableEventTitle}>
                            {session.topic || "Class session"}
                          </Text>
                          <Text style={styles.timetableEventMeta}>
                            {session.courseName} · {session.batchName}
                          </Text>
                        </Pressable>
                      ))
                    ) : (
                      <Text style={styles.timetableEmptyDay}>No sessions</Text>
                    )}
                  </View>
                );
              })
            ) : (
              <EmptyState
                title="No sessions for this date range"
                detail="Try another date or clear a search, batch, or course filter."
                styles={styles}
              />
            )}
            {selectedSession ? (
              <View style={styles.timetableDetails}>
                <Text style={styles.timetableDetailsTitle}>
                  {selectedSession.topic || "Class session"}
                </Text>
                <Text style={styles.caption}>
                  Existing assigned session · read only
                </Text>
                <ScopeDetail
                  label="Date"
                  value={formatDate(selectedSession.date)}
                  styles={styles}
                />
                <ScopeDetail
                  label="Time"
                  value={`${formatTime(selectedSession.startTime)} – ${formatTime(selectedSession.endTime)}`}
                  styles={styles}
                />
                <ScopeDetail
                  label="Course"
                  value={selectedSession.courseName}
                  styles={styles}
                />
                <ScopeDetail
                  label="Batch"
                  value={selectedSession.batchName}
                  styles={styles}
                />
              </View>
            ) : null}
            <Text style={styles.caption}>
              Only existing session dates and times are shown. Sessions cannot
              be created or edited here.
            </Text>
          </Panel>
        );
      }
      case "my-courses": {
        const courses = filterTeacherMyCourses(workspace, {
          search: courseSearch,
          category: courseCategoryFilter,
          batchId: courseBatchFilter,
        });
        const selectedCourse = courses.find(
          (course) => course.id === selectedCoreCourseId,
        );
        const categories = [
          ...new Set(
            workspace.courses.map((course) => course.category).filter(Boolean),
          ),
        ].sort();
        const assignedBatches = workspace.batches.filter(
          (batch) => batch.courseId === selectedCourse?.id,
        );
        const featured = courses[0];
        return (
          <>
            {featured ? (
              <View style={styles.courseHero}>
                <Text style={styles.tag}>Assigned course</Text>
                <Text style={styles.courseHeroTitle}>{featured.name}</Text>
                <Text style={styles.dataDetail}>
                  {featured.category || "Course"}
                  {featured.duration ? ` · ${featured.duration}` : ""}
                </Text>
              </View>
            ) : null}
            <Panel
              title="My Courses"
              subtitle={`${courses.length} of ${workspace.courses.length} courses linked to assigned batches`}
              styles={styles}
            >
              <TextInput
                accessibilityLabel="Search assigned courses"
                onChangeText={setCourseSearch}
                placeholder="Search course, code, or category..."
                placeholderTextColor={palette.muted}
                style={styles.filterInput}
                value={courseSearch}
              />
              <ScrollView
                horizontal
                contentContainerStyle={styles.chipRow}
                showsHorizontalScrollIndicator={false}
              >
                {[{ name: "All categories" }, ...categories.map((name) => ({ name }))].map((category) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      selected:
                        (category.name === "All categories" && !courseCategoryFilter) ||
                        category.name === courseCategoryFilter,
                    }}
                    key={category.name}
                    onPress={() =>
                      setCourseCategoryFilter(
                        category.name === "All categories" ? "" : category.name,
                      )
                    }
                    style={[
                      styles.sessionChip,
                      ((category.name === "All categories" && !courseCategoryFilter) ||
                        category.name === courseCategoryFilter) &&
                        styles.sessionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        ((category.name === "All categories" && !courseCategoryFilter) ||
                          category.name === courseCategoryFilter) &&
                          styles.sessionChipTextSelected,
                      ]}
                    >
                      {category.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <ScrollView
                horizontal
                contentContainerStyle={styles.chipRow}
                showsHorizontalScrollIndicator={false}
              >
                {[{ id: "", name: "All assigned batches" }, ...workspace.batches].map(
                  (batch) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: courseBatchFilter === batch.id,
                      }}
                      key={batch.id || "all"}
                      onPress={() => setCourseBatchFilter(batch.id)}
                      style={[
                        styles.sessionChip,
                        courseBatchFilter === batch.id &&
                          styles.sessionChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.sessionChipText,
                          courseBatchFilter === batch.id &&
                            styles.sessionChipTextSelected,
                        ]}
                      >
                        {batch.name}
                      </Text>
                    </Pressable>
                  ),
                )}
              </ScrollView>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setCourseSearch("");
                  setCourseCategoryFilter("");
                  setCourseBatchFilter("");
                  setSelectedCoreCourseId("");
                }}
                style={styles.filterAction}
              >
                <Text style={styles.filterActionText}>Clear filters</Text>
              </Pressable>
              {courses.length ? (
                courses.map((course) => (
                  <SelectableDataCard
                    key={course.id}
                    title={course.name}
                    detail={`Code ${course.code || "—"} · ${course.category || "—"}`}
                    meta={`${course.duration || "—"} · ${workspace.batches.filter((batch) => batch.courseId === course.id).length} assigned batches`}
                    selected={selectedCoreCourseId === course.id}
                    onPress={() => setSelectedCoreCourseId(course.id)}
                    styles={styles}
                  />
                ))
              ) : (
                <EmptyState
                  title={
                    workspace.courses.length
                      ? "No courses match these filters"
                      : "No assigned courses"
                  }
                  detail="Courses linked to your assigned batches will appear here."
                  styles={styles}
                />
              )}
              {selectedCourse ? (
                <Panel
                  title={selectedCourse.name}
                  subtitle="Assigned course metadata"
                  styles={styles}
                >
                  <ScopeDetail label="Course code" value={selectedCourse.code || "Not set"} styles={styles} />
                  <ScopeDetail label="Category" value={selectedCourse.category || "Not set"} styles={styles} />
                  <ScopeDetail label="Duration" value={selectedCourse.duration || "Not set"} styles={styles} />
                  <ScopeDetail label="Assigned batches" value={String(assignedBatches.length)} styles={styles} />
                  {assignedBatches.length ? (
                    assignedBatches.map((batch) => (
                      <DataCard
                        key={batch.id}
                        title={batch.name}
                        detail="Assigned batch"
                        styles={styles}
                      />
                    ))
                  ) : (
                    <EmptyState
                      title="No assigned batches"
                      detail="No assigned batch currently references this course."
                      styles={styles}
                    />
                  )}
                  <Text style={styles.caption}>
                    Curriculum and lesson content are not included in this approved metadata view.
                  </Text>
                  <View style={styles.actionRow}>
                    <ActionButton
                      label="View batches"
                      onPress={() => navigateToSlug("my-batches")}
                      styles={styles}
                      tone="secondary"
                    />
                    <ActionButton
                      label="View timetable"
                      onPress={() => navigateToSlug("my-timetable")}
                      styles={styles}
                      tone="secondary"
                    />
                  </View>
                </Panel>
              ) : null}
            </Panel>
          </>
        );
      }
      case "course-content": {
        const selectedCourse =
          workspace.courses.find((course) => course.id === selectedCourseId) ??
          workspace.courses[0];
        const assignedBatches = workspace.batches.filter(
          (batch) => batch.courseId === selectedCourse?.id,
        );
        const selectedBatch =
          assignedBatches.find(
            (batch) => batch.id === selectedContentBatchId,
          ) ?? assignedBatches[0];
        const moduleFilters = {
          courseId: selectedCourse?.id,
          batchId: selectedBatch?.id,
        };
        const assignedModules = filterTeacherCourseContentModules(
          workspace,
          moduleFilters,
        );
        const modules = filterTeacherCourseContentModules(workspace, {
          ...moduleFilters,
          search: courseContentTopicSearch,
        });
        const selectedModule =
          modules.find((module) => module.id === selectedContentModuleId) ??
          modules[0];
        const lessons = filterTeacherCourseContentLessons(
          selectedModule,
          courseContentSearch,
        );
        const selectedLesson =
          lessons.find((lesson) => lesson.id === selectedContentLessonId) ??
          lessons[0];
        const resources = filterTeacherCourseContentResources(
          workspace,
          selectedModule?.id,
          courseContentSearch,
        );
        return (
          <>
            <Panel
              title="Assigned courses"
              subtitle="Published metadata for assigned batches"
              styles={styles}
            >
              {workspace.courses.length ? (
                workspace.courses.map((course) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: selectedCourseId === course.id,
                    }}
                    key={course.id}
                    onPress={() => {
                      setSelectedCourseId(course.id);
                      setSelectedContentBatchId(
                        workspace.batches.find(
                          (batch) => batch.courseId === course.id,
                        )?.id ?? "",
                      );
                      setSelectedContentModuleId("");
                      setSelectedContentLessonId("");
                      setCourseContentTab("lessons");
                      setCourseContentTopicSearch("");
                      setCourseContentSearch("");
                    }}
                    style={[
                      styles.dataCard,
                      selectedCourseId === course.id &&
                        styles.dataCardSelected,
                    ]}
                  >
                    <Text style={styles.dataTitle}>{course.name}</Text>
                    <Text style={styles.dataDetail}>
                      {course.code} · {course.category}
                    </Text>
                  </Pressable>
                ))
              ) : (
                <EmptyState
                  title="No assigned courses"
                  detail="Course content is limited to assigned batches."
                  styles={styles}
                />
              )}
              {assignedBatches.length > 0 ? (
                <>
                  <Text style={styles.fieldLabel}>Assigned batch</Text>
                  <ScrollView
                    horizontal
                    contentContainerStyle={styles.chipRow}
                    showsHorizontalScrollIndicator={false}
                  >
                    {assignedBatches.map((batch) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: selectedBatch?.id === batch.id,
                        }}
                        key={batch.id}
                        onPress={() => {
                          setSelectedContentBatchId(batch.id);
                          setSelectedContentModuleId("");
                          setSelectedContentLessonId("");
                          setCourseContentTopicSearch("");
                          setCourseContentSearch("");
                        }}
                        style={[
                          styles.sessionChip,
                          selectedBatch?.id === batch.id &&
                            styles.sessionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sessionChipText,
                            selectedBatch?.id === batch.id &&
                              styles.sessionChipTextSelected,
                          ]}
                        >
                          {batch.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : null}
              {assignedModules.length ? (
                <>
                  <Text style={styles.fieldLabel}>Published modules</Text>
                  <TextInput
                    accessibilityLabel="Search topics or modules"
                    onChangeText={setCourseContentTopicSearch}
                    placeholder="Search topics..."
                    placeholderTextColor={palette.muted}
                    style={styles.filterInput}
                    value={courseContentTopicSearch}
                  />
                  {modules.length ? (
                    modules.map((module) => (
                      <SelectableDataCard
                        key={module.id}
                        title={module.title}
                        detail={`${filterTeacherCourseContentLessons(module).length} lessons · ${module.resourceCount} resources`}
                        meta={module.batchName}
                        selected={selectedModule?.id === module.id}
                        onPress={() => {
                          setSelectedContentModuleId(module.id);
                          setSelectedContentLessonId(
                            module.lessons[0]?.id ?? "",
                          );
                        }}
                        styles={styles}
                      />
                    ))
                  ) : (
                    <EmptyState
                      title="No matching modules"
                      detail="Try another module search."
                      styles={styles}
                    />
                  )}
                </>
              ) : (
                <EmptyState
                  title="No published modules"
                  detail="Published content metadata is limited to assigned batches."
                  styles={styles}
                />
              )}
              {assignedBatches.length === 0 ? (
                <EmptyState
                  title="No assigned batches"
                  detail="Course content is limited to assigned batches."
                  styles={styles}
                />
              ) : null}
            </Panel>
            <Panel
              title={selectedCourse?.name ?? "Course outline"}
              subtitle={
                selectedBatch
                  ? `${selectedBatch.name} · Published demo metadata only`
                  : "Assigned-batch content"
              }
              styles={styles}
            >
              {selectedModule ? (
                <View style={styles.dataCard}>
                  <ScopeDetail
                    label="Module"
                    value={selectedModule.title}
                    styles={styles}
                  />
                  <ScopeDetail
                    label="Lessons"
                    value={String(filterTeacherCourseContentLessons(selectedModule).length)}
                    styles={styles}
                  />
                  <ScopeDetail
                    label="Resources"
                    value={String(selectedModule.resourceCount)}
                    styles={styles}
                  />
                  <ScopeDetail
                    label="Status"
                    value="Published"
                    styles={styles}
                  />
                </View>
              ) : null}
              <View accessibilityLabel="Course content areas" style={styles.contentTabs}>
                {(["lessons", "resources"] as const).map((tab) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: courseContentTab === tab }}
                    key={tab}
                    onPress={() => {
                      setCourseContentTab(tab);
                      setCourseContentSearch("");
                    }}
                    style={[
                      styles.contentTabRestricted,
                      courseContentTab === tab && styles.contentTabActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.contentTabText,
                        courseContentTab === tab && styles.contentTabTextActive,
                      ]}
                    >
                      {tab[0].toLocaleUpperCase() + tab.slice(1)}
                    </Text>
                  </Pressable>
                ))}
                <View style={styles.contentTabDisabled}>
                  <Text style={styles.contentTabDisabledText}>Assignments</Text>
                </View>
                <View style={styles.contentTabDisabled}>
                  <Text style={styles.contentTabDisabledText}>Activity</Text>
                </View>
              </View>
              <TextInput
                accessibilityLabel={`Search ${courseContentTab} metadata`}
                onChangeText={setCourseContentSearch}
                placeholder={`Search ${courseContentTab}...`}
                placeholderTextColor={palette.muted}
                style={styles.filterInput}
                value={courseContentSearch}
              />
              {!selectedModule ? (
                <EmptyState
                  title={
                    assignedModules.length
                      ? "No matching modules"
                      : "No published content metadata"
                  }
                  detail={
                    assignedModules.length
                      ? "Try another module search."
                      : "No published demo metadata is available for this assigned batch."
                  }
                  styles={styles}
                />
              ) : courseContentTab === "lessons" ? (
                lessons.length ? (
                  <>
                    {lessons.map((lesson) => (
                      <SelectableDataCard
                        key={lesson.id}
                        title={lesson.title}
                        detail={`${lesson.durationMinutes} min · ${lesson.resourceCount} ${lesson.resourceCount === 1 ? "resource" : "resources"}`}
                        meta={lesson.publicationState}
                        selected={selectedLesson?.id === lesson.id}
                        onPress={() =>
                          setSelectedContentLessonId(lesson.id)
                        }
                        styles={styles}
                      />
                    ))}
                    {selectedLesson ? (
                      <View style={styles.dataCard}>
                        <Text style={styles.dataTitle}>Selected lesson</Text>
                        <ScopeDetail
                          label="Title"
                          value={selectedLesson.title}
                          styles={styles}
                        />
                        <ScopeDetail
                          label="Duration"
                          value={`${selectedLesson.durationMinutes} min`}
                          styles={styles}
                        />
                        <ScopeDetail
                          label="Resources"
                          value={String(selectedLesson.resourceCount)}
                          styles={styles}
                        />
                        <ScopeDetail
                          label="Status"
                          value={selectedLesson.publicationState}
                          styles={styles}
                        />
                      </View>
                    ) : null}
                  </>
                ) : (
                  <EmptyState
                    title="No matching lessons"
                    detail="Published lesson metadata will appear here."
                    styles={styles}
                  />
                )
              ) : resources.length ? (
                resources.map((resource) => (
                  <DataCard
                    key={resource.id}
                    title={resource.name}
                    detail={`${resource.type} · ${resource.courseName} · ${resource.batchName}`}
                    meta="File access unavailable"
                    styles={styles}
                    />
                ))
              ) : (
                <EmptyState
                  title="No matching resources"
                  detail="Resource metadata for this published module will appear here."
                  styles={styles}
                />
              )}
              <Text style={styles.caption}>
                Fictional local-demo metadata only. Unpublished content and
                lesson text are withheld; file access and authoring are disabled.
              </Text>
            </Panel>
          </>
        );
      }
      case "attendance": {
        const session = attendanceSessions.find(
          (item) => item.id === selectedSessionId,
        );
        const roster = workspace.roster.filter(
          (student) => student.batchId === session?.batchId,
        );
        const sessionBatchIds = new Set(
          workspace.sessions.map((item) => item.batchId),
        );
        const attendanceBatches = workspace.batches.filter((batch) =>
          sessionBatchIds.has(batch.id),
        );
        const assignedCourseIds = new Set(
          attendanceBatches.map((batch) => batch.courseId),
        );
        const attendanceCourses = workspace.courses.filter((course) =>
          assignedCourseIds.has(course.id),
        );
        const filterBatches = attendanceBatches.filter(
          (batch) =>
            !attendanceCourseFilter ||
            batch.courseId === attendanceCourseFilter,
        );
        const months = [
          ...new Set(
            workspace.sessions.map((item) => item.date.slice(0, 7)),
          ),
        ].sort((left, right) => right.localeCompare(left));
        return (
          <>
            <View style={styles.statGrid}>
              <StatCard
                label="Assigned sessions"
                value={workspace.sessions.length}
                detail="Existing sessions only"
                styles={styles}
              />
              <StatCard
                label="Attendance marks"
                value={workspace.attendance.length}
                detail={`${workspace.attendance.filter((mark) => mark.status === "present").length} present · ${workspace.attendance.filter((mark) => mark.status === "absent").length} absent`}
                styles={styles}
              />
              <StatCard
                label="Assigned learners"
                value={workspace.roster.length}
                detail="Names withheld"
                styles={styles}
              />
            </View>
            <Panel
              title="Attendance marking"
              subtitle="Present/Absent for existing assigned-batch sessions"
              styles={styles}
            >
              {workspace.sessions.length ? (
                <>
                  <Text style={styles.fieldLabel}>Filter by assigned course</Text>
                  <ScrollView
                    horizontal
                    contentContainerStyle={styles.chipRow}
                    showsHorizontalScrollIndicator={false}
                  >
                    {[
                      { id: "", name: "All assigned courses" },
                      ...attendanceCourses.map((course) => ({
                        id: course.id,
                        name: course.name,
                      })),
                    ].map((course) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: attendanceCourseFilter === course.id,
                        }}
                        key={course.id || "all-courses"}
                        onPress={() => {
                          setAttendanceCourseFilter(course.id);
                          setAttendanceBatchFilter("");
                        }}
                        style={[
                          styles.sessionChip,
                          attendanceCourseFilter === course.id &&
                            styles.sessionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sessionChipText,
                            attendanceCourseFilter === course.id &&
                              styles.sessionChipTextSelected,
                          ]}
                        >
                          {course.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                  <Text style={styles.fieldLabel}>Filter by assigned batch</Text>
                  <ScrollView
                    horizontal
                    contentContainerStyle={styles.chipRow}
                    showsHorizontalScrollIndicator={false}
                  >
                    {[
                      { id: "", name: "All assigned batches" },
                      ...filterBatches,
                    ].map((batch) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: attendanceBatchFilter === batch.id,
                        }}
                        key={batch.id || "all-batches"}
                        onPress={() =>
                          setAttendanceBatchFilter(batch.id)
                        }
                        style={[
                          styles.sessionChip,
                          attendanceBatchFilter === batch.id &&
                            styles.sessionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sessionChipText,
                            attendanceBatchFilter === batch.id &&
                              styles.sessionChipTextSelected,
                          ]}
                        >
                          {batch.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                  <Text style={styles.fieldLabel}>Filter by month</Text>
                  <ScrollView
                    horizontal
                    contentContainerStyle={styles.chipRow}
                    showsHorizontalScrollIndicator={false}
                  >
                    {[
                      { value: "", label: "All months" },
                      ...months.map((month) => ({
                        value: month,
                        label: formatAttendanceMonth(month),
                      })),
                    ].map((month) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: attendanceMonthFilter === month.value,
                        }}
                        key={month.value || "all-months"}
                        onPress={() =>
                          setAttendanceMonthFilter(month.value)
                        }
                        style={[
                          styles.sessionChip,
                          attendanceMonthFilter === month.value &&
                            styles.sessionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sessionChipText,
                            attendanceMonthFilter === month.value &&
                              styles.sessionChipTextSelected,
                          ]}
                        >
                          {month.label}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                  <TextInput
                    accessibilityLabel="Search assigned sessions"
                    onChangeText={setAttendanceSearch}
                    placeholder="Search topic, batch, course, or date..."
                    placeholderTextColor={palette.muted}
                    style={styles.filterInput}
                    value={attendanceSearch}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setAttendanceCourseFilter("");
                      setAttendanceBatchFilter("");
                      setAttendanceMonthFilter("");
                      setAttendanceSearch("");
                      setError("");
                      setNotice("");
                    }}
                    style={styles.filterAction}
                  >
                    <Text style={styles.filterActionText}>Clear filters</Text>
                  </Pressable>
                  <Text style={styles.scopeCaption}>
                    {attendanceSessions.length} matching assigned session
                    {attendanceSessions.length === 1 ? "" : "s"}
                  </Text>
                  {attendanceSessions.length ? (
                    <>
                  <Text style={styles.fieldLabel}>Existing session</Text>
                  <ScrollView
                    horizontal
                    contentContainerStyle={styles.chipRow}
                    showsHorizontalScrollIndicator={false}
                  >
                    {attendanceSessions.map((item) => (
                      <Pressable
                        accessibilityLabel={`${item.topic || "Class session"} · ${item.batchName} · ${formatDate(item.date)}`}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: selectedSessionId === item.id,
                        }}
                        key={item.id}
                        onPress={() => {
                          setSelectedSessionId(item.id);
                          setAttendanceDraft({});
                          setError("");
                          setNotice("");
                        }}
                        style={[
                          styles.sessionChip,
                          selectedSessionId === item.id &&
                            styles.sessionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sessionChipText,
                            selectedSessionId === item.id &&
                              styles.sessionChipTextSelected,
                          ]}
                        >
                          {formatDate(item.date)} · {item.batchName}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                  {session ? (
                    <Text style={styles.caption}>
                      {session.topic || "Class session"} · {session.courseName} ·{" "}
                      {session.batchName} · {formatDate(session.date)} ·{" "}
                      {formatTime(session.startTime)} –{" "}
                      {formatTime(session.endTime)}
                    </Text>
                  ) : null}
                  {roster.length ? (
                    roster.map((student) => {
                      const current = workspace.attendance.find(
                        (mark) =>
                          mark.sessionId === session?.id &&
                          mark.studentId === student.studentId,
                      );
                      const value =
                        attendanceDraft[student.studentId] ??
                        (current?.status === "present" ||
                        current?.status === "absent"
                          ? current.status
                          : "");
                      return (
                        <View key={student.studentId} style={styles.markRow}>
                          <View style={styles.markCopy}>
                            <Text style={styles.dataTitle}>{student.label}</Text>
                            <Text style={styles.dataMeta}>
                              {student.courseName} · {student.batchName}
                            </Text>
                            <Text style={styles.dataMeta}>
                              {current?.status === "present"
                                ? "Saved mark: Present"
                                : current?.status === "absent"
                                  ? "Saved mark: Absent"
                                  : "Not marked yet"}
                            </Text>
                          </View>
                          <View style={styles.statusChoices}>
                            {(["present", "absent"] as const).map((status) => (
                              <Pressable
                                accessibilityLabel={`Mark ${student.label} ${status}`}
                                accessibilityRole="button"
                                accessibilityState={{
                                  selected: value === status,
                                }}
                                key={status}
                                onPress={() =>
                                  setAttendanceDraft((draft) => ({
                                    ...draft,
                                    [student.studentId]: status,
                                  }))
                                }
                                style={[
                                  styles.statusButton,
                                  value === status &&
                                    (status === "present"
                                      ? styles.presentSelected
                                      : styles.absentSelected),
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.statusButtonText,
                                    value === status &&
                                      styles.statusButtonTextSelected,
                                  ]}
                                >
                                  {status === "present" ? "Present" : "Absent"}
                                </Text>
                              </Pressable>
                            ))}
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <EmptyState
                      title="No enrolled learners"
                      detail="There are no roster entries for this session's batch."
                      styles={styles}
                    />
                  )}
                  <ActionButton
                    label="Save attendance / corrections"
                    onPress={saveAttendance}
                    styles={styles}
                    disabled={!roster.length}
                  />
                    </>
                  ) : (
                    <EmptyState
                      title="No matching sessions"
                      detail="Change the filters to find an existing session in your assigned batches."
                      styles={styles}
                    />
                  )}
                </>
              ) : (
                <EmptyState
                  title="No existing attendance sessions"
                  detail="Teachers may mark attendance only for a session already created for an assigned batch. Session creation is not available here."
                  styles={styles}
                />
              )}
            </Panel>
            <Panel title="Attendance history" styles={styles}>
              {attendanceSessions.length ? (
                attendanceSessions.map((item) => {
                  const records = workspace.attendance.filter(
                    (mark) => mark.sessionId === item.id,
                  );
                  const present = records.filter(
                    (mark) => mark.status === "present",
                  ).length;
                  const absent = records.filter(
                    (mark) => mark.status === "absent",
                  ).length;
                  return (
                    <DataCard
                      key={item.id}
                      title={item.topic || "Class session"}
                      detail={`${item.batchName} · ${item.courseName}`}
                      meta={`${formatDate(item.date)} · ${records.length} marked · ${present} P / ${absent} A`}
                      styles={styles}
                    />
                  );
                })
              ) : (
                <EmptyState
                  title={
                    workspace.sessions.length
                      ? "No matching history"
                      : "No attendance history"
                  }
                  detail="Assigned-batch sessions will appear when available."
                  styles={styles}
                />
              )}
            </Panel>
          </>
        );
      }
      case "study-materials": {
        const materials = filterTeacherStudyMaterials(workspace, {
          search: studyMaterialSearch,
          courseId: studyMaterialCourseFilter,
          batchId: studyMaterialBatchFilter,
          category: studyMaterialCategoryFilter,
        });
        const selectedMaterial =
          materials.find((material) => material.id === selectedStudyMaterialId) ??
          materials[0];
        const categories = [
          ...new Set(workspace.studyMaterials.map((material) => material.type)),
        ].sort();
        const filterBatches = workspace.batches.filter(
          (batch) =>
            !studyMaterialCourseFilter ||
            batch.courseId === studyMaterialCourseFilter,
        );
        return (
          <Panel
            title="Study Materials"
            subtitle={`${materials.length} of ${workspace.studyMaterials.length} assigned-batch materials`}
            styles={styles}
          >
            <TextInput
              accessibilityLabel="Search assigned materials"
              onChangeText={setStudyMaterialSearch}
              placeholder="Search material, category, course, or batch..."
              placeholderTextColor={palette.muted}
              style={styles.filterInput}
              value={studyMaterialSearch}
            />
            <Text style={styles.fieldLabel}>Filter by material category</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { value: "", label: "All categories" },
                ...categories.map((category) => ({
                  value: category,
                  label: category,
                })),
              ].map((category) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: studyMaterialCategoryFilter === category.value,
                  }}
                  key={category.value || "all-categories"}
                  onPress={() => {
                    const selectedCategory = categories.find(
                      (value) => value === category.value,
                    );
                    setStudyMaterialCategoryFilter(selectedCategory ?? "");
                  }}
                  style={[
                    styles.sessionChip,
                    studyMaterialCategoryFilter === category.value &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      studyMaterialCategoryFilter === category.value &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {category.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by assigned course</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: !studyMaterialCourseFilter }}
                onPress={() => setStudyMaterialCourseFilter("")}
                style={[
                  styles.sessionChip,
                  !studyMaterialCourseFilter && styles.sessionChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.sessionChipText,
                    !studyMaterialCourseFilter && styles.sessionChipTextSelected,
                  ]}
                >
                  All courses
                </Text>
              </Pressable>
              {workspace.courses.map((course) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: studyMaterialCourseFilter === course.id,
                  }}
                  key={course.id}
                  onPress={() => {
                    setStudyMaterialCourseFilter(course.id);
                    setStudyMaterialBatchFilter("");
                  }}
                  style={[
                    styles.sessionChip,
                    studyMaterialCourseFilter === course.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      studyMaterialCourseFilter === course.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {course.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by assigned batch</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: !studyMaterialBatchFilter }}
                onPress={() => setStudyMaterialBatchFilter("")}
                style={[
                  styles.sessionChip,
                  !studyMaterialBatchFilter && styles.sessionChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.sessionChipText,
                    !studyMaterialBatchFilter && styles.sessionChipTextSelected,
                  ]}
                >
                  All batches
                </Text>
              </Pressable>
              {filterBatches.map((batch) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: studyMaterialBatchFilter === batch.id,
                  }}
                  key={batch.id}
                  onPress={() => setStudyMaterialBatchFilter(batch.id)}
                  style={[
                    styles.sessionChip,
                    studyMaterialBatchFilter === batch.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      studyMaterialBatchFilter === batch.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {batch.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.batchFilterActions}>
              <Text style={styles.scopeCaption}>
                {materials.length} matching material
                {materials.length === 1 ? "" : "s"}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setStudyMaterialSearch("");
                  setStudyMaterialCourseFilter("");
                  setStudyMaterialBatchFilter("");
                  setStudyMaterialCategoryFilter("");
                  setSelectedStudyMaterialId("");
                  setNotice("");
                }}
                style={styles.filterAction}
              >
                <Text style={styles.filterActionText}>Clear filters</Text>
              </Pressable>
            </View>
            {materials.length ? (
              <>
                <Text style={styles.fieldLabel}>Assigned materials</Text>
                {materials.map((material) => (
                  <SelectableDataCard
                    key={material.id}
                    title={material.name}
                    detail={`${material.courseName} · ${material.batchName}`}
                    meta={`Category: ${material.type}`}
                    selected={selectedMaterial?.id === material.id}
                    onPress={() => setSelectedStudyMaterialId(material.id)}
                    styles={styles}
                  />
                ))}
                {selectedMaterial ? (
                  <View style={styles.dataCard}>
                    <Text style={styles.fieldLabel}>Selected material details</Text>
                    <Text style={styles.dataTitle}>{selectedMaterial.name}</Text>
                    <Text style={styles.dataMeta}>
                      Category: {selectedMaterial.type}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Course: {selectedMaterial.courseName}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Assigned batch: {selectedMaterial.batchName}
                    </Text>
                    <Text style={styles.dataMeta}>
                      Private file access unavailable
                    </Text>
                    <ActionButton
                      label="Download disabled"
                      onPress={() => undefined}
                      styles={styles}
                      disabled
                      tone="secondary"
                    />
                  </View>
                ) : null}
              </>
            ) : (
              <EmptyState
                title={
                  workspace.studyMaterials.length
                    ? "No materials match these filters"
                    : "No assigned materials"
                }
                detail="Only material metadata linked to your assigned batches may appear here."
                styles={styles}
              />
            )}
            <Text style={styles.caption}>
              Fictional metadata only; no files are stored. Private file access,
              upload, edit, and download remain disabled.
            </Text>
          </Panel>
        );
      }
      case "live-classes": {
        const filterBatches = workspace.batches.filter(
          (batch) =>
            !liveClassCourseFilter || batch.courseId === liveClassCourseFilter,
        );
        const months = [
          ...new Set(
            workspace.liveClasses.map((item) => item.date.slice(0, 7)),
          ),
        ].sort((left, right) => right.localeCompare(left));
        const selectedLiveClass =
          liveClasses.find((item) => item.id === selectedLiveClassId) ??
          liveClasses[0];
        return (
          <Panel
            title="Live Classes"
            subtitle={`${liveClasses.length} of ${workspace.liveClasses.length} assigned-batch sessions`}
            styles={styles}
          >
            <ActionButton
              label="Schedule session"
              onPress={() => openLiveClassForm()}
              styles={styles}
              disabled={!workspace.batches.length}
            />
            <Text style={styles.fieldLabel}>Filter by assigned course</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned courses" },
                ...workspace.courses.map((course) => ({
                  id: course.id,
                  name: course.name,
                })),
              ].map((course) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: liveClassCourseFilter === course.id,
                  }}
                  key={course.id || "all-live-class-courses"}
                  onPress={() => {
                    setLiveClassCourseFilter(course.id);
                    setLiveClassBatchFilter("");
                  }}
                  style={[
                    styles.sessionChip,
                    liveClassCourseFilter === course.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      liveClassCourseFilter === course.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {course.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by assigned batch</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned batches" },
                ...filterBatches,
              ].map((batch) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: liveClassBatchFilter === batch.id,
                  }}
                  key={batch.id || "all-live-class-batches"}
                  onPress={() => setLiveClassBatchFilter(batch.id)}
                  style={[
                    styles.sessionChip,
                    liveClassBatchFilter === batch.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      liveClassBatchFilter === batch.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {batch.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by month</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { value: "", label: "All months" },
                ...months.map((month) => ({
                  value: month,
                  label: formatAttendanceMonth(month),
                })),
              ].map((month) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: liveClassMonthFilter === month.value,
                  }}
                  key={month.value || "all-live-class-months"}
                  onPress={() => setLiveClassMonthFilter(month.value)}
                  style={[
                    styles.sessionChip,
                    liveClassMonthFilter === month.value &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      liveClassMonthFilter === month.value &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {month.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              accessibilityLabel="Search assigned Live Classes"
              onChangeText={setLiveClassSearch}
              placeholder="Search title, course, batch, date, or link..."
              placeholderTextColor={palette.muted}
              style={styles.filterInput}
              value={liveClassSearch}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setLiveClassSearch("");
                setLiveClassCourseFilter("");
                setLiveClassBatchFilter("");
                setLiveClassMonthFilter("");
              }}
              style={styles.filterAction}
            >
              <Text style={styles.filterActionText}>Clear filters</Text>
            </Pressable>
            <Text style={styles.scopeCaption}>
              {liveClasses.length} matching assigned session
              {liveClasses.length === 1 ? "" : "s"}
            </Text>
            {liveClasses.length ? (
              <>
                {liveClasses.map((item) => {
                  const batch = workspace.batches.find(
                    (entry) => entry.id === item.batchId,
                  );
                  return (
                    <SelectableDataCard
                      detail={`${batch?.courseName ?? "Assigned course"} · ${batch?.name ?? "Assigned batch"}`}
                      key={item.id}
                      meta={`${formatDate(item.date)} · ${formatTime(item.startTime)} – ${formatTime(item.endTime)}`}
                      onPress={() => setSelectedLiveClassId(item.id)}
                      selected={selectedLiveClass?.id === item.id}
                      styles={styles}
                      title={item.title}
                    />
                  );
                })}
                {selectedLiveClass ? (
                  <View
                    accessibilityLabel="Selected Live Class details"
                    style={styles.dataCard}
                  >
                    <Text style={styles.fieldLabel}>Selected session details</Text>
                    <Text style={styles.dataTitle}>
                      {selectedLiveClass.title}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Course:{" "}
                      {workspace.batches.find(
                        (batch) => batch.id === selectedLiveClass.batchId,
                      )?.courseName ?? "Assigned course"}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Assigned batch:{" "}
                      {workspace.batches.find(
                        (batch) => batch.id === selectedLiveClass.batchId,
                      )?.name ?? "Assigned batch"}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Date: {formatDate(selectedLiveClass.date)}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Time: {formatTime(selectedLiveClass.startTime)} –{" "}
                      {formatTime(selectedLiveClass.endTime)}
                    </Text>
                    <Text style={styles.dataMeta}>
                      External joining link:{" "}
                      {selectedLiveClass.joinUrl || "Not added"}
                    </Text>
                    <View style={styles.actionRow}>
                      <ActionButton
                        label="Edit details"
                        onPress={() => openLiveClassForm(selectedLiveClass)}
                        styles={styles}
                        tone="secondary"
                      />
                      {selectedLiveClass.joinUrl ? (
                        <ActionButton
                          label="Open link"
                          onPress={() =>
                            void openJoinLink(selectedLiveClass.joinUrl)
                          }
                          styles={styles}
                          tone="secondary"
                        />
                      ) : null}
                    </View>
                  </View>
                ) : null}
              </>
            ) : (
              <EmptyState
                title={
                  workspace.liveClasses.length
                    ? "No Live Classes match these filters"
                    : "No Live Classes scheduled"
                }
                detail="Only sessions linked to your assigned batches appear here."
                styles={styles}
              />
            )}
            <Text style={styles.caption}>
              Delete, publish, notifications, and built-in video actions remain
              unavailable.
            </Text>
          </Panel>
        );
      }
      case "assignments": {
        const filterBatches = workspace.batches.filter(
          (batch) =>
            !assignmentCourseFilter ||
            batch.courseId === assignmentCourseFilter,
        );
        const allAssignments = filterTeacherAssignments(workspace);
        const months = [
          ...new Set(
            allAssignments.map((assignment) =>
              assignment.dueDate.slice(0, 7),
            ),
          ),
        ].sort((left, right) => right.localeCompare(left));
        const selectedAssignment =
          assignments.find(
            (assignment) => assignment.id === selectedAssignmentId,
          ) ?? assignments[0];
        return (
          <Panel
            title="Assignments"
            subtitle={`${assignments.length} of ${allAssignments.length} assigned-batch assignments`}
            styles={styles}
          >
            <Text style={styles.fieldLabel}>Filter by assigned course</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned courses" },
                ...workspace.courses.map((course) => ({
                  id: course.id,
                  name: course.name,
                })),
              ].map((course) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: assignmentCourseFilter === course.id,
                  }}
                  key={course.id || "all-assignment-courses"}
                  onPress={() => {
                    setAssignmentCourseFilter(course.id);
                    setAssignmentBatchFilter("");
                  }}
                  style={[
                    styles.sessionChip,
                    assignmentCourseFilter === course.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      assignmentCourseFilter === course.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {course.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by assigned batch</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned batches" },
                ...filterBatches,
              ].map((batch) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: assignmentBatchFilter === batch.id,
                  }}
                  key={batch.id || "all-assignment-batches"}
                  onPress={() => setAssignmentBatchFilter(batch.id)}
                  style={[
                    styles.sessionChip,
                    assignmentBatchFilter === batch.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      assignmentBatchFilter === batch.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {batch.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by due month</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { value: "", label: "All due months" },
                ...months.map((month) => ({
                  value: month,
                  label: formatAttendanceMonth(month),
                })),
              ].map((month) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: assignmentMonthFilter === month.value,
                  }}
                  key={month.value || "all-assignment-months"}
                  onPress={() => setAssignmentMonthFilter(month.value)}
                  style={[
                    styles.sessionChip,
                    assignmentMonthFilter === month.value &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      assignmentMonthFilter === month.value &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {month.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              accessibilityLabel="Search assigned assignments"
              onChangeText={setAssignmentSearch}
              placeholder="Search title, course, batch, or due date..."
              placeholderTextColor={palette.muted}
              style={styles.filterInput}
              value={assignmentSearch}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setAssignmentSearch("");
                setAssignmentCourseFilter("");
                setAssignmentBatchFilter("");
                setAssignmentMonthFilter("");
              }}
              style={styles.filterAction}
            >
              <Text style={styles.filterActionText}>Clear filters</Text>
            </Pressable>
            <Text style={styles.scopeCaption}>
              {assignments.length} matching assigned assignment
              {assignments.length === 1 ? "" : "s"}
            </Text>
            {assignments.length ? (
              <>
                {assignments.map((assignment) => (
                  <SelectableDataCard
                    detail={`${assignment.courseName} · ${assignment.batchName}`}
                    key={assignment.id}
                    meta={`Due ${formatDate(assignment.dueDate)}`}
                    onPress={() =>
                      setSelectedAssignmentId(assignment.id)
                    }
                    selected={selectedAssignment?.id === assignment.id}
                    styles={styles}
                    title={assignment.title}
                  />
                ))}
                {selectedAssignment ? (
                  <View
                    accessibilityLabel="Selected assignment details"
                    style={styles.dataCard}
                  >
                    <Text style={styles.fieldLabel}>Read-only details</Text>
                    <Text style={styles.dataTitle}>
                      {selectedAssignment.title}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Course: {selectedAssignment.courseName}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Assigned batch: {selectedAssignment.batchName}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Due date: {formatDate(selectedAssignment.dueDate)}
                    </Text>
                    <ActionButton
                      label="Review submissions"
                      onPress={() => undefined}
                      styles={styles}
                      tone="secondary"
                      disabled
                    />
                  </View>
                ) : null}
              </>
            ) : (
              <EmptyState
                title={
                  allAssignments.length
                    ? "No assignments match these filters"
                    : "No assignment metadata"
                }
                detail={
                  allAssignments.length
                    ? "No assignments match these filters."
                    : "Assignment metadata is available only for assigned batches."
                }
                styles={styles}
              />
            )}
            <Text style={styles.caption}>
              Submission content, grading, uploads, edits, and individual
              student details remain disabled pending approval.
            </Text>
          </Panel>
        );
      }
      case "project-evaluation": {
        const filterBatches = workspace.batches.filter(
          (batch) =>
            !projectCourseFilter || batch.courseId === projectCourseFilter,
        );
        const allProjects = filterTeacherProjects(workspace);
        const months = [
          ...new Set(
            allProjects.map((project) => project.dueDate.slice(0, 7)),
          ),
        ].sort((left, right) => right.localeCompare(left));
        const selectedProject =
          projects.find((project) => project.id === selectedProjectId) ??
          projects[0];
        return (
          <Panel
            title="Project Evaluation"
            subtitle={`${projects.length} of ${allProjects.length} assigned-batch projects`}
            styles={styles}
          >
            <Text style={styles.fieldLabel}>Filter by assigned course</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned courses" },
                ...workspace.courses.map((course) => ({
                  id: course.id,
                  name: course.name,
                })),
              ].map((course) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: projectCourseFilter === course.id,
                  }}
                  key={course.id || "all-project-courses"}
                  onPress={() => {
                    setProjectCourseFilter(course.id);
                    setProjectBatchFilter("");
                  }}
                  style={[
                    styles.sessionChip,
                    projectCourseFilter === course.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      projectCourseFilter === course.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {course.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by assigned batch</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned batches" },
                ...filterBatches,
              ].map((batch) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: projectBatchFilter === batch.id,
                  }}
                  key={batch.id || "all-project-batches"}
                  onPress={() => setProjectBatchFilter(batch.id)}
                  style={[
                    styles.sessionChip,
                    projectBatchFilter === batch.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      projectBatchFilter === batch.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {batch.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by due month</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { value: "", label: "All due months" },
                ...months.map((month) => ({
                  value: month,
                  label: formatAttendanceMonth(month),
                })),
              ].map((month) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: projectMonthFilter === month.value,
                  }}
                  key={month.value || "all-project-months"}
                  onPress={() => setProjectMonthFilter(month.value)}
                  style={[
                    styles.sessionChip,
                    projectMonthFilter === month.value &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      projectMonthFilter === month.value &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {month.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              accessibilityLabel="Search assigned projects"
              onChangeText={setProjectSearch}
              placeholder="Search title, course, batch, or due date..."
              placeholderTextColor={palette.muted}
              style={styles.filterInput}
              value={projectSearch}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setProjectSearch("");
                setProjectCourseFilter("");
                setProjectBatchFilter("");
                setProjectMonthFilter("");
              }}
              style={styles.filterAction}
            >
              <Text style={styles.filterActionText}>Clear filters</Text>
            </Pressable>
            <Text style={styles.scopeCaption}>
              {projects.length} matching assigned project
              {projects.length === 1 ? "" : "s"}
            </Text>
            {projects.length ? (
              <>
                {projects.map((project) => (
                  <SelectableDataCard
                    detail={`${project.courseName} · ${project.batchName}`}
                    key={project.id}
                    meta={`Due ${formatDate(project.dueDate)}`}
                    onPress={() => setSelectedProjectId(project.id)}
                    selected={selectedProject?.id === project.id}
                    styles={styles}
                    title={project.title}
                  />
                ))}
                {selectedProject ? (
                  <View
                    accessibilityLabel="Selected project details"
                    style={styles.dataCard}
                  >
                    <Text style={styles.fieldLabel}>Read-only details</Text>
                    <Text style={styles.tag}>Project</Text>
                    <Text style={styles.dataTitle}>{selectedProject.title}</Text>
                    <Text style={styles.dataDetail}>
                      Course: {selectedProject.courseName}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Assigned batch: {selectedProject.batchName}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Due date: {formatDate(selectedProject.dueDate)}
                    </Text>
                    <ActionButton
                      label="Open evaluation"
                      onPress={() => undefined}
                      styles={styles}
                      tone="secondary"
                      disabled
                    />
                  </View>
                ) : null}
              </>
            ) : (
              <EmptyState
                title={
                  allProjects.length
                    ? "No projects match these filters"
                    : "No assigned projects"
                }
                detail="Project metadata is available only for assigned batches."
                styles={styles}
              />
            )}
            <Text style={styles.caption}>
              Submission content, evidence, grading, rubrics, uploads, edits,
              and moderation remain unavailable pending approval.
            </Text>
          </Panel>
        );
      }
      case "tests-exams": {
        const allExams = filterTeacherExams(workspace);
        const examCourses = [
          ...new Map(
            allExams.map((exam) => [
              exam.courseId,
              { id: exam.courseId, name: exam.courseName },
            ]),
          ).values(),
        ];
        const examBatches = workspace.batches.filter(
          (batch) =>
            !examCourseFilter || batch.courseId === examCourseFilter,
        );
        const examMonths = [
          ...new Set(
            allExams
              .map((exam) => exam.examDate.slice(0, 7))
              .filter(Boolean),
          ),
        ].sort((left, right) => right.localeCompare(left));
        const selectedExam =
          exams.find((exam) => exam.id === selectedExamId) ?? exams[0];
        return (
          <Panel
            title="Tests & Exams"
            subtitle={`${exams.length} of ${allExams.length} scheduled exams for assigned batches`}
            styles={styles}
          >
            <Text style={styles.fieldLabel}>Filter by assigned course</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned courses" },
                ...examCourses,
              ].map((course) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: examCourseFilter === course.id,
                  }}
                  key={course.id || "all-exam-courses"}
                  onPress={() => {
                    setExamCourseFilter(course.id);
                    setExamBatchFilter("");
                  }}
                  style={[
                    styles.sessionChip,
                    examCourseFilter === course.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      examCourseFilter === course.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {course.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by assigned batch</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { id: "", name: "All assigned batches" },
                ...examBatches,
              ].map((batch) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: examBatchFilter === batch.id,
                  }}
                  key={batch.id || "all-exam-batches"}
                  onPress={() => setExamBatchFilter(batch.id)}
                  style={[
                    styles.sessionChip,
                    examBatchFilter === batch.id &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      examBatchFilter === batch.id &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {batch.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Filter by exam month</Text>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              {[
                { value: "", label: "All exam months" },
                ...examMonths.map((month) => ({
                  value: month,
                  label: formatAttendanceMonth(month),
                })),
              ].map((month) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: examMonthFilter === month.value,
                  }}
                  key={month.value || "all-exam-months"}
                  onPress={() => setExamMonthFilter(month.value)}
                  style={[
                    styles.sessionChip,
                    examMonthFilter === month.value &&
                      styles.sessionChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.sessionChipText,
                      examMonthFilter === month.value &&
                        styles.sessionChipTextSelected,
                    ]}
                  >
                    {month.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              accessibilityLabel="Search assigned tests and exams"
              onChangeText={setExamSearch}
              placeholder="Search ID, exam, course, batch, or date..."
              placeholderTextColor={palette.muted}
              style={styles.filterInput}
              value={examSearch}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setExamSearch("");
                setExamCourseFilter("");
                setExamBatchFilter("");
                setExamMonthFilter("");
              }}
              style={styles.filterAction}
            >
              <Text style={styles.filterActionText}>Clear filters</Text>
            </Pressable>
            {exams.length ? (
              <>
                {exams.map((exam) => (
                  <SelectableDataCard
                    detail={`${exam.courseName} · ${exam.batchName}`}
                    key={exam.id}
                    meta={`${formatDate(exam.examDate)} · ${formatTime(exam.startTime)} · ${exam.durationMinutes} min`}
                    onPress={() => setSelectedExamId(exam.id)}
                    selected={selectedExam?.id === exam.id}
                    styles={styles}
                    title={exam.name}
                  />
                ))}
                {selectedExam ? (
                  <View
                    accessibilityLabel="Selected exam details"
                    style={styles.dataCard}
                  >
                    <Text style={styles.fieldLabel}>Read-only details</Text>
                    <Text style={styles.tag}>Scheduled exam metadata</Text>
                    <Text style={styles.dataTitle}>{selectedExam.name}</Text>
                    <Text style={styles.dataDetail}>
                      Exam ID: {selectedExam.id}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Course: {selectedExam.courseName}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Assigned batch: {selectedExam.batchName}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Exam date: {formatDate(selectedExam.examDate)}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Start time: {formatTime(selectedExam.startTime)}
                    </Text>
                    <Text style={styles.dataDetail}>
                      Duration: {selectedExam.durationMinutes} minutes
                    </Text>
                    <Text style={styles.dataDetail}>
                      Total marks: {selectedExam.totalMarks}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <EmptyState
                title={
                  allExams.length
                    ? "No exams match these filters"
                    : "No scheduled exams for assigned batches"
                }
                detail="Only existing scheduled exams linked to your assigned batches are shown."
                styles={styles}
              />
            )}
            <Text style={styles.caption}>
              Creating, editing, and publishing exams, attempts, mark entry, and
              results remain unavailable pending approval.
            </Text>
          </Panel>
        );
      }
      case "notifications":
        return (
          <Panel
            title="Notifications"
            subtitle="Only your own safe notification envelope may be shown"
            styles={styles}
          >
            <EmptyState
              title="No authorized notification envelope available"
              detail="No safe envelope records exist in this local demo. Restricted payload details, other users' data, and mark-read actions are unavailable."
              styles={styles}
            />
          </Panel>
        );
      case "my-profile":
        return (
          <>
            <Panel title="Basic profile" styles={styles}>
              <View style={styles.profileHero}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {workspace.teacherName
                      .split(/\s+/)
                      .map((part) => part[0] ?? "")
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </Text>
                </View>
                <View style={styles.profileCopy}>
                  <Text style={styles.dataTitle}>{workspace.teacherName}</Text>
                  <Text style={styles.dataMeta}>Read-only basic profile</Text>
                </View>
                <Pressable
                  disabled
                  accessibilityRole="button"
                  accessibilityState={{ disabled: true }}
                  accessibilityHint="Profile editing is unavailable pending approval."
                  style={styles.profileEditButton}
                >
                  <Text style={styles.profileEditButtonText}>Edit profile</Text>
                </Pressable>
              </View>
              <View style={styles.profileFields}>
                <Text style={styles.sectionLabel}>Profile information</Text>
                <Text style={styles.caption}>Read-only demo profile</Text>
                <View style={styles.profileField}>
                  <Text style={styles.dataMeta}>Display name</Text>
                  <Text style={styles.dataTitle}>{workspace.teacherName}</Text>
                </View>
              </View>
              <Text style={styles.caption}>
                Other personal and account fields, and profile editing, remain
                unavailable pending approval.
              </Text>
            </Panel>
          </>
        );
      case "results-performance":
      case "fees-receipts":
      case "doubt-management":
      case "announcements":
        return null;
      default:
        return (
          <Panel title={module.label} styles={styles}>
            <Text style={styles.bodyText}>{module.description}</Text>
          </Panel>
        );
    }
  }

  const todayLabel = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
  const activeIdentity = teacherIdentities.find(
    (identity) => identity.id === activeTeacherId,
  );

  if (!identityReady || !activeTeacherId || !activeIdentity) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.root}>
          <View style={styles.topbar}>
            <View style={styles.brandCopy}>
              <Text style={styles.brandTitle}>Teacher Portal</Text>
              <Text style={styles.brandSubtitle}>Authenticated session</Text>
            </View>
            <Pressable
              accessibilityLabel="Sign out"
              accessibilityRole="button"
              onPress={onLogout}
              style={styles.headerButton}
            >
              <Text style={styles.headerButtonText}>Sign out</Text>
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.pageContent}
            keyboardShouldPersistTaps="handled"
          >
            <Panel
              title={identityReady ? "Teacher session unavailable" : "Loading Teacher session"}
              subtitle="Only the authenticated Teacher account can open this portal."
              styles={styles}
            >
              {identityError ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{identityError}</Text>
                </View>
              ) : null}
              {identityReady ? (
                <ActionButton label="Sign out" onPress={onLogout} styles={styles} />
              ) : (
                <Text style={styles.bodyText}>Validating local credentials…</Text>
              )}
            </Panel>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.root}>
        <View style={styles.topbar}>
          <Pressable
            accessibilityLabel="Open teacher navigation"
            accessibilityRole="button"
            onPress={() => setDrawerOpen(true)}
            style={styles.iconButton}
          >
            <Ionicons color={palette.text} name="menu-outline" size={22} />
          </Pressable>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>S</Text>
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandTitle}>Skillora</Text>
            <Text numberOfLines={1} style={styles.brandSubtitle}>
              {activeIdentity
                ? `${activeIdentity.displayName} · Teacher ID ${activeTeacherId}`
                : "Teacher Portal"}
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Sign out"
            accessibilityRole="button"
            onPress={onLogout}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonText}>Sign out</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            accessibilityRole="button"
            accessibilityState={{ selected: theme === "dark" }}
            onPress={toggleTheme}
            style={styles.iconButton}
          >
            <Ionicons
              color={palette.text}
              name={theme === "dark" ? "sunny-outline" : "moon-outline"}
              size={19}
            />
          </Pressable>
        </View>

        {themeState.error ? (
          <Text style={styles.errorText}>{themeState.error}</Text>
        ) : null}
        <ScrollView
          contentContainerStyle={styles.pageContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.pageHeading}>
            <Text style={styles.eyebrow}>TEACHER WORKSPACE · {todayLabel}</Text>
            <Text style={styles.pageTitle}>{activeModule.label}</Text>
            <Text style={styles.pageDescription}>
              {activeModule.description}
            </Text>
          </View>
          <View style={styles.demoNotice}>
            <Text style={styles.noticeText}>
              Local demo records · assigned-batch scope only
            </Text>
          </View>
          {activeModule.access === "limited" && activeModule.accessNote ? (
            <View style={styles.scopeNotice}>
              <Text style={styles.scopeNoticeText}>
                {activeModule.accessNote}
              </Text>
            </View>
          ) : null}
          {notice ? (
            <View style={styles.successBanner}>
              <Text style={styles.successText}>{notice}</Text>
            </View>
          ) : null}
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          {renderModule(activeModule)}
          <Text style={styles.footer}>
            Skillora Institute ERP · Local Teacher demo records
          </Text>
        </ScrollView>

        <Modal
          animationType="slide"
          onRequestClose={() => setDrawerOpen(false)}
          transparent
          visible={drawerOpen}
        >
          <View style={styles.drawerRoot}>
            <Pressable
              accessibilityLabel="Close navigation"
              onPress={() => setDrawerOpen(false)}
              style={styles.drawerDismiss}
            />
            <View style={styles.drawer}>
              <View style={styles.drawerBrand}>
                <View style={styles.brandMark}>
                  <Text style={styles.brandMarkText}>S</Text>
                </View>
                <View>
                  <Text style={styles.drawerBrandTitle}>Skillora</Text>
                  <Text style={styles.drawerBrandSubtitle}>Institute ERP</Text>
                </View>
              </View>
              <Text style={styles.drawerSection}>MAIN MENU</Text>
              <TextInput
                accessibilityLabel="Search Teacher modules"
                onChangeText={setModuleSearch}
                placeholder="Search modules..."
                placeholderTextColor={palette.muted}
                style={styles.searchInput}
                value={moduleSearch}
              />
              <ScrollView
                contentContainerStyle={styles.drawerList}
                keyboardShouldPersistTaps="handled"
              >
                {filteredModules.map((module) => (
                  <Pressable
                    accessibilityLabel={
                      module.access === "blocked"
                        ? `${module.label}, access restricted`
                        : module.label
                    }
                    accessibilityRole="button"
                    accessibilityState={{ selected: activeSlug === module.slug }}
                    key={module.slug}
                    onPress={() => navigate(module)}
                    style={[
                      styles.drawerItem,
                      activeSlug === module.slug && styles.drawerItemActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.moduleIcon,
                        activeSlug === module.slug && styles.moduleIconActive,
                      ]}
                    >
                      <Ionicons
                        color={
                          activeSlug === module.slug ? "#c7d2fe" : "#9aa7ba"
                        }
                        name={TEACHER_MODULE_ICONS[module.slug] ?? "ellipse-outline"}
                        size={17}
                      />
                    </View>
                    <Text
                      style={[
                        styles.drawerItemText,
                        activeSlug === module.slug && styles.drawerItemTextActive,
                      ]}
                    >
                      {module.label}
                    </Text>
                    {module.access === "blocked" ? (
                      <Text style={styles.lockMark}>LOCK</Text>
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
              <View style={styles.drawerFooter}>
                <Text style={styles.drawerFooterTitle}>Assigned scope</Text>
                <Text style={styles.drawerFooterDetail}>
                  Local demo · {activeIdentity?.assignedBatchNames.length ?? 0} assigned batches
                </Text>
                <Pressable
                  accessibilityLabel="Sign out"
                  accessibilityRole="button"
                  onPress={() => {
                    setDrawerOpen(false);
                    onLogout();
                  }}
                  style={styles.switchPortalButton}
                >
                  <Text style={styles.switchPortalText}>Sign out</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        <Modal
          animationType="slide"
          onRequestClose={() => setLiveFormOpen(false)}
          transparent
          visible={liveFormOpen}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={styles.modalBackdrop}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.flexFill}>
                  <Text style={styles.modalTitle}>
                    {editingLiveClass ? "Edit session details" : "Schedule a Live Class"}
                  </Text>
                  <Text style={styles.panelSubtitle}>
                    Only assigned batches and session details can be changed.
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Close Live Class form"
                  accessibilityRole="button"
                  onPress={() => setLiveFormOpen(false)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>×</Text>
                </Pressable>
              </View>
              <ScrollView
                contentContainerStyle={styles.formContent}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.fieldLabel}>Assigned batch</Text>
                {editingLiveClass ? (
                  <View style={styles.readOnlyField}>
                    <Text style={styles.dataDetail}>
                      {workspace?.batches.find(
                        (batch) => batch.id === liveDraft.batchId,
                      )?.name ?? "Assigned batch"}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.batchChoices}>
                    {workspace?.batches.map((batch) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: liveDraft.batchId === batch.id,
                        }}
                        key={batch.id}
                        onPress={() =>
                          setLiveDraft((draft) => ({
                            ...draft,
                            batchId: batch.id,
                          }))
                        }
                        style={[
                          styles.sessionChip,
                          liveDraft.batchId === batch.id &&
                            styles.sessionChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sessionChipText,
                            liveDraft.batchId === batch.id &&
                              styles.sessionChipTextSelected,
                          ]}
                        >
                          {batch.name} · {batch.courseName}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                <FormField
                  label="Session title"
                  value={liveDraft.title}
                  onChangeText={(title) =>
                    setLiveDraft((draft) => ({ ...draft, title }))
                  }
                  placeholder="Session title"
                  styles={styles}
                />
                <FormField
                  label="Date"
                  value={liveDraft.date}
                  onChangeText={(date) =>
                    setLiveDraft((draft) => ({ ...draft, date }))
                  }
                  placeholder="YYYY-MM-DD"
                  styles={styles}
                />
                <View style={styles.formGrid}>
                  <FormField
                    label="Start time"
                    value={liveDraft.startTime}
                    onChangeText={(startTime) =>
                      setLiveDraft((draft) => ({ ...draft, startTime }))
                    }
                    placeholder="HH:MM"
                    styles={styles}
                  />
                  <FormField
                    label="End time"
                    value={liveDraft.endTime}
                    onChangeText={(endTime) =>
                      setLiveDraft((draft) => ({ ...draft, endTime }))
                    }
                    placeholder="HH:MM"
                    styles={styles}
                  />
                </View>
                <FormField
                  label="External joining link (optional)"
                  value={liveDraft.joinUrl}
                  onChangeText={(joinUrl) =>
                    setLiveDraft((draft) => ({ ...draft, joinUrl }))
                  }
                  placeholder="https://"
                  styles={styles}
                  autoCapitalize="none"
                />
                <Text style={styles.caption}>
                  Local demo time only. No video provider, publishing, or
                  notifications are connected.
                </Text>
                {error ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}
                <View style={styles.actionRow}>
                  <ActionButton
                    label="Cancel"
                    onPress={() => setLiveFormOpen(false)}
                    styles={styles}
                    tone="secondary"
                  />
                  <ActionButton
                    label={editingLiveClass ? "Save details" : "Schedule session"}
                    onPress={saveLiveClass}
                    styles={styles}
                  />
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  styles,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  styles: TeacherStyles;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  return (
    <View style={styles.formField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        autoCapitalize={autoCapitalize ?? "sentences"}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={styles.inputPlaceholder.color}
        style={styles.textInput}
        value={value}
      />
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  styles,
  tone = "primary",
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  styles: TeacherStyles;
  tone?: "primary" | "secondary";
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.actionButton,
        tone === "secondary" && styles.actionButtonSecondary,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text
        style={[
          styles.actionButtonText,
          tone === "secondary" && styles.actionButtonTextSecondary,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function createStyles(palette: TeacherPalette) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: palette.background },
    root: { flex: 1, backgroundColor: palette.background },
    topbar: {
      minHeight: 60,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
      backgroundColor: palette.surface,
    },
    iconButton: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 10,
      backgroundColor: palette.surfaceSecondary,
    },
    brandCopy: { flex: 1, minWidth: 0 },
    brandTitle: { color: palette.textStrong, fontSize: 14, fontWeight: "700" },
    brandSubtitle: { color: palette.muted, fontSize: 11, marginTop: 2 },
    headerButton: {
      paddingHorizontal: 10,
      minHeight: 36,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
      borderWidth: 1,
      borderColor: palette.border,
    },
    headerButtonText: { color: palette.text, fontSize: 12, fontWeight: "700" },
    pageContent: { padding: 16, paddingBottom: 36, gap: 14 },
    pageHeading: { gap: 6, paddingBottom: 2 },
    eyebrow: {
      color: palette.muted,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 0.9,
    },
    pageTitle: { color: palette.textStrong, fontSize: 26, fontWeight: "700" },
    pageDescription: { color: palette.muted, fontSize: 13, lineHeight: 19 },
    demoNotice: {
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surfaceSecondary,
    },
    noticeText: { color: palette.muted, fontSize: 11, lineHeight: 16 },
    scopeNotice: {
      padding: 11,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: palette.primary,
      backgroundColor: palette.primarySoft,
    },
    scopeNoticeText: { color: palette.text, fontSize: 12, lineHeight: 18 },
    statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    statCard: {
      width: "48%",
      flexGrow: 1,
      minHeight: 104,
      padding: 12,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 12,
      backgroundColor: palette.surface,
      gap: 5,
    },
    statLabel: { color: palette.muted, fontSize: 11, fontWeight: "600" },
    statValue: { color: palette.textStrong, fontSize: 24, fontWeight: "700" },
    statDetail: { color: palette.muted, fontSize: 10, lineHeight: 14 },
    batchFilterActions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    filterAction: {
      minHeight: 36,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      backgroundColor: palette.surfaceSecondary,
    },
    filterActionText: {
      color: palette.text,
      fontSize: 11,
      fontWeight: "600",
    },
    batchDateFilters: { gap: 10, paddingVertical: 4 },
    batchDateField: { gap: 5 },
    batchLayoutToggle: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    batchRecord: {
      padding: 12,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      backgroundColor: palette.surfaceSecondary,
      gap: 6,
    },
    batchRecordCompact: { paddingVertical: 9, gap: 4 },
    batchRecordHeading: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    batchLearnerList: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
    },
    batchLearner: {
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 99,
      color: palette.text,
      backgroundColor: palette.surfaceSecondary,
      fontSize: 10,
      overflow: "hidden",
    },
    filterInput: {
      minHeight: 40,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      color: palette.textStrong,
      backgroundColor: palette.surfaceSecondary,
      fontSize: 12,
    },
    scopeCaption: {
      color: palette.muted,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 0.4,
    },
    panel: {
      padding: 14,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 13,
      backgroundColor: palette.surface,
      gap: 10,
    },
    panelHeader: { gap: 4, paddingBottom: 4 },
    panelTitle: { color: palette.textStrong, fontSize: 16, fontWeight: "700" },
    panelSubtitle: { color: palette.muted, fontSize: 11, lineHeight: 16 },
    bodyText: { color: palette.text, fontSize: 13, lineHeight: 19 },
    caption: { color: palette.muted, fontSize: 11, lineHeight: 16 },
    sectionLabel: {
      color: palette.textStrong,
      fontSize: 13,
      fontWeight: "700",
      marginTop: 6,
    },
    dataCard: {
      padding: 12,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      backgroundColor: palette.surfaceSecondary,
      gap: 5,
    },
    dataCardSelected: {
      borderColor: palette.primary,
      backgroundColor: palette.primarySoft,
    },
    detailRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: 12,
    },
    detailLabel: { color: palette.muted, fontSize: 11 },
    detailValue: {
      flex: 1,
      color: palette.textStrong,
      fontSize: 11,
      fontWeight: "600",
      textAlign: "right",
    },
    dataTitle: { color: palette.textStrong, fontSize: 13, fontWeight: "700" },
    dataDetail: { color: palette.text, fontSize: 12, lineHeight: 17 },
    dataMeta: { color: palette.muted, fontSize: 11, lineHeight: 16 },
    tag: {
      alignSelf: "flex-start",
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
      color: palette.primary,
      backgroundColor: palette.primarySoft,
      fontSize: 10,
      fontWeight: "700",
      overflow: "hidden",
    },
    courseHero: {
      padding: 16,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 13,
      backgroundColor: palette.surface,
      gap: 8,
    },
    courseHeroTitle: {
      color: palette.textStrong,
      fontSize: 20,
      fontWeight: "700",
    },
    contentTabs: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
      paddingBottom: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
    },
    contentTabActive: {
      borderRadius: 7,
      backgroundColor: palette.primarySoft,
      borderWidth: 1,
      borderColor: palette.primary,
    },
    contentTabRestricted: {
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 7,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surfaceSecondary,
    },
    contentTabText: {
      color: palette.muted,
      fontSize: 10,
      overflow: "hidden",
    },
    contentTabTextActive: {
      color: palette.primary,
      fontWeight: "700",
    },
    contentTabDisabled: {
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 7,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surfaceSecondary,
      opacity: 0.58,
    },
    contentTabDisabledText: {
      color: palette.muted,
      fontSize: 10,
    },
    restrictedContent: {
      padding: 12,
      borderRadius: 9,
      backgroundColor: palette.surfaceSecondary,
      gap: 6,
    },
    restrictedContentTitle: {
      color: palette.textStrong,
      fontSize: 13,
      fontWeight: "700",
    },
    chartArea: {
      minHeight: 118,
      justifyContent: "center",
      padding: 10,
      borderRadius: 9,
      backgroundColor: palette.surfaceSecondary,
      overflow: "hidden",
    },
    chartLock: {
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 14,
    },
    chartLockText: {
      color: palette.muted,
      textAlign: "center",
      fontSize: 12,
      fontWeight: "700",
    },
    dashboardAttendance: {
      padding: 12,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      backgroundColor: palette.surfaceSecondary,
      gap: 9,
    },
    attendancePercent: {
      color: palette.textStrong,
      fontSize: 29,
      fontWeight: "700",
    },
    attendanceBar: {
      height: 9,
      overflow: "hidden",
      borderRadius: 99,
      backgroundColor: palette.dangerSoft,
    },
    attendanceBarFill: {
      height: "100%",
      borderRadius: 99,
      backgroundColor: palette.success,
    },
    attendanceLegend: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
    },
    attendancePresent: {
      color: palette.success,
      fontSize: 11,
      fontWeight: "600",
    },
    attendanceAbsent: {
      color: palette.danger,
      fontSize: 11,
      fontWeight: "600",
    },
    insightCard: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 9,
      backgroundColor: palette.surfaceSecondary,
    },
    insightMark: {
      width: 28,
      height: 28,
      lineHeight: 28,
      borderRadius: 8,
      overflow: "hidden",
      color: palette.primary,
      backgroundColor: palette.primarySoft,
      fontSize: 9,
      fontWeight: "800",
      textAlign: "center",
    },
    insightCopy: { flex: 1, gap: 4 },
    emptyState: {
      alignItems: "center",
      paddingHorizontal: 12,
      paddingVertical: 22,
      gap: 6,
    },
    emptyTitle: {
      color: palette.textStrong,
      textAlign: "center",
      fontSize: 14,
      fontWeight: "700",
    },
    emptyDetail: {
      color: palette.muted,
      textAlign: "center",
      fontSize: 11,
      lineHeight: 16,
    },
    footer: {
      color: palette.muted,
      textAlign: "center",
      fontSize: 10,
      paddingTop: 4,
    },
    errorBanner: {
      padding: 11,
      borderRadius: 9,
      backgroundColor: palette.dangerSoft,
    },
    errorText: { color: palette.danger, fontSize: 12, lineHeight: 17 },
    successBanner: {
      padding: 11,
      borderRadius: 9,
      backgroundColor: palette.successSoft,
    },
    successText: { color: palette.success, fontSize: 12, lineHeight: 17 },
    chipRow: { gap: 8, paddingVertical: 2 },
    sessionChip: {
      maxWidth: 260,
      paddingVertical: 9,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 9,
      backgroundColor: palette.surfaceSecondary,
    },
    sessionChipSelected: {
      borderColor: palette.primary,
      backgroundColor: palette.primarySoft,
    },
    sessionChipText: { color: palette.text, fontSize: 11, fontWeight: "600" },
    sessionChipTextSelected: { color: palette.primary, fontWeight: "700" },
    timetableControls: { gap: 8 },
    timetableDateRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 6,
    },
    timetableNavButton: {
      minHeight: 36,
      minWidth: 36,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      backgroundColor: palette.surfaceSecondary,
    },
    timetableNavButtonText: {
      color: palette.text,
      fontSize: 12,
      fontWeight: "700",
    },
    timetableDateLabel: {
      flexGrow: 1,
      flexBasis: 110,
      color: palette.textStrong,
      fontSize: 11,
      fontWeight: "700",
      textAlign: "right",
    },
    timetableDayGroup: {
      padding: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      backgroundColor: palette.surfaceSecondary,
      gap: 8,
    },
    timetableDayHeading: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      paddingBottom: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
    },
    timetableDayTitle: {
      color: palette.textStrong,
      fontSize: 12,
      fontWeight: "700",
    },
    timetableDayCount: { color: palette.muted, fontSize: 10 },
    timetableEvent: {
      padding: 10,
      borderWidth: 1,
      borderLeftWidth: 3,
      borderColor: palette.border,
      borderLeftColor: palette.primary,
      borderRadius: 8,
      backgroundColor: palette.surface,
      gap: 4,
    },
    timetableEventSelected: {
      borderColor: palette.primary,
      backgroundColor: palette.primarySoft,
    },
    timetableEventTime: {
      color: palette.primary,
      fontSize: 10,
      fontWeight: "700",
    },
    timetableEventTitle: {
      color: palette.textStrong,
      fontSize: 12,
      fontWeight: "700",
    },
    timetableEventMeta: { color: palette.muted, fontSize: 10, lineHeight: 15 },
    timetableEmptyDay: {
      color: palette.muted,
      fontSize: 10,
      paddingVertical: 5,
    },
    timetableDetails: {
      padding: 12,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      backgroundColor: palette.surfaceSecondary,
      gap: 9,
    },
    timetableDetailsTitle: {
      color: palette.textStrong,
      fontSize: 14,
      fontWeight: "700",
    },
    fieldLabel: {
      color: palette.textStrong,
      fontSize: 11,
      fontWeight: "700",
      marginBottom: 5,
    },
    markRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 9,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
    },
    markCopy: { flex: 1, gap: 3 },
    statusChoices: { flexDirection: "row", gap: 5 },
    statusButton: {
      minWidth: 52,
      paddingHorizontal: 7,
      paddingVertical: 8,
      alignItems: "center",
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 7,
    },
    presentSelected: {
      borderColor: palette.success,
      backgroundColor: palette.successSoft,
    },
    absentSelected: {
      borderColor: palette.danger,
      backgroundColor: palette.dangerSoft,
    },
    statusButtonText: { color: palette.muted, fontSize: 10, fontWeight: "600" },
    statusButtonTextSelected: { color: palette.textStrong, fontWeight: "700" },
    actionButton: {
      minHeight: 40,
      paddingHorizontal: 14,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 9,
      backgroundColor: palette.primaryButton,
    },
    actionButtonSecondary: {
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
    },
    actionButtonText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
    actionButtonTextSecondary: { color: palette.text, fontWeight: "600" },
    buttonDisabled: { opacity: 0.5 },
    actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    activityRow: {
      minHeight: 54,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 7,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
    },
    activityDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: palette.primary,
    },
    quickActionIcon: {
      width: 32,
      height: 32,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 10,
      backgroundColor: palette.primarySoft,
    },
    activityCopy: { flex: 1, gap: 3 },
    activityArrow: { color: palette.muted, fontSize: 22 },
    profileHero: { flexDirection: "row", alignItems: "center", gap: 12 },
    profileFields: { gap: 8 },
    profileField: {
      padding: 10,
      borderRadius: 8,
      backgroundColor: palette.surfaceSecondary,
      gap: 4,
    },
    avatar: {
      width: 46,
      height: 46,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 14,
      backgroundColor: palette.primarySoft,
    },
    avatarText: { color: palette.primary, fontWeight: "800", fontSize: 14 },
    profileCopy: { flex: 1, gap: 4 },
    profileEditButton: {
      minHeight: 34,
      justifyContent: "center",
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      backgroundColor: palette.surfaceSecondary,
      opacity: 0.55,
    },
    profileEditButtonText: {
      color: palette.muted,
      fontSize: 11,
      fontWeight: "700",
    },
    drawerRoot: { flex: 1, flexDirection: "row" },
    drawerDismiss: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: palette.overlay,
    },
    drawer: {
      width: "84%",
      maxWidth: 340,
      height: "100%",
      paddingTop: Platform.OS === "android" ? 22 : 14,
      paddingHorizontal: 14,
      paddingBottom: 12,
      backgroundColor: palette.sidebar,
    },
    drawerBrand: {
      minHeight: 54,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 18,
    },
    brandMark: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 11,
      backgroundColor: "#5756c8",
    },
    brandMarkText: { color: "#ffffff", fontSize: 17, fontWeight: "800" },
    drawerBrandTitle: { color: "#f8fafc", fontSize: 14, fontWeight: "700" },
    drawerBrandSubtitle: { color: "#9aa7ba", fontSize: 11, marginTop: 2 },
    drawerSection: {
      color: "#9aa7ba",
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 0.8,
      marginBottom: 8,
    },
    searchInput: {
      minHeight: 40,
      marginBottom: 8,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: "#273449",
      borderRadius: 9,
      color: "#f8fafc",
      backgroundColor: "#182132",
      fontSize: 12,
    },
    drawerList: { gap: 4, paddingBottom: 10 },
    drawerItem: {
      minHeight: 42,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingHorizontal: 9,
      borderRadius: 8,
    },
    drawerItemActive: { backgroundColor: "#262957" },
    moduleIcon: {
      width: 30,
      height: 30,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
      backgroundColor: "#202c40",
    },
    moduleIconActive: { backgroundColor: "#343b6b" },
    drawerItemText: {
      flex: 1,
      color: "#d3dae6",
      fontSize: 12,
      fontWeight: "600",
    },
    drawerItemTextActive: { color: "#c7d2fe", fontWeight: "700" },
    lockMark: { color: "#fbbf24", fontSize: 8, fontWeight: "800" },
    drawerFooter: {
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: "#273449",
      gap: 4,
    },
    drawerFooterTitle: { color: "#f8fafc", fontSize: 12, fontWeight: "700" },
    drawerFooterDetail: { color: "#9aa7ba", fontSize: 10 },
    switchPortalButton: {
      minHeight: 38,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 7,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: "#3b4a60",
    },
    switchPortalText: { color: "#e2e8f0", fontSize: 11, fontWeight: "700" },
    modalBackdrop: {
      flex: 1,
      justifyContent: "center",
      padding: 16,
      backgroundColor: palette.overlay,
    },
    modalCard: {
      maxHeight: "92%",
      padding: 16,
      borderRadius: 16,
      backgroundColor: palette.surface,
      gap: 12,
    },
    modalHeader: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
    modalTitle: {
      color: palette.textStrong,
      fontSize: 17,
      fontWeight: "700",
      marginBottom: 4,
    },
    flexFill: { flex: 1 },
    closeButton: {
      width: 32,
      height: 32,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
      backgroundColor: palette.surfaceSecondary,
    },
    closeButtonText: { color: palette.text, fontSize: 22, lineHeight: 24 },
    formContent: { gap: 10, paddingBottom: 8 },
    formField: { gap: 5 },
    textInput: {
      minHeight: 42,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      color: palette.textStrong,
      backgroundColor: palette.surfaceSecondary,
      fontSize: 12,
    },
    inputPlaceholder: { color: palette.muted },
    formGrid: { flexDirection: "row", gap: 10 },
    batchChoices: { gap: 7 },
    readOnlyField: {
      minHeight: 40,
      justifyContent: "center",
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      backgroundColor: palette.surfaceSecondary,
    },
  });
}
