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
import { studentColors } from "./student-colors";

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
              placeholderTextColor={studentColors.placeholder}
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
          <ActivityIndicator color={studentColors.primary} />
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
    padding: studentColors.spacing.lg,
    paddingBottom: 30,
    backgroundColor: studentColors.background,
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
    borderColor: studentColors.border,
    borderRadius: 9,
    backgroundColor: studentColors.white,
  },
  topbarButtonText: { color: studentColors.textSecondary, fontSize: 10, fontWeight: "600" },
  heading: { gap: 5, paddingVertical: 5 },
  eyebrow: {
    color: studentColors.primary,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  title: { color: studentColors.text, fontSize: studentColors.pageTitle, fontWeight: "700" },
  description: { color: studentColors.muted, fontSize: 11, lineHeight: 17 },
  controls: {
    gap: 10,
    padding: studentColors.spacing.md,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 12,
    backgroundColor: studentColors.white,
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
    borderColor: studentColors.border,
    borderRadius: 8,
    backgroundColor: studentColors.white,
  },
  iconButtonText: { color: studentColors.textSecondary, fontSize: 18, fontWeight: "600" },
  dateLabel: { flex: 1, minWidth: 0, gap: 2, paddingHorizontal: 3 },
  dateTitle: { color: studentColors.text, fontSize: 11, fontWeight: "700" },
  dateSubtitle: { color: studentColors.muted, fontSize: 8 },
  todayButton: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 8,
    backgroundColor: studentColors.white,
  },
  todayButtonText: { color: studentColors.primaryStrong, fontSize: 9, fontWeight: "700" },
  viewSwitch: {
    flexDirection: "row",
    gap: studentColors.spacing.xs,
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
    backgroundColor: studentColors.white,
    shadowColor: studentColors.text,
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  viewOptionText: { color: studentColors.muted, fontSize: 9, fontWeight: "600" },
  viewOptionTextSelected: { color: studentColors.primaryDeep },
  search: {
    minHeight: 40,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 8,
    color: studentColors.text,
    backgroundColor: studentColors.white,
    fontSize: 10,
  },
  filterGroup: { gap: 5 },
  filterLabel: { color: studentColors.muted, fontSize: 8, fontWeight: "700" },
  filterOptions: { gap: 6 },
  filterChip: {
    minHeight: 31,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 8,
    backgroundColor: studentColors.white,
  },
  filterChipSelected: { borderColor: "#b8b6f1", backgroundColor: "#f0efff" },
  filterChipText: { color: "#667085", fontSize: 8, fontWeight: "600" },
  filterChipTextSelected: { color: studentColors.primaryDeep },
  filterCount: { color: studentColors.muted, fontSize: 8 },
  dayCard: {
    gap: 10,
    marginBottom: studentColors.spacing.sm,
    padding: studentColors.spacing.md,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 11,
    backgroundColor: studentColors.white,
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: studentColors.spacing.sm,
    paddingBottom: studentColors.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: studentColors.border,
  },
  dayTitle: { color: studentColors.textSecondary, fontSize: 10, fontWeight: "700" },
  todayBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    color: studentColors.primaryDeep,
    backgroundColor: studentColors.primarySoft,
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
    borderColor: studentColors.border,
    borderRadius: 9,
    backgroundColor: studentColors.surfaceSubtle,
  },
  classTimeMark: {
    minWidth: 48,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    borderRadius: 8,
    backgroundColor: studentColors.primarySoft,
  },
  classTime: { color: studentColors.primaryStrong, fontSize: 8, fontWeight: "700" },
  classCopy: { flex: 1, minWidth: 0, gap: 3 },
  classTitle: { color: studentColors.text, fontSize: 10, fontWeight: "700" },
  classMeta: { color: studentColors.muted, fontSize: 8, lineHeight: 13 },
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
  noClasses: { paddingVertical: 7, color: studentColors.placeholder, fontSize: 9 },
  emptyState: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: studentColors.spacing.sm,
    padding: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: studentColors.borderSubtle,
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  emptyMark: {
    width: 28,
    height: 28,
    overflow: "hidden",
    borderRadius: 8,
    color: "#7774db",
    backgroundColor: studentColors.primarySoft,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 28,
    textAlign: "center",
  },
  emptyText: {
    color: studentColors.muted,
    fontSize: 9,
    lineHeight: 14,
    textAlign: "center",
  },
  footer: { paddingVertical: 6, color: studentColors.muted, fontSize: 9, lineHeight: 14 },
  statusCard: {
    minHeight: 200,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  errorTitle: { color: studentColors.text, fontSize: 16, fontWeight: "700" },
  error: { color: studentColors.danger, fontSize: 10, lineHeight: 16, textAlign: "center" },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: studentColors.spacing.md,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  detailSheet: {
    maxHeight: "90%",
    gap: 9,
    padding: studentColors.spacing.lg,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 14,
    backgroundColor: studentColors.white,
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 3,
  },
  detailHeaderCopy: { flex: 1, minWidth: 0, gap: studentColors.spacing.xs },
  detailTitle: { color: studentColors.text, fontSize: 15, fontWeight: "700" },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 8,
  },
  closeButtonText: { color: studentColors.textSecondary, fontSize: 19 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#eef0f4",
  },
  detailLabel: { color: studentColors.muted, fontSize: 9 },
  detailValue: {
    maxWidth: "65%",
    color: studentColors.textSecondary,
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
    backgroundColor: studentColors.primary,
  },
  joinButtonText: { color: studentColors.white, fontSize: 10, fontWeight: "700" },
});
