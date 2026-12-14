import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
  buildStudentProfileData,
  buildStudentTimetableData,
  filterStudentTimetable,
  getStudentTimetableDateKey,
  getStudentTimetableDates,
  shiftStudentTimetableDate,
  type StudentTimetableClass,
  type StudentTimetableData,
  type StudentTimetableView,
  type StudentProfileData,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";

function formatDate(value: string, weekday: "short" | "long" = "short") {
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        weekday,
        day: "numeric",
        month: "short",
      }).format(parsed);
}

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

function formatDateRange(dates: string[]) {
  if (dates.length === 0) return "";
  const first = new Date(`${dates[0]}T12:00:00`);
  const last = new Date(`${dates[dates.length - 1]}T12:00:00`);
  const formatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  });
  return `${formatter.format(first)} – ${formatter.format(last)}`;
}

export default function StudentPortalTimetable({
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
  const [timetable, setTimetable] = useState<StudentTimetableData | null>(null);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState(getStudentTimetableDateKey(new Date()));
  const [view, setView] = useState<StudentTimetableView>("week");
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [selectedClass, setSelectedClass] = useState<StudentTimetableClass | null>(
    null,
  );
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTimetable() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const studentProfile = buildStudentProfileData(service, studentId);
        const result = buildStudentTimetableData(
          service,
          studentId,
          mobileData.createMobileKeyValueStorage(),
          new Date(),
          false,
        );
        if (active) {
          setProfile(studentProfile);
          setTimetable(result);
        }
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unable to load your timetable.",
          );
        }
      }
    }

    void loadTimetable();
    return () => {
      active = false;
    };
  }, [studentId]);

  const courses = profile
    ? Array.from(
        new Map(
          profile.enrollments.map(({ course }) => [course.id, course]),
        ).values(),
      )
    : [];
  const batches =
    profile?.enrollments.filter(
      ({ course }) => !courseId || course.id === courseId,
    ) ?? [];
  const dates = getStudentTimetableDates(date, view);
  const classes =
    timetable
      ? filterStudentTimetable(timetable.classes, date, view, search, {
          courseId,
          batchId,
        })
      : [];
  const classesByDate = new Map<string, StudentTimetableClass[]>();
  for (const classItem of classes) {
    const records = classesByDate.get(classItem.date) ?? [];
    records.push(classItem);
    classesByDate.set(classItem.date, records);
  }
  const today = getStudentTimetableDateKey(new Date());

  function navigateDate(direction: -1 | 1) {
    setDate(
      shiftStudentTimetableDate(
        date,
        direction * (view === "week" ? 7 : 1),
      ),
    );
  }

  async function openOnlineClass(url: string) {
    setLinkError("");
    try {
      await Linking.openURL(url);
    } catch (caught) {
      setLinkError(
        caught instanceof Error
          ? caught.message
          : "Unable to open the online class link.",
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
        <StudentPortalNavigation activePage="timetable" onNavigate={onNavigate} />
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
        <Text style={styles.eyebrow}>YOUR SCHEDULE</Text>
        <Text accessibilityRole="header" style={styles.title}>
          My Timetable
        </Text>
        <Text style={styles.description}>
          Classes scheduled for your enrolled batches.
        </Text>
      </View>

      {timetable ? (
        <>
          <View style={styles.controls}>
            <View style={styles.dateNavigation}>
              <Pressable
                accessibilityLabel={view === "week" ? "Previous week" : "Previous day"}
                accessibilityRole="button"
                onPress={() => navigateDate(-1)}
                style={styles.iconButton}
              >
                <Text style={styles.iconButtonText}>‹</Text>
              </Pressable>
              <View style={styles.dateLabel}>
                <Text style={styles.dateTitle}>
                  {view === "week"
                    ? formatDateRange(dates)
                    : formatDate(date, "long")}
                </Text>
                <Text style={styles.dateSubtitle}>
                  {view === "week" ? "Weekly schedule" : "Daily schedule"}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={view === "week" ? "Next week" : "Next day"}
                accessibilityRole="button"
                onPress={() => navigateDate(1)}
                style={styles.iconButton}
              >
                <Text style={styles.iconButtonText}>›</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setDate(today)}
                style={styles.todayButton}
              >
                <Text style={styles.todayButtonText}>Today</Text>
              </Pressable>
            </View>
            <View accessibilityLabel="Timetable view" style={styles.viewSwitch}>
              {(["day", "week"] as const).map((nextView) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: view === nextView }}
                  key={nextView}
                  onPress={() => setView(nextView)}
                  style={[
                    styles.viewOption,
                    view === nextView && styles.viewOptionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.viewOptionText,
                      view === nextView && styles.viewOptionTextSelected,
                    ]}
                  >
                    {nextView === "day" ? "Day" : "Week"}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Search timetable by subject, batch, or teacher"
              onChangeText={setSearch}
              placeholder="Search subject, batch, or teacher"
              placeholderTextColor="#9aa4b4"
              returnKeyType="search"
              style={styles.search}
              value={search}
            />
            <FilterRow
              label="Course"
              options={courses.map(({ id, name }) => ({ id, label: name }))}
              selectedId={courseId}
              onSelect={(id) => {
                setCourseId(id);
                setBatchId("");
              }}
            />
            <FilterRow
              label="Batch"
              options={batches.map(({ batch }) => ({
                id: batch.id,
                label: batch.name,
              }))}
              selectedId={batchId}
              onSelect={setBatchId}
            />
            <Text accessibilityLiveRegion="polite" style={styles.filterCount}>
              Showing {classes.length} scheduled{" "}
              {classes.length === 1 ? "class" : "classes"}
            </Text>
          </View>

          {classes.length ? (
            <View>
              {dates.map((day) => {
                const dayClasses = classesByDate.get(day) ?? [];
                return (
                  <View key={day} style={styles.dayCard}>
                    <View style={styles.dayHeader}>
                      <Text style={styles.dayTitle}>{formatDate(day, "long")}</Text>
                      {day === today ? (
                        <Text style={styles.todayBadge}>Today</Text>
                      ) : null}
                    </View>
                    {dayClasses.length ? (
                      <View style={styles.classList}>
                        {dayClasses.map((classItem) => (
                          <Pressable
                            accessibilityLabel={`${classItem.subject}, ${formatTime(classItem.startTime)} to ${formatTime(classItem.endTime)}. View details`}
                            accessibilityRole="button"
                            key={classItem.id}
                            onPress={() => {
                              setSelectedClass(classItem);
                              setLinkError("");
                            }}
                            style={styles.classCard}
                          >
                            <View style={styles.classTimeMark}>
                              <Text style={styles.classTime}>
                                {formatTime(classItem.startTime)}
                              </Text>
                            </View>
                            <View style={styles.classCopy}>
                              <Text style={styles.classTitle}>
                                {classItem.subject}
                              </Text>
                              <Text style={styles.classMeta}>
                                {classItem.courseName} · {classItem.batchName}
                              </Text>
                              <Text style={styles.classMeta}>
                                {formatTime(classItem.startTime)} –{" "}
                                {formatTime(classItem.endTime)}
                              </Text>
                              <Text
                                style={[
                                  styles.status,
                                  classItem.status === "Completed" &&
                                    styles.statusCompleted,
                                  classItem.status === "In progress" &&
                                    styles.statusInProgress,
                                  classItem.status === "Cancelled" &&
                                    styles.statusCancelled,
                                ]}
                              >
                                {classItem.status}
                              </Text>
                            </View>
                            <Text style={styles.classArrow}>›</Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : (
                      <Text style={styles.noClasses}>No classes</Text>
                    )}
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyMark}>···</Text>
              <Text style={styles.emptyText}>
                {timetable.classes.length === 0
                  ? "No classes are scheduled for your enrolled batches yet."
                  : search.trim()
                    ? "No classes match your search in this date range."
                    : courseId || batchId
                      ? "No classes match the selected course or batch in this date range."
                      : "No classes are scheduled for this date range."}
              </Text>
            </View>
          )}
          <Text style={styles.footer}>
            Timetable records are read-only and scoped to your Student enrollments.
          </Text>
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.errorTitle}>Timetable unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <ActivityIndicator color="#5b5bd6" />
          <Text style={styles.description}>Loading your timetable…</Text>
        </View>
      )}

      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedClass(null)}
        transparent
        visible={selectedClass !== null}
      >
        {selectedClass ? (
          <View style={styles.modalOverlay}>
            <View
              accessibilityLabel="Class details"
              accessibilityRole="summary"
              style={styles.detailSheet}
            >
              <View style={styles.detailHeader}>
                <View style={styles.detailHeaderCopy}>
                  <Text style={styles.eyebrow}>CLASS DETAILS</Text>
                  <Text accessibilityRole="header" style={styles.detailTitle}>
                    {selectedClass.subject}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Close class details"
                  accessibilityRole="button"
                  onPress={() => setSelectedClass(null)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>×</Text>
                </Pressable>
              </View>
              <Detail label="Date" value={formatDate(selectedClass.date, "long")} />
              <Detail
                label="Time"
                value={`${formatTime(selectedClass.startTime)} – ${formatTime(selectedClass.endTime)}`}
              />
              <Detail label="Course" value={selectedClass.courseName} />
              <Detail label="Batch" value={selectedClass.batchName} />
              <Detail label="Teacher" value={selectedClass.teacherName || "Not listed"} />
              <Detail label="Status" value={selectedClass.status} />
              <Detail
                label="Classroom"
                value={
                  selectedClass.classroom ||
                  (selectedClass.onlineUrl ? "Online class" : "Not provided")
                }
              />
              {selectedClass.onlineUrl ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => void openOnlineClass(selectedClass.onlineUrl)}
                  style={styles.joinButton}
                >
                  <Text style={styles.joinButtonText}>Open online class link</Text>
                </Pressable>
              ) : null}
              {linkError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {linkError}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
      </Modal>
    </ScrollView>
  );
}

function FilterRow({
  label,
  options,
  selectedId,
  onSelect,
}: {
  label: string;
  options: { id: string; label: string }[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView
        contentContainerStyle={styles.filterOptions}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !selectedId }}
          onPress={() => onSelect("")}
          style={[styles.filterChip, !selectedId && styles.filterChipSelected]}
        >
          <Text style={[styles.filterChipText, !selectedId && styles.filterChipTextSelected]}>
            {label === "Batch" ? "All batches" : "All courses"}
          </Text>
        </Pressable>
        {options.map((option) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selectedId === option.id }}
            key={option.id}
            onPress={() => onSelect(option.id)}
            style={[
              styles.filterChip,
              selectedId === option.id && styles.filterChipSelected,
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedId === option.id && styles.filterChipTextSelected,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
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
  },
  topbarButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 10,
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
  controls: {
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  dateNavigation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  iconButtonText: { color: "#344054", fontSize: 18, fontWeight: "600" },
  dateLabel: { flex: 1, minWidth: 0, gap: 2, paddingHorizontal: 3 },
  dateTitle: { color: "#172033", fontSize: 11, fontWeight: "700" },
  dateSubtitle: { color: "#748096", fontSize: 8 },
  todayButton: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  todayButtonText: { color: "#4b49bf", fontSize: 9, fontWeight: "700" },
  viewSwitch: {
    flexDirection: "row",
    gap: 4,
    padding: 3,
    borderRadius: 8,
    backgroundColor: "#f1f2f7",
  },
  viewOption: {
    minHeight: 31,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
  },
  viewOptionSelected: {
    backgroundColor: "#fff",
    shadowColor: "#172033",
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  viewOptionText: { color: "#748096", fontSize: 9, fontWeight: "600" },
  viewOptionTextSelected: { color: "#4947a6" },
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
  filterGroup: { gap: 5 },
  filterLabel: { color: "#748096", fontSize: 8, fontWeight: "700" },
  filterOptions: { gap: 6 },
  filterChip: {
    minHeight: 31,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  filterChipSelected: { borderColor: "#b8b6f1", backgroundColor: "#f0efff" },
  filterChipText: { color: "#667085", fontSize: 8, fontWeight: "600" },
  filterChipTextSelected: { color: "#4947a6" },
  filterCount: { color: "#748096", fontSize: 8 },
  dayCard: {
    gap: 10,
    marginBottom: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 11,
    backgroundColor: "#fff",
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e6eaf0",
  },
  dayTitle: { color: "#344054", fontSize: 10, fontWeight: "700" },
  todayBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    color: "#4947a6",
    backgroundColor: "#eeeeff",
    fontSize: 8,
    fontWeight: "700",
  },
  classList: { gap: 7 },
  classCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 9,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#f8f9fd",
  },
  classTimeMark: {
    minWidth: 48,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    borderRadius: 8,
    backgroundColor: "#eeeeff",
  },
  classTime: { color: "#4b49bf", fontSize: 8, fontWeight: "700" },
  classCopy: { flex: 1, minWidth: 0, gap: 3 },
  classTitle: { color: "#172033", fontSize: 10, fontWeight: "700" },
  classMeta: { color: "#748096", fontSize: 8, lineHeight: 13 },
  classArrow: { color: "#8583cc", fontSize: 19 },
  status: {
    alignSelf: "flex-start",
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    color: "#256d43",
    backgroundColor: "#e8f7ed",
    fontSize: 8,
    fontWeight: "600",
  },
  statusCompleted: { color: "#5e6878", backgroundColor: "#eef0f4" },
  statusInProgress: { color: "#8a5700", backgroundColor: "#fff2d6" },
  statusCancelled: { color: "#a53131", backgroundColor: "#fff0ef" },
  noClasses: { paddingVertical: 7, color: "#9aa4b4", fontSize: 9 },
  emptyState: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#dce1eb",
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  emptyMark: {
    width: 28,
    height: 28,
    overflow: "hidden",
    borderRadius: 8,
    color: "#7774db",
    backgroundColor: "#eeeeff",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 28,
    textAlign: "center",
  },
  emptyText: {
    color: "#748096",
    fontSize: 9,
    lineHeight: 14,
    textAlign: "center",
  },
  footer: { paddingVertical: 6, color: "#748096", fontSize: 9, lineHeight: 14 },
  statusCard: {
    minHeight: 200,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  errorTitle: { color: "#172033", fontSize: 16, fontWeight: "700" },
  error: { color: "#b42318", fontSize: 10, lineHeight: 16, textAlign: "center" },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 12,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  detailSheet: {
    maxHeight: "90%",
    gap: 9,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 14,
    backgroundColor: "#fff",
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 3,
  },
  detailHeaderCopy: { flex: 1, minWidth: 0, gap: 4 },
  detailTitle: { color: "#172033", fontSize: 15, fontWeight: "700" },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
  },
  closeButtonText: { color: "#344054", fontSize: 19 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#eef0f4",
  },
  detailLabel: { color: "#748096", fontSize: 9 },
  detailValue: {
    maxWidth: "65%",
    color: "#344054",
    fontSize: 9,
    fontWeight: "600",
    textAlign: "right",
  },
  joinButton: {
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
    borderRadius: 8,
    backgroundColor: "#5b5bd6",
  },
  joinButtonText: { color: "#fff", fontSize: 10, fontWeight: "700" },
});
