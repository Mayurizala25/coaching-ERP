import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  buildStudentDashboardData,
  filterStudentCourses,
  type StudentDashboardData,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";

type ContentTab = "modules" | "resources";

function displayValue(value: string) {
  return value.trim() || "Not provided";
}

export default function StudentPortalCourses({
  studentId,
  onBack,
  onLogout,
  onOpenProfile,
  onNavigate,
}: {
  studentId: string;
  onBack: () => void;
  onLogout: () => void;
  onOpenProfile: () => void;
  onNavigate: (page: StudentPortalPage) => void;
}) {
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [contentTab, setContentTab] = useState<ContentTab>("modules");

  useEffect(() => {
    let active = true;

    async function loadCourses() {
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
              : "Unable to load your enrolled courses.",
          );
        }
      }
    }

    void loadCourses();
    return () => {
      active = false;
    };
  }, [studentId]);

  const categories = dashboard
    ? [...new Set(dashboard.courses.map(({ course }) => course.category))]
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right))
    : [];
  const courses = dashboard
    ? filterStudentCourses(dashboard.courses, { search, category })
    : [];
  const selectedCourse =
    courses.find(({ course }) => course.id === selectedCourseId) ?? courses[0];
  const selectedBatch =
    selectedCourse?.batches.find((batch) => batch.id === selectedBatchId) ??
    selectedCourse?.batches[0];
  const batchCount =
    dashboard?.courses.reduce((total, item) => total + item.batches.length, 0) ?? 0;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="courses" onNavigate={onNavigate} />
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
          onPress={onOpenProfile}
          style={styles.topbarButton}
        >
          <Text style={styles.topbarButtonText}>My Profile</Text>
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
        <Text accessibilityRole="header" style={styles.title}>My Courses</Text>
        <Text style={styles.description}>
          Your enrolled courses, batches, and available learning content.
        </Text>
      </View>

      {dashboard ? (
        <>
          <View style={styles.summary}>
            <View>
              <Text style={styles.summaryEyebrow}>ENROLLMENT SUMMARY</Text>
              <Text style={styles.summaryTitle}>Your learning, in one place</Text>
              <Text style={styles.summaryDetail}>
                Only your enrolled records are included.
              </Text>
            </View>
            <View style={styles.summaryStats}>
              <SummaryStat label="Courses" value={String(dashboard.courses.length)} />
              <SummaryStat label="Batches" value={String(batchCount)} />
              <SummaryStat label="Progress" value="Not tracked" />
            </View>
          </View>

          <TextInput
            accessibilityLabel="Search courses and batches"
            onChangeText={setSearch}
            placeholder="Search course, code, or batch"
            placeholderTextColor="#9aa4b4"
            returnKeyType="search"
            style={styles.search}
            value={search}
          />

          {categories.length > 0 && (
            <ScrollView
              contentContainerStyle={styles.categoryRow}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <CategoryChip
                label="All categories"
                onPress={() => setCategory("")}
                selected={!category}
              />
              {categories.map((item) => (
                <CategoryChip
                  key={item}
                  label={item}
                  onPress={() => setCategory(item)}
                  selected={category === item}
                />
              ))}
            </ScrollView>
          )}

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Enrolled courses</Text>
              <Text style={styles.sectionSubtitle}>
                {courses.length} of {dashboard.courses.length} courses
              </Text>
            </View>
          </View>

          {dashboard.courses.length === 0 ? (
            <EmptyState>
              No course enrollments are linked to your Student account yet.
            </EmptyState>
          ) : courses.length ? (
            <View style={styles.courseList}>
              {courses.map(({ course, batches }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: selectedCourse?.course.id === course.id,
                  }}
                  key={course.id}
                  onPress={() => {
                    setSelectedCourseId(course.id);
                    setSelectedBatchId(batches[0]?.id ?? "");
                  }}
                  style={[
                    styles.courseCard,
                    selectedCourse?.course.id === course.id &&
                      styles.courseCardSelected,
                  ]}
                >
                  <View style={styles.courseMark}>
                    <Text style={styles.courseMarkText}>
                      {course.name.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.courseCopy}>
                    <Text style={styles.courseName}>{course.name}</Text>
                    <Text style={styles.courseMeta}>
                      {course.code || course.category || "Enrolled course"}
                    </Text>
                    <Text style={styles.batchMeta}>
                      {batches.map((batch) => batch.name).join(" · ")}
                    </Text>
                  </View>
                  <Text style={styles.courseArrow}>›</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <EmptyState>
              No courses match these filters. Try another search or category.
            </EmptyState>
          )}

          {selectedCourse && selectedBatch ? (
            <View style={styles.detailPanel}>
              <View style={styles.detailHeading}>
                <View style={styles.detailMark}>
                  <Text style={styles.detailMarkText}>
                    {selectedCourse.course.name.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.detailTitleCopy}>
                  <Text style={styles.eyebrow}>ENROLLED COURSE</Text>
                  <Text accessibilityRole="header" style={styles.detailTitle}>
                    {selectedCourse.course.name}
                  </Text>
                  <Text style={styles.courseMeta}>
                    {selectedCourse.course.code || "Course code not provided"}
                    {selectedCourse.course.category
                      ? ` · ${selectedCourse.course.category}`
                      : ""}
                  </Text>
                </View>
              </View>

              <View style={styles.facts}>
                <DetailFact
                  label="Duration"
                  value={displayValue(selectedCourse.course.duration)}
                />
                <DetailFact
                  label="Batches"
                  value={String(selectedCourse.batches.length)}
                />
                <DetailFact label="Progress" value="Not tracked" />
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>About this course</Text>
                <Text style={styles.descriptionText}>
                  {displayValue(selectedCourse.course.description)}
                </Text>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Your batches</Text>
                <Text style={styles.sectionSubtitle}>
                  Select an enrolled batch to view its content.
                </Text>
                <ScrollView
                  contentContainerStyle={styles.batchChipRow}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                >
                  {selectedCourse.batches.map((batch) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: selectedBatch.id === batch.id }}
                      key={batch.id}
                      onPress={() => setSelectedBatchId(batch.id)}
                      style={[
                        styles.batchChip,
                        selectedBatch.id === batch.id && styles.batchChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.batchChipName,
                          selectedBatch.id === batch.id && styles.batchChipNameSelected,
                        ]}
                      >
                        {batch.name}
                      </Text>
                      <Text style={styles.batchChipCode}>
                        {batch.code || "Batch code not provided"}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.contentSection}>
                <Text style={styles.detailSectionTitle}>Course content</Text>
                <Text style={styles.sectionSubtitle}>
                  Content for {selectedBatch.name}
                </Text>
                <View style={styles.tabs}>
                  {([
                    ["modules", "Modules & lessons"],
                    ["resources", "Learning resources"],
                  ] as const).map(([tab, label]) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: contentTab === tab }}
                      key={tab}
                      onPress={() => setContentTab(tab)}
                      style={[
                        styles.tab,
                        contentTab === tab && styles.tabSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tabText,
                          contentTab === tab && styles.tabTextSelected,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <EmptyState>
                  {contentTab === "modules"
                    ? "Course modules and lessons are not available in the Student learning records yet."
                    : "No Student-accessible learning resources are present for this course and batch in the local records."}
                </EmptyState>
                <Text style={styles.progressNote}>
                  Course progress is not shown because lesson completion data is not available.
                </Text>
              </View>
            </View>
          ) : null}
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.statusTitle}>Courses unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <ActivityIndicator color="#5b5bd6" />
          <Text style={styles.description}>Loading your courses…</Text>
        </View>
      )}
    </ScrollView>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryStat}>
      <Text style={styles.summaryStatValue}>{value}</Text>
      <Text style={styles.summaryStatLabel}>{label}</Text>
    </View>
  );
}

