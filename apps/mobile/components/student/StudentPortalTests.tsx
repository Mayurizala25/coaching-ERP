import { useEffect, useMemo, useState } from "react";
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
  filterStudentUpcomingExams,
  type StudentDashboardData,
  type StudentDashboardExam,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";

function formatDate(value: string) {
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

export default function StudentPortalTests({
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
  const [courseId, setCourseId] = useState("");
  const [selectedExam, setSelectedExam] = useState<StudentDashboardExam | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    async function loadTests() {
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
              : "Unable to load your scheduled tests.",
          );
        }
      }
    }

    void loadTests();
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
  const exams = useMemo(
    () =>
      dashboard
        ? filterStudentUpcomingExams(
            dashboard.upcomingExams.filter(({ isDemo }) => !isDemo),
            { search, courseId },
          )
        : [],
    [courseId, dashboard, search],
  );

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="tests" onNavigate={onNavigate} />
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
        <Text style={styles.eyebrow}>YOUR SCHEDULED ASSESSMENTS</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Tests &amp; Exams
        </Text>
        <Text style={styles.description}>
          Upcoming scheduled assessments for your enrolled courses. This page is
          read-only; published marks are in Test Results.
        </Text>
      </View>

      {dashboard ? (
        <>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryCount}>{dashboard.upcomingExams.filter(({ isDemo }) => !isDemo).length}</Text>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryTitle}>Recorded upcoming tests</Text>
              <Text style={styles.summaryDescription}>
                Only scheduled assessment records linked to your enrollments.
              </Text>
            </View>
          </View>

          <View style={styles.filters}>
            <TextInput
              accessibilityLabel="Search tests and exams"
              onChangeText={setSearch}
              placeholder="Search assessment or batch"
              placeholderTextColor="#9aa4b4"
              returnKeyType="search"
              style={styles.search}
              value={search}
            />
            <Text style={styles.filterLabel}>Filter by course</Text>
            <ScrollView
              contentContainerStyle={styles.chipList}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <FilterChip
                label="All courses"
                selected={!courseId}
                onPress={() => setCourseId("")}
              />
              {courses.map((course) => (
                <FilterChip
                  key={course.id}
                  label={course.name}
                  selected={courseId === course.id}
                  onPress={() => setCourseId(course.id)}
                />
              ))}
            </ScrollView>
          </View>

          {exams.length ? (
            <View style={styles.list}>
              {exams.map((item) => (
                <Pressable
                  accessibilityLabel={`${item.exam.name || "Scheduled assessment"}, ${formatDate(item.exam.examDate)}. View details`}
                  accessibilityRole="button"
                  key={item.exam.id}
                  onPress={() => setSelectedExam(item)}
                  style={styles.examCard}
                >
                  <View style={styles.dateMark}>
                    <Text style={styles.dateMarkText}>
                      {new Date(`${item.exam.examDate}T12:00:00`).getDate()}
                    </Text>
                    <Text style={styles.dateMarkMonth}>
                      {new Intl.DateTimeFormat("en-IN", { month: "short" }).format(
                        new Date(`${item.exam.examDate}T12:00:00`),
                      )}
                    </Text>
                  </View>
                  <View style={styles.examCopy}>
                    <Text style={styles.examTitle}>
                      {item.exam.name || "Scheduled assessment"}
                    </Text>
                    <Text style={styles.examMeta}>
                      {item.courseName} · {item.batchName}
                    </Text>
                    <Text style={styles.examMeta}>
                      {formatDate(item.exam.examDate)} · {formatTime(item.exam.startTime)}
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
                {dashboard.upcomingExams.every(({ isDemo }) => isDemo)
                  ? "No upcoming scheduled tests are recorded for your enrolled courses."
                  : search.trim() || courseId
                    ? "No scheduled tests match your search or course filter."
                    : "No upcoming scheduled tests are recorded for your enrolled courses."}
              </Text>
            </View>
          )}
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.errorTitle}>Tests &amp; Exams unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <Text style={styles.description}>Loading your scheduled tests…</Text>
        </View>
      )}

      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedExam(null)}
        transparent
        visible={selectedExam !== null}
      >
        {selectedExam ? (
          <View style={styles.modalOverlay}>
            <View
              accessibilityLabel="Scheduled test details"
              accessibilityRole="summary"
              style={styles.detailSheet}
            >
              <View style={styles.detailHeader}>
                <View style={styles.detailHeaderCopy}>
                  <Text style={styles.eyebrow}>SCHEDULED ASSESSMENT</Text>
                  <Text accessibilityRole="header" style={styles.detailTitle}>
                    {selectedExam.exam.name || "Scheduled assessment"}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Close test details"
                  accessibilityRole="button"
                  onPress={() => setSelectedExam(null)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>×</Text>
                </Pressable>
              </View>
              <Detail label="Date" value={formatDate(selectedExam.exam.examDate)} />
              <Detail label="Time" value={formatTime(selectedExam.exam.startTime)} />
              <Detail label="Course" value={selectedExam.courseName} />
              <Detail label="Batch" value={selectedExam.batchName} />
              <Text style={styles.footer}>
                Assessment details are read-only. Test attempts and marks are not
                available on this page.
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
  summaryDescription: { color: "#748096", fontSize: 9 },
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
  list: { gap: 8 },
  examCard: {
    minHeight: 79,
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
  examCopy: { flex: 1, gap: 4 },
  examTitle: { color: "#172033", fontSize: 11, fontWeight: "700" },
  examMeta: { color: "#748096", fontSize: 9, lineHeight: 14 },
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
