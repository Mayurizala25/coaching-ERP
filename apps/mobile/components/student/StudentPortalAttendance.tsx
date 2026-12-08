import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  buildStudentAttendanceData,
  getStudentAttendanceCalendarDays,
  getStudentAttendanceMonthKey,
  shiftStudentAttendanceMonth,
  type AdminDataService,
  type StudentAttendanceData,
  type StudentAttendanceStatus,
} from "@coaching-erp/shared";
import { createMobileAdminDataService } from "../../lib/admin-data";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";

type AttendanceView = "daily" | "monthly";

function getDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(value: string, weekday = false) {
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        weekday: weekday ? "long" : undefined,
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
}

function formatMonth(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}-01T12:00:00`));
}

function formatTime(value: string) {
  if (!value) return "Time not recorded";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load attendance.";
}

function StatusBadge({ status }: { status: StudentAttendanceStatus }) {
  const label = status === "mixed" ? "Mixed" : status === "present" ? "Present" : "Absent";
  const badgeStyle =
    status === "present"
      ? styles.presentBadge
      : status === "absent"
        ? styles.absentBadge
        : styles.mixedBadge;
  return (
    <View style={[styles.statusBadge, badgeStyle]}>
      <Text style={styles.statusBadgeText}>{label}</Text>
    </View>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.filterChip, selected && styles.filterChipSelected]}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function StudentPortalAttendance({
  studentId,
  onBack,
  onLogout,
  onNavigate,
}: {
  studentId: string;
  onBack: () => void;
  onLogout: () => void;
  onNavigate: (page: StudentPortalPage) => void;
}) {
  const [service, setService] = useState<AdminDataService | null>(null);
  const [attendance, setAttendance] = useState<StudentAttendanceData | null>(null);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(() => getStudentAttendanceMonthKey(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => getDateKey(new Date()));
  const [view, setView] = useState<AttendanceView>("daily");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");

  useEffect(() => {
    try {
      setService(createMobileAdminDataService());
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }, []);

  useEffect(() => {
    if (!service) return;
    try {
      setAttendance(
        buildStudentAttendanceData(service, studentId, {
          month,
          courseId,
          batchId,
        }),
      );
      setError("");
    } catch (caught) {
      setAttendance(null);
      setError(getErrorMessage(caught));
    }
  }, [service, studentId, month, courseId, batchId]);

  const selectedCourse = attendance?.courses.find(
    ({ course }) => course.id === courseId,
  );
  const availableBatches = courseId
    ? selectedCourse?.batches ?? []
    : attendance?.courses.flatMap(({ batches }) => batches) ?? [];
  const selectedDay = attendance?.days.find(({ date }) => date === selectedDate);
  const daysByDate = new Map(
    (attendance?.days ?? []).map((day) => [day.date, day]),
  );
  const calendarDays = useMemo(
    () => getStudentAttendanceCalendarDays(month),
    [month],
  );
  const summary = attendance?.summary;
  const calendarRows = Array.from({ length: 6 }, (_, index) =>
    calendarDays.slice(index * 7, index * 7 + 7),
  );

  function changeMonth(direction: -1 | 1) {
    const nextMonth = shiftStudentAttendanceMonth(month, direction);
    setMonth(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
  }

  function changeDate(direction: -1 | 1) {
    const selected = new Date(`${selectedDate}T12:00:00`);
    selected.setDate(selected.getDate() + direction);
    const nextDate = getDateKey(selected);
    setSelectedDate(nextDate);
    setMonth(nextDate.slice(0, 7));
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="attendance" onNavigate={onNavigate} />
        <Pressable
          accessibilityLabel="Back to Student Dashboard"
          accessibilityRole="button"
          onPress={onBack}
          style={styles.topbarButton}
        >
          <Text style={styles.topbarButtonText}>‹  Dashboard</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onLogout}
          style={styles.topbarButton}
        >
          <Text style={styles.topbarButtonText}>Sign out</Text>
        </Pressable>
      </View>

      <View style={styles.heading}>
        <Text style={styles.eyebrow}>YOUR LEARNING</Text>
        <Text accessibilityRole="header" style={styles.title}>Attendance</Text>
        <Text style={styles.description}>
          Your recorded attendance for enrolled courses and batches.
        </Text>
      </View>

      <View style={styles.filters}>
        <Text style={styles.filterLabel}>Course</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterRow}>
            <FilterChip
              label="All courses"
              onPress={() => {
                setCourseId("");
                setBatchId("");
              }}
              selected={!courseId}
            />
            {(attendance?.courses ?? []).map(({ course }) => (
              <FilterChip
                key={course.id}
                label={course.name}
                onPress={() => {
                  setCourseId(course.id);
                  setBatchId("");
                }}
                selected={courseId === course.id}
              />
            ))}
          </View>
        </ScrollView>
        <Text style={styles.filterLabel}>Batch</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterRow}>
            <FilterChip
              label="All batches"
              onPress={() => setBatchId("")}
              selected={!batchId}
            />
            {availableBatches.map((batch) => (
              <FilterChip
                key={batch.id}
                label={batch.name}
                onPress={() => setBatchId(batch.id)}
                selected={batchId === batch.id}
              />
            ))}
          </View>
        </ScrollView>
      </View>

      <View style={styles.monthControl}>
        <Pressable
          accessibilityLabel="Previous month"
          accessibilityRole="button"
          onPress={() => changeMonth(-1)}
          style={styles.monthArrow}
        >
          <Text style={styles.monthArrowText}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.monthTitle}>{formatMonth(month)}</Text>
        <Pressable
          accessibilityLabel="Next month"
          accessibilityRole="button"
          onPress={() => changeMonth(1)}
          style={styles.monthArrow}
        >
          <Text style={styles.monthArrowText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.viewTabs}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: view === "daily" }}
          onPress={() => setView("daily")}
          style={[styles.viewTab, view === "daily" && styles.viewTabSelected]}
        >
          <Text style={[styles.viewTabText, view === "daily" && styles.viewTabTextSelected]}>Daily View</Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: view === "monthly" }}
          onPress={() => setView("monthly")}
          style={[styles.viewTab, view === "monthly" && styles.viewTabSelected]}
        >
          <Text style={[styles.viewTabText, view === "monthly" && styles.viewTabTextSelected]}>Monthly</Text>
        </Pressable>
      </View>

      {attendance ? (
        <View style={styles.summaryGrid}>
          <SummaryCard
            label="Monthly attendance"
            value={summary?.attendancePercentage == null ? "—" : `${summary.attendancePercentage}%`}
          />
          <SummaryCard label="Working days with marks" value={String(summary?.workingDays ?? 0)} />
          <SummaryCard label="Present days" value={String(summary?.presentDays ?? 0)} />
          <SummaryCard label="Absent days" value={String(summary?.absentDays ?? 0)} />
          {summary?.mixedDays ? <SummaryCard label="Mixed-status days" value={String(summary.mixedDays)} /> : null}
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.loadingCard}>
          {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : (
            <>
              <ActivityIndicator color="#5b5bd6" />
              <Text style={styles.loadingText}>Loading attendance…</Text>
            </>
          )}
        </View>
      )}
      <Text style={styles.methodNote}>
        Percentage uses recorded session marks only. Unmarked sessions are excluded and are not counted as absences.
      </Text>

      {view === "daily" ? (
        <View style={styles.panel}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={styles.panelTitle}>Daily attendance</Text>
              <Text style={styles.panelSubtitle}>Select a date to review recorded sessions.</Text>
            </View>
            <View style={styles.dateControls}>
              <Pressable
                accessibilityLabel="Previous day"
                accessibilityRole="button"
                onPress={() => changeDate(-1)}
                style={styles.dateArrow}
              >
                <Text style={styles.monthArrowText}>‹</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Choose date in monthly calendar"
                accessibilityRole="button"
                onPress={() => setView("monthly")}
                style={styles.selectedDateButton}
              >
                <Text style={styles.selectedDateText}>{formatDate(selectedDate)}</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Next day"
                accessibilityRole="button"
                onPress={() => changeDate(1)}
                style={styles.dateArrow}
              >
                <Text style={styles.monthArrowText}>›</Text>
              </Pressable>
            </View>
          </View>
          {selectedDay ? (
            <View style={styles.sessionList}>
              {selectedDay.entries.map((entry) => (
                <View key={entry.id} style={styles.sessionCard}>
                  <View style={styles.sessionHeading}>
                    <View style={styles.sessionCopy}>
                      <Text style={styles.sessionTitle}>{entry.topic || "Class session"}</Text>
                      <Text style={styles.sessionMeta}>{entry.courseName} · {entry.batchName}</Text>
                    </View>
                    <StatusBadge status={entry.status} />
                  </View>
                  <Text style={styles.sessionMeta}>
                    {formatTime(entry.startTime)}{entry.endTime ? ` – ${formatTime(entry.endTime)}` : ""}
                  </Text>
                  {entry.notes ? <Text style={styles.sessionNotes}>{entry.notes}</Text> : null}
                </View>
              ))}
            </View>
          ) : attendance ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No recorded attendance</Text>
              <Text style={styles.emptyDetail}>
                No mark is recorded for this date and filter. Unmarked sessions are not treated as absent.
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>{formatMonth(month)}</Text>
          <Text style={styles.panelSubtitle}>Select a marked date to open its daily session details.</Text>
          <View style={styles.weekdayRow}>
            {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
              <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>
            ))}
          </View>
          <View style={styles.calendar}>
            {calendarRows.map((row, rowIndex) => (
              <View key={`week-${rowIndex}`} style={styles.calendarRow}>
                {row.map(({ date, inMonth }) => {
                  const day = daysByDate.get(date);
                  const statusStyle =
                    day?.status === "present"
                      ? styles.calendarPresent
                      : day?.status === "absent"
                        ? styles.calendarAbsent
                        : day?.status === "mixed"
                          ? styles.calendarMixed
                          : undefined;
                  return (
                    <Pressable
                      accessibilityLabel={`${formatDate(date, true)}: ${day ? day.status : "no recorded attendance"}`}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !inMonth, selected: selectedDate === date }}
                      disabled={!inMonth}
                      key={date}
                      onPress={() => {
                        setSelectedDate(date);
                        setView("daily");
                      }}
                      style={[
                        styles.calendarDay,
                        statusStyle,
                        selectedDate === date && styles.calendarDaySelected,
                        !inMonth && styles.calendarDayOutside,
                      ]}
                    >
                      <Text style={styles.calendarDayNumber}>{Number(date.slice(-2))}</Text>
                      {day ? <StatusBadge status={day.status} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <View style={styles.legend}>
            <StatusBadge status="present" />
            <StatusBadge status="absent" />
            {summary?.mixedDays ? <StatusBadge status="mixed" /> : null}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: 12,
    padding: 16,
    paddingBottom: 30,
    backgroundColor: "#f5f7fb",
  },
  topbar: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 7,
  },
  topbarButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#fff",
  },
  topbarButtonText: { color: "#344054", fontSize: 10, fontWeight: "600" },
  heading: { gap: 5, paddingVertical: 5 },
  eyebrow: { color: "#5b5bd6", fontSize: 9, fontWeight: "700", letterSpacing: 0.8 },
  title: { color: "#172033", fontSize: 25, fontWeight: "700" },
  description: { color: "#748096", fontSize: 11, lineHeight: 17 },
  filters: {
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  filterLabel: { color: "#748096", fontSize: 10, fontWeight: "700" },
  filterRow: { flexDirection: "row", gap: 6, paddingVertical: 1 },
  filterChip: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 17,
    backgroundColor: "#fff",
  },
  filterChipSelected: { borderColor: "#deddff", backgroundColor: "#f0efff" },
  filterChipText: { color: "#667085", fontSize: 10, fontWeight: "600" },
  filterChipTextSelected: { color: "#4b49bf" },
  monthControl: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 3,
  },
  monthArrow: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#fff",
  },
  monthArrowText: { color: "#344054", fontSize: 21, fontWeight: "600" },
  monthTitle: { color: "#172033", fontSize: 15, fontWeight: "700" },
  viewTabs: {
    flexDirection: "row",
    gap: 5,
    padding: 4,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 10,
    backgroundColor: "#fff",
  },
  viewTab: {
    flex: 1,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
  },
  viewTabSelected: { backgroundColor: "#5b5bd6" },
  viewTabText: { color: "#748096", fontSize: 11, fontWeight: "600" },
  viewTabTextSelected: { color: "#fff" },
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  summaryCard: {
    width: "48%",
    minHeight: 74,
    justifyContent: "center",
    gap: 4,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 11,
    backgroundColor: "#fff",
  },
  summaryValue: { color: "#172033", fontSize: 20, fontWeight: "700" },
  summaryLabel: { color: "#748096", fontSize: 9 },
  methodNote: { color: "#748096", fontSize: 10, lineHeight: 15 },
  panel: {
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  panelHeader: { gap: 10 },
  panelTitle: { color: "#172033", fontSize: 15, fontWeight: "700" },
  panelSubtitle: { color: "#748096", fontSize: 10, lineHeight: 15 },
  dateControls: { flexDirection: "row", alignItems: "center", gap: 6 },
  dateArrow: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
  },
  selectedDateButton: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
  },
  selectedDateText: { color: "#344054", fontSize: 10, fontWeight: "600" },
  sessionList: { gap: 8 },
  sessionCard: {
    gap: 8,
    padding: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 10,
    backgroundColor: "#f8f9fd",
  },
  sessionHeading: { flexDirection: "row", alignItems: "flex-start", gap: 7 },
  sessionCopy: { flex: 1, gap: 4 },
  sessionTitle: { color: "#172033", fontSize: 12, fontWeight: "700" },
  sessionMeta: { color: "#748096", fontSize: 10, lineHeight: 15 },
  sessionNotes: { color: "#344054", fontSize: 10, lineHeight: 15 },
  statusBadge: {
    minHeight: 21,
    justifyContent: "center",
    paddingHorizontal: 7,
    borderRadius: 11,
  },
  presentBadge: { backgroundColor: "#dcfce7" },
  absentBadge: { backgroundColor: "#fee2e2" },
  mixedBadge: { backgroundColor: "#fef3c7" },
  statusBadgeText: { color: "#344054", fontSize: 8, fontWeight: "700" },
  emptyState: {
    gap: 7,
    padding: 13,
    borderRadius: 10,
    backgroundColor: "#f8f9fd",
  },
  emptyTitle: { color: "#344054", fontSize: 12, fontWeight: "700" },
  emptyDetail: { color: "#748096", fontSize: 10, lineHeight: 15 },
  loadingCard: {
    minHeight: 78,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 11,
    backgroundColor: "#fff",
  },
  loadingText: { color: "#748096", fontSize: 10 },
  errorText: { color: "#b42318", fontSize: 11 },
  weekdayRow: { flexDirection: "row" },
  weekday: { flex: 1, color: "#748096", fontSize: 9, fontWeight: "700", textAlign: "center" },
  calendar: { gap: 4 },
  calendarRow: { flexDirection: "row", gap: 4 },
  calendarDay: {
    flex: 1,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 7,
  },
  calendarDayNumber: { color: "#344054", fontSize: 10, fontWeight: "700" },
  calendarPresent: { borderColor: "#bbf7d0", backgroundColor: "#f0fdf4" },
  calendarAbsent: { borderColor: "#fecaca", backgroundColor: "#fef2f2" },
  calendarMixed: { borderColor: "#fde68a", backgroundColor: "#fffbeb" },
  calendarDaySelected: { borderColor: "#5b5bd6", borderWidth: 2 },
  calendarDayOutside: { opacity: 0 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