function CategoryChip({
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
      style={[styles.categoryChip, selected && styles.categoryChipSelected]}
    >
      <Text
        style={[
          styles.categoryChipText,
          selected && styles.categoryChipTextSelected,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function DetailFact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

function EmptyState({ children }: { children: string }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyMark}>
        <Text style={styles.emptyMarkText}>···</Text>
      </View>
      <Text style={styles.emptyText}>{children}</Text>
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
  summary: {
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e2f5",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  summaryEyebrow: {
    color: "#5b5bd6",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  summaryTitle: { marginTop: 4, color: "#172033", fontSize: 14, fontWeight: "700" },
  summaryDetail: { marginTop: 3, color: "#748096", fontSize: 9, lineHeight: 14 },
  summaryStats: { flexDirection: "row", gap: 7 },
  summaryStat: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    padding: 8,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#fbfcfe",
  },
  summaryStatValue: { color: "#172033", fontSize: 12, fontWeight: "700" },
  summaryStatLabel: { color: "#748096", fontSize: 8 },
  search: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    color: "#172033",
    backgroundColor: "#fff",
    fontSize: 10,
  },
  categoryRow: { gap: 7, paddingRight: 4 },
  categoryChip: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 18,
    backgroundColor: "#fff",
  },
  categoryChipSelected: { borderColor: "#deddff", backgroundColor: "#f0efff" },
  categoryChipText: { color: "#748096", fontSize: 9, fontWeight: "600" },
  categoryChipTextSelected: { color: "#4b49bf" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between" },
  sectionTitle: { color: "#172033", fontSize: 13, fontWeight: "700" },
  sectionSubtitle: { marginTop: 3, color: "#748096", fontSize: 8, lineHeight: 13 },
  courseList: { gap: 8 },
  courseCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 10,
    backgroundColor: "#fff",
  },
  courseCardSelected: { borderColor: "#b8b6f1", backgroundColor: "#f7f6ff" },
  courseMark: {
    width: 35,
    height: 35,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: "#e9e9ff",
  },
  courseMarkText: { color: "#4b49bf", fontSize: 13, fontWeight: "700" },
  courseCopy: { flex: 1, minWidth: 0, gap: 4 },
  courseName: { color: "#172033", fontSize: 11, fontWeight: "700" },
  courseMeta: { color: "#748096", fontSize: 8, lineHeight: 13 },
  batchMeta: { color: "#5b5bd6", fontSize: 8, lineHeight: 13 },
  courseArrow: { alignSelf: "center", color: "#8583cc", fontSize: 19 },
  detailPanel: {
    gap: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  detailHeading: { flexDirection: "row", alignItems: "center", gap: 11 },
  detailMark: {
    width: 43,
    height: 43,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#e9e9ff",
  },
  detailMarkText: { color: "#4b49bf", fontSize: 16, fontWeight: "700" },
  detailTitleCopy: { flex: 1, minWidth: 0, gap: 3 },
  detailTitle: { color: "#172033", fontSize: 14, fontWeight: "700" },
  facts: { flexDirection: "row", gap: 6 },
  fact: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    padding: 8,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 8,
    backgroundColor: "#f8f9fd",
  },
  factLabel: { color: "#748096", fontSize: 8 },
  factValue: { color: "#172033", fontSize: 9, fontWeight: "700" },
  detailSection: { gap: 7 },
  detailSectionTitle: { color: "#172033", fontSize: 10, fontWeight: "700" },
  descriptionText: { color: "#344054", fontSize: 9, lineHeight: 15 },
  batchChipRow: { gap: 7, paddingRight: 2 },
  batchChip: {
    minWidth: 110,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 9,
    backgroundColor: "#fff",
  },
  batchChipSelected: { borderColor: "#b8b6f1", backgroundColor: "#f7f6ff" },
  batchChipName: { color: "#344054", fontSize: 9, fontWeight: "600" },
  batchChipNameSelected: { color: "#4947a6" },
  batchChipCode: { color: "#748096", fontSize: 7, lineHeight: 11 },
  contentSection: { gap: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#e6eaf0" },
  tabs: {
    flexDirection: "row",
    gap: 4,
    padding: 4,
    borderRadius: 9,
    backgroundColor: "#f1f2f7",
  },
  tab: {
    flex: 1,
    minHeight: 34,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    borderRadius: 7,
  },
  tabSelected: { backgroundColor: "#fff" },
  tabText: { color: "#748096", fontSize: 8, fontWeight: "600", textAlign: "center" },
  tabTextSelected: { color: "#4947a6" },
  progressNote: { color: "#748096", fontSize: 8, lineHeight: 13 },
  emptyState: {
    minHeight: 90,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    padding: 11,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#dce1eb",
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  emptyMark: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#eeeeff",
  },
  emptyMarkText: { color: "#7774db", fontSize: 13, fontWeight: "700" },
  emptyText: { color: "#748096", fontSize: 8, lineHeight: 13, textAlign: "center" },
  statusCard: {
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  statusTitle: { color: "#172033", fontSize: 14, fontWeight: "700" },
  error: { color: "#b42318", fontSize: 9, lineHeight: 14, textAlign: "center" },
});
