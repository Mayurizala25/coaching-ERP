import { useEffect, useMemo, useState } from "react";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  buildStudentDashboardData,
  buildStudentLiveClasses,
  filterStudentLiveClasses,
  type StudentDashboardData,
  type StudentLiveClass,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";

function dateKey(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function timeKey(value: Date) {
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function formatDate(value: string) {
  if (!value) return "Any date";
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
}

function formatTime(value: string) {
  if (!value) return "Time not listed";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

export default function StudentPortalLiveClasses({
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
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [liveClasses, setLiveClasses] = useState<StudentLiveClass[] | null>(null);
  const [error, setError] = useState("");
  const [linkError, setLinkError] = useState("");
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedClass, setSelectedClass] = useState<StudentLiveClass | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    async function loadLiveClasses() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const storage = mobileData.createMobileKeyValueStorage();
        const studentDashboard = buildStudentDashboardData(service, studentId);
        const sessions = buildStudentLiveClasses(service, storage, studentId);
        if (active) {
          setDashboard(studentDashboard);
          setLiveClasses(sessions);
        }
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unable to load your live classes.",
          );
        }
      }
    }

    void loadLiveClasses();
    return () => {
      active = false;
    };
  }, [studentId]);

  const courses = useMemo(
    () =>
      dashboard
        ? Array.from(
            new Map(
              dashboard.courses.map(({ course }) => [course.id, course]),
            ).values(),
          )
        : [],
    [dashboard],
  );
  const batches =
    dashboard?.courses
      .filter(({ course }) => !courseId || course.id === courseId)
      .flatMap(({ batches: enrolledBatches }) => enrolledBatches) ?? [];
  const filteredClasses = useMemo(
    () =>
      filterStudentLiveClasses(liveClasses ?? [], {
        search,
        courseId,
        batchId,
        date,
        startTime,
      }),
    [batchId, courseId, date, liveClasses, search, startTime],
  );

  function handleDateChange(event: DateTimePickerEvent, value?: Date) {
    setShowDatePicker(false);
    if (event.type === "set" && value) setDate(dateKey(value));
  }

  function handleTimeChange(event: DateTimePickerEvent, value?: Date) {
    setShowTimePicker(false);
    if (event.type === "set" && value) setStartTime(timeKey(value));
  }

  function clearFilters() {
    setSearch("");
    setCourseId("");
    setBatchId("");
    setDate("");
    setStartTime("");
  }

  async function openExternalLink(url: string) {
    setLinkError("");
    try {
      await Linking.openURL(url);
    } catch (caught) {
      setLinkError(
        caught instanceof Error
          ? caught.message
          : "Unable to open the recorded external link.",
      );
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="liveClasses" onNavigate={onNavigate} />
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
        <Text style={styles.eyebrow}>YOUR CLASS SCHEDULE</Text>
        <Text accessibilityRole="header" style={styles.title}>Live Classes</Text>
        <Text style={styles.description}>
          Review recorded schedules for your enrolled Batches. Only an existing
          external link is shown; no in-app meeting is available.
        </Text>
      </View>

      {dashboard && liveClasses ? (
        <>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryCount}>{liveClasses.length}</Text>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryTitle}>Recorded sessions</Text>
              <Text style={styles.summaryDescription}>
                Read-only sessions linked to your Student enrollments.
              </Text>
            </View>
          </View>

          <View style={styles.filters}>
            <TextInput
              accessibilityLabel="Search Live Classes"
              onChangeText={setSearch}
              placeholder="Search title, course, batch, or time"
              placeholderTextColor="#9aa4b4"
              returnKeyType="search"
              style={styles.search}
              value={search}
            />
            <Text style={styles.filterLabel}>Course</Text>
            <ScrollView
              contentContainerStyle={styles.chipList}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <FilterChip
                label="All courses"
                selected={!courseId}
                onPress={() => {
                  setCourseId("");
                  setBatchId("");
                }}
              />
              {courses.map((course) => (
                <FilterChip
                  key={course.id}
                  label={course.name}
                  selected={courseId === course.id}
                  onPress={() => {
                    setCourseId(course.id);
                    setBatchId("");
                  }}
                />
              ))}
            </ScrollView>
            <Text style={styles.filterLabel}>Batch</Text>
            <ScrollView
              contentContainerStyle={styles.chipList}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <FilterChip
                label="All batches"
                selected={!batchId}
                onPress={() => setBatchId("")}
              />
              {batches.map(({ id, name }) => (
                <FilterChip
                  key={id}
                  label={name}
                  selected={batchId === id}
                  onPress={() => setBatchId(id)}
                />
              ))}
            </ScrollView>
            <View style={styles.filterActions}>
              <Pressable
                accessibilityLabel="Filter by session date"
                accessibilityRole="button"
                onPress={() => setShowDatePicker(true)}
                style={styles.filterButton}
              >
                <Text style={styles.filterButtonLabel}>Date</Text>
                <Text style={styles.filterButtonValue}>{formatDate(date)}</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Filter by session start time"
                accessibilityRole="button"
                onPress={() => setShowTimePicker(true)}
                style={styles.filterButton}
              >
                <Text style={styles.filterButtonLabel}>Start time</Text>
                <Text style={styles.filterButtonValue}>
                  {startTime ? formatTime(startTime) : "Any time"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={clearFilters}
                style={styles.clearButton}
              >
                <Text style={styles.clearButtonText}>Clear</Text>
              </Pressable>
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.resultCount}>
              {filteredClasses.length} of {liveClasses.length} sessions
            </Text>
          </View>

          {liveClasses.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyMark}>···</Text>
              <Text style={styles.emptyText}>
                No live-class sessions are recorded for your enrolled Batches.
              </Text>
            </View>
          ) : filteredClasses.length ? (
            <View style={styles.list}>
              {filteredClasses.map((session) => (
                <Pressable
                  accessibilityLabel={`${session.title}, ${formatDate(session.date)} at ${formatTime(session.startTime)}. View details`}
                  accessibilityRole="button"
                  key={session.id}
                  onPress={() => setSelectedClass(session)}
                  style={styles.sessionCard}
                >
                  <View style={styles.dateMark}>
                    <Text style={styles.dateMarkText}>
                      {new Date(`${session.date}T12:00:00`).getDate()}
                    </Text>
                    <Text style={styles.dateMarkMonth}>
                      {new Intl.DateTimeFormat("en-IN", { month: "short" }).format(
                        new Date(`${session.date}T12:00:00`),
                      )}
                    </Text>
                  </View>
                  <View style={styles.sessionCopy}>
                    <Text style={styles.sessionTitle}>{session.title}</Text>
                    <Text style={styles.sessionMeta}>
                      {session.courseName} · {session.batchName}
                    </Text>
                    <Text style={styles.sessionMeta}>
                      {formatDate(session.date)} · {formatTime(session.startTime)}
                    </Text>
                  </View>
                  <Text style={styles.cardArrow}>›</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyMark}>···</Text>
              <Text style={styles.emptyText}>
                No sessions match these filters. Try changing or clearing the filters.
              </Text>
            </View>
          )}
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.errorTitle}>Live Classes unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <Text style={styles.description}>Loading your live classes…</Text>
        </View>
      )}

      {showDatePicker ? (
        <DateTimePicker
          display="default"
          mode="date"
          onChange={handleDateChange}
          value={date ? new Date(`${date}T12:00:00`) : new Date()}
        />
      ) : null}
      {showTimePicker ? (
        <DateTimePicker
          display="default"
          mode="time"
          onChange={handleTimeChange}
          value={
            startTime
              ? new Date(`2026-01-01T${startTime}:00`)
              : new Date()
          }
        />
      ) : null}

      <Modal
        animationType="slide"
        onRequestClose={() => {
          setSelectedClass(null);
          setLinkError("");
        }}
        transparent
        visible={selectedClass !== null}
      >
        {selectedClass ? (
          <View style={styles.modalOverlay}>
            <View
              accessibilityLabel="Live Class details"
              accessibilityRole="summary"
              style={styles.detailSheet}
            >
              <View style={styles.detailHeader}>
                <View style={styles.detailHeaderCopy}>
                  <Text style={styles.eyebrow}>SESSION DETAILS</Text>
                  <Text accessibilityRole="header" style={styles.detailTitle}>
                    {selectedClass.title}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Close Live Class details"
                  accessibilityRole="button"
                  onPress={() => {
                    setSelectedClass(null);
                    setLinkError("");
                  }}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>×</Text>
                </Pressable>
              </View>
              <Detail label="Date" value={formatDate(selectedClass.date)} />
              <Detail label="Start time" value={formatTime(selectedClass.startTime)} />
              <Detail label="End time" value={formatTime(selectedClass.endTime)} />
              <Detail label="Course" value={selectedClass.courseName} />
              <Detail label="Batch" value={selectedClass.batchName} />
              {selectedClass.joinUrl ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => void openExternalLink(selectedClass.joinUrl)}
                  style={styles.externalLink}
                >
                  <Text style={styles.externalLinkText}>
                    Open recorded external link ↗
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.footer}>
                  No external class link is recorded for this session.
                </Text>
              )}
              {linkError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {linkError}
                </Text>
              ) : null}
              <Text style={styles.footer}>
                No meeting link is generated and no session availability is inferred.
              </Text>
            </View>
          </View>
        ) : null}
      </Modal>
    </ScrollView>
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
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: 13,
    padding: 16,
    paddingBottom: 30,
    backgroundColor: "#f5f7fb",
  },
  topbar: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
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
  eyebrow: {
    color: "#5b5bd6",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  title: { color: "#172033", fontSize: 25, fontWeight: "700" },
  description: { color: "#748096", fontSize: 11, lineHeight: 17 },
  summaryCard: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  summaryCount: { color: "#4b49bf", fontSize: 27, fontWeight: "700" },
  summaryCopy: { flex: 1, gap: 4 },
  summaryTitle: { color: "#172033", fontSize: 12, fontWeight: "700" },
  summaryDescription: { color: "#748096", fontSize: 9, lineHeight: 14 },
  filters: {
    gap: 9,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  search: {
    minHeight: 40,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
    color: "#172033",
    backgroundColor: "#fff",
    fontSize: 10,
  },
  filterLabel: { color: "#748096", fontSize: 9, fontWeight: "700" },
  chipList: { gap: 7 },
  chip: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#fff",
  },
  chipSelected: { borderColor: "#b8b6f1", backgroundColor: "#f0efff" },
  chipText: { color: "#667085", fontSize: 9, fontWeight: "600" },
  chipTextSelected: { color: "#4947a6" },
  filterActions: { flexDirection: "row", alignItems: "center", gap: 7 },
  filterButton: {
    minHeight: 44,
    flex: 1,
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
  },
  filterButtonLabel: { color: "#748096", fontSize: 8 },
  filterButtonValue: { color: "#172033", fontSize: 9, fontWeight: "600" },
  clearButton: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
  },
  clearButtonText: { color: "#4b49bf", fontSize: 9, fontWeight: "700" },
  resultCount: { color: "#748096", fontSize: 9 },
  list: { gap: 8 },
  sessionCard: {
    minHeight: 78,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 11,
    backgroundColor: "#fff",
  },
  dateMark: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: "#f0efff",
  },
  dateMarkText: { color: "#4947a6", fontSize: 17, fontWeight: "700" },
  dateMarkMonth: { color: "#5b5bd6", fontSize: 8, fontWeight: "700" },
  sessionCopy: { flex: 1, gap: 4 },
  sessionTitle: { color: "#172033", fontSize: 11, fontWeight: "700" },
  sessionMeta: { color: "#748096", fontSize: 9, lineHeight: 14 },
  cardArrow: { color: "#8583cc", fontSize: 18 },
  emptyState: {
    alignItems: "center",
    gap: 8,
    padding: 24,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  emptyMark: { color: "#8a88d8", fontSize: 24, fontWeight: "700" },
  emptyText: { color: "#748096", fontSize: 10, lineHeight: 16, textAlign: "center" },
  statusCard: {
    alignItems: "center",
    gap: 9,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  errorTitle: { color: "#172033", fontSize: 14, fontWeight: "700" },
  error: { color: "#b42318", fontSize: 10, lineHeight: 16, textAlign: "center" },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 10,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
  },
  detailSheet: {
    gap: 10,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#fff",
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 3,
  },
  detailHeaderCopy: { flex: 1, gap: 5 },
  detailTitle: { color: "#172033", fontSize: 17, fontWeight: "700" },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#f1f2f7",
  },
  closeButtonText: { color: "#4b5565", fontSize: 20 },
  detailRow: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#eef0f4",
  },
  detailLabel: { color: "#748096", fontSize: 9 },
  detailValue: {
    flex: 1,
    color: "#172033",
    fontSize: 9,
    fontWeight: "600",
    textAlign: "right",
  },
  externalLink: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderRadius: 9,
    backgroundColor: "#f0efff",
  },
  externalLinkText: { color: "#4b49bf", fontSize: 10, fontWeight: "700" },
  footer: { color: "#748096", fontSize: 9, lineHeight: 14 },
});
