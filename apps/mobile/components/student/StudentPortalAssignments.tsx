import { useEffect, useMemo, useState } from "react";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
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
  filterStudentAssignments,
  type StudentDashboardData,
  type StudentDashboardAssignment,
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

function formatDate(value: string) {
  if (!value) return "Any due date";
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

export default function StudentPortalAssignments({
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
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [courseName, setCourseName] = useState("");
  const [batchName, setBatchName] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedAssignment, setSelectedAssignment] =
    useState<StudentDashboardAssignment | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAssignments() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const result = buildStudentDashboardData(service, studentId);
        if (active) setDashboard(result);
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unable to load your assignments.",
          );
        }
      }
    }

    void loadAssignments();
    return () => {
      active = false;
    };
  }, [studentId]);

  const assignments =
    dashboard?.assignments.filter(({ isDemo }) => !isDemo) ?? [];
  const courses = useMemo(
    () =>
      dashboard
        ? Array.from(
            new Set(dashboard.courses.map(({ course }) => course.name)),
          ).sort((left, right) => left.localeCompare(right))
        : [],
    [dashboard],
  );
  const batches = useMemo(
    () =>
      dashboard
        ? Array.from(
            new Set(
              dashboard.courses
                .filter(({ course }) => !courseName || course.name === courseName)
                .flatMap(({ batches: enrolledBatches }) =>
                  enrolledBatches.map(({ name }) => name),
                ),
            ),
          ).sort((left, right) => left.localeCompare(right))
        : [],
    [courseName, dashboard],
  );
  const filteredAssignments = useMemo(
    () =>
      filterStudentAssignments(assignments, {
        search,
        courseName,
        batchName,
        dueDate,
      }),
    [assignments, batchName, courseName, dueDate, search],
  );

  function handleDateChange(event: DateTimePickerEvent, value?: Date) {
    setShowDatePicker(false);
    if (event.type === "set" && value) setDueDate(dateKey(value));
  }

  function clearFilters() {
    setSearch("");
    setCourseName("");
    setBatchName("");
    setDueDate("");
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="assignments" onNavigate={onNavigate} />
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
        <Text style={styles.eyebrow}>YOUR ASSIGNMENTS</Text>
        <Text accessibilityRole="header" style={styles.title}>Assignments</Text>
        <Text style={styles.description}>
          Review recorded coursework for your enrolled courses. Submission and
          grading actions are not available here.
        </Text>
      </View>

      {dashboard ? (
        <>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryCount}>{assignments.length}</Text>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryTitle}>Recorded assignments</Text>
              <Text style={styles.summaryDescription}>
                Dashboard samples are excluded from this read-only page.
              </Text>
            </View>
          </View>

          <View style={styles.filters}>
            <TextInput
              accessibilityLabel="Search assignments"
              onChangeText={setSearch}
              placeholder="Search title, course, or batch"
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
                selected={!courseName}
                onPress={() => {
                  setCourseName("");
                  setBatchName("");
                }}
              />
              {courses.map((name) => (
                <FilterChip
                  key={name}
                  label={name}
                  selected={courseName === name}
                  onPress={() => {
                    setCourseName(name);
                    setBatchName("");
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
                selected={!batchName}
                onPress={() => setBatchName("")}
              />
              {batches.map((name) => (
                <FilterChip
                  key={name}
                  label={name}
                  selected={batchName === name}
                  onPress={() => setBatchName(name)}
                />
              ))}
            </ScrollView>
            <View style={styles.filterActions}>
              <Pressable
                accessibilityLabel="Filter by due date"
                accessibilityRole="button"
                onPress={() => setShowDatePicker(true)}
                style={styles.dateButton}
              >
                <Text style={styles.dateButtonLabel}>Due date</Text>
                <Text style={styles.dateButtonValue}>{formatDate(dueDate)}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={clearFilters}
                style={styles.clearButton}
              >
                <Text style={styles.clearButtonText}>Clear filters</Text>
              </Pressable>
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.resultCount}>
              {filteredAssignments.length} of {assignments.length} assignments
            </Text>
          </View>

          {assignments.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyMark}>···</Text>
              <Text style={styles.emptyText}>
                No Student assignment records are available for your enrolled courses.
              </Text>
            </View>
          ) : filteredAssignments.length ? (
            <View style={styles.list}>
              {filteredAssignments.map((assignment) => (
                <Pressable
                  accessibilityLabel={`${assignment.title}, ${assignment.courseName}, due ${formatDate(assignment.dueDate)}. View details`}
                  accessibilityRole="button"
                  key={assignment.id}
                  onPress={() => setSelectedAssignment(assignment)}
                  style={styles.assignmentCard}
                >
                  <View style={styles.cardIcon}>
                    <Text style={styles.cardIconText}>A</Text>
                  </View>
                  <View style={styles.assignmentCopy}>
                    <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                    <Text style={styles.assignmentMeta}>
                      {assignment.courseName} · {assignment.batchName}
                    </Text>
                    <Text style={styles.assignmentMeta}>
                      Due {formatDate(assignment.dueDate)}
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
                No assignments match these filters. Try changing or clearing the filters.
              </Text>
            </View>
          )}
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.errorTitle}>Assignments unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <Text style={styles.description}>Loading your assignments…</Text>
        </View>
      )}

      {showDatePicker ? (
        <DateTimePicker
          display="default"
          mode="date"
          onChange={handleDateChange}
          value={dueDate ? new Date(`${dueDate}T12:00:00`) : new Date()}
        />
      ) : null}

      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedAssignment(null)}
        transparent
        visible={selectedAssignment !== null}
      >
        {selectedAssignment ? (
          <View style={styles.modalOverlay}>
            <View
              accessibilityLabel="Assignment details"
              accessibilityRole="summary"
              style={styles.detailSheet}
            >
              <View style={styles.detailHeader}>
                <View style={styles.detailHeaderCopy}>
                  <Text style={styles.eyebrow}>ASSIGNMENT DETAILS</Text>
                  <Text accessibilityRole="header" style={styles.detailTitle}>
                    {selectedAssignment.title}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Close assignment details"
                  accessibilityRole="button"
                  onPress={() => setSelectedAssignment(null)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>×</Text>
                </Pressable>
              </View>
              <Detail label="Due date" value={formatDate(selectedAssignment.dueDate)} />
              <Detail label="Course" value={selectedAssignment.courseName} />
              <Detail label="Batch" value={selectedAssignment.batchName} />
              <Text style={styles.footer}>
                Uploads, submissions, and grading are not enabled in this Student view.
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
  filterActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  dateButton: {
    minHeight: 42,
    flex: 1,
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
  },
  dateButtonLabel: { color: "#748096", fontSize: 8 },
  dateButtonValue: { color: "#172033", fontSize: 10, fontWeight: "600" },
  clearButton: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
  },
  clearButtonText: { color: "#4b49bf", fontSize: 9, fontWeight: "700" },
  resultCount: { color: "#748096", fontSize: 9 },
  list: { gap: 8 },
  assignmentCard: {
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
  cardIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#f0efff",
  },
  cardIconText: { color: "#4b49bf", fontSize: 15, fontWeight: "700" },
  assignmentCopy: { flex: 1, gap: 4 },
  assignmentTitle: { color: "#172033", fontSize: 11, fontWeight: "700" },
  assignmentMeta: { color: "#748096", fontSize: 9, lineHeight: 14 },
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
  footer: { color: "#748096", fontSize: 9, lineHeight: 14 },
});
