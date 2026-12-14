import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  buildStudentResources,
  buildStudentDashboardData,
  filterStudentResources,
  type StudentResource,
  type StudentResourceType,
  type StudentDashboardData,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";
import { studentColors } from "./student-colors";

const resourceTypes = ["PDF notes", "DPPs", "Worksheets", "Study materials"];

export default function StudentPortalNotesDownloads({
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
  const [resourceType, setResourceType] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadResources() {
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
              : "Unable to load your courses and learning resources.",
          );
        }
      }
    }

    void loadResources();
    return () => {
      active = false;
    };
  }, [studentId]);

  const courses = dashboard?.courses ?? [];
  const selectedCourse =
    courses.find(({ course }) => course.id === selectedCourseId) ?? courses[0];
  const selectedBatch =
    selectedCourse?.batches.find((batch) => batch.id === selectedBatchId) ??
    selectedCourse?.batches[0];
  const batchCount =
    dashboard?.courses.reduce((count, item) => count + item.batches.length, 0) ?? 0;
  const hasFilters = Boolean(search.trim() || resourceType);
  const allResources =
    selectedCourse && selectedBatch
      ? buildStudentResources(
          dashboard?.student ?? { admissionNumber: "" },
          selectedCourse.course,
          selectedBatch,
        )
      : [];
  const filteredResources = filterStudentResources(allResources, {
    search,
    type: resourceType as StudentResourceType | "",
    courseId: selectedCourse?.course.id,
    batchId: selectedBatch?.id,
  });

  async function previewResource(resource: StudentResource) {
    try {
      const Print = await import("expo-print");
      await Print.printAsync({ html: resource.printHtml });
    } catch (caught) {
      Alert.alert(
        "Preview unavailable",
        caught instanceof Error ? caught.message : "Unable to open this PDF.",
      );
    }
  }

  async function downloadResource(resource: StudentResource) {
    try {
      const Print = await import("expo-print");
      await Print.printAsync({ html: resource.printHtml });
    } catch (caught) {
      Alert.alert(
        "Download unavailable",
        caught instanceof Error
          ? caught.message
          : "Unable to open the PDF save dialog.",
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
        <StudentPortalNavigation activePage="notes" onNavigate={onNavigate} />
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
        <Text accessibilityRole="header" style={styles.title}>
          Notes &amp; Downloads
        </Text>
        <Text style={styles.description}>
          Published resources for your enrolled courses and batches.
        </Text>
      </View>

      {dashboard ? (
        <>
          <View style={styles.summary}>
            <Text style={styles.summaryEyebrow}>LEARNING RESOURCES</Text>
            <Text style={styles.summaryTitle}>Your course materials</Text>
            <Text style={styles.summaryDetail}>
              Only records linked to your Student enrollments are included.
            </Text>
            <View style={styles.summaryStats}>
              <SummaryStat
                label="Courses"
                value={String(dashboard.courses.length)}
              />
              <SummaryStat label="Batches" value={String(batchCount)} />
              <SummaryStat label="Available files" value={String(allResources.length)} />
            </View>
          </View>

          <TextInput
            accessibilityLabel="Search notes, courses, subjects, chapters, or topics"
            onChangeText={setSearch}
            placeholder="Search notes, subject, chapter, or topic"
            placeholderTextColor={studentColors.placeholder}
            returnKeyType="search"
            style={styles.search}
            value={search}
          />

          <ScrollView
            contentContainerStyle={styles.categoryRow}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            <CategoryChip
              label="All resource types"
              onPress={() => setResourceType("")}
              selected={!resourceType}
            />
            {resourceTypes.map((type) => (
              <CategoryChip
                key={type}
                label={type}
                onPress={() => setResourceType(type)}
                selected={resourceType === type}
              />
            ))}
          </ScrollView>

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Your enrolled courses</Text>
              <Text style={styles.sectionSubtitle}>
                Select a course and batch to view resource availability
              </Text>
            </View>
            <Text style={styles.fileCount}>
              {filteredResources.length} {filteredResources.length === 1 ? "file" : "files"}
            </Text>
          </View>

          {dashboard.courses.length === 0 ? (
            <EmptyState>
              No course or batch enrollments are linked to your Student account yet.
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
            <EmptyState>No enrolled course matches this search.</EmptyState>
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
                  <Text style={styles.courseMeta}>{selectedBatch.name}</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Your batches</Text>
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
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Course resources</Text>
                <Text style={styles.sectionSubtitle}>
                  Organized by Course, Subject, Chapter, and Topic.
                </Text>
                {filteredResources.length ? (
                  <>
                    <View style={styles.resourceList}>
                      {filteredResources.map((resource) => (
                        <View key={resource.id} style={styles.resourceCard}>
                        <View style={styles.resourceCardMain}>
                          <View style={styles.resourceMark}>
                            <Text style={styles.resourceMarkText}>PDF</Text>
                          </View>
                          <View style={styles.resourceCopy}>
                            <Text style={styles.resourceName}>{resource.name}</Text>
                            <Text style={styles.resourceMeta}>
                              {resource.subject} / {resource.chapter} / {resource.topic}
                            </Text>
                            <Text style={styles.resourceMeta}>
                              {resource.format} · {resource.size} · Uploaded {resource.uploadDate}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.resourceActions}>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => void previewResource(resource)}
                            style={styles.resourcePreviewButton}
                          >
                            <Text style={styles.resourcePreviewText}>Preview</Text>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => void downloadResource(resource)}
                            style={styles.resourceDownloadButton}
                          >
                            <Text style={styles.resourceDownloadText}>Download</Text>
                          </Pressable>
                        </View>
                        </View>
                      ))}
                    </View>
                    <Text style={styles.note}>
                      Download opens the system PDF dialog. Choose Save as PDF and select a folder on your device.
                    </Text>
                  </>
                ) : (
                  <EmptyState>
                    {hasFilters
                      ? "No published Student resources are available to match these filters."
                      : "No Student-published notes or downloads are available for this course and batch."}
                  </EmptyState>
                )}
              </View>
            </View>
          ) : null}
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.statusTitle}>Resources unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <ActivityIndicator color={studentColors.primary} />
          <Text style={styles.description}>Loading your learning resources…</Text>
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
  summary: {
    gap: 5,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e2f5",
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  summaryEyebrow: {
    color: studentColors.primary,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  summaryTitle: { color: studentColors.text, fontSize: 14, fontWeight: "700" },
  summaryDetail: { color: studentColors.muted, fontSize: 9, lineHeight: 14 },
  summaryStats: { flexDirection: "row", gap: 7, marginTop: 7 },
  summaryStat: {
    flex: 1,
    minWidth: 0,
    gap: studentColors.spacing.xs,
    padding: studentColors.spacing.sm,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 9,
    backgroundColor: "#fbfcfe",
  },
  summaryStatValue: { color: studentColors.text, fontSize: 12, fontWeight: "700" },
  summaryStatLabel: { color: studentColors.muted, fontSize: 8 },
  search: {
    minHeight: 42,
    paddingHorizontal: studentColors.spacing.md,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 9,
    color: studentColors.text,
    backgroundColor: studentColors.white,
    fontSize: 10,
  },
  categoryRow: { gap: 7, paddingRight: 4 },
  categoryChip: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 18,
    backgroundColor: studentColors.white,
  },
  categoryChipSelected: { borderColor: "#deddff", backgroundColor: "#f0efff" },
  categoryChipText: { color: studentColors.muted, fontSize: 9, fontWeight: "600" },
  categoryChipTextSelected: { color: studentColors.primaryStrong },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: studentColors.spacing.sm,
  },
  sectionTitle: { color: studentColors.text, fontSize: 13, fontWeight: "700" },
  sectionSubtitle: { marginTop: 3, color: studentColors.muted, fontSize: 8, lineHeight: 13 },
  fileCount: { color: studentColors.muted, fontSize: 9 },
  courseList: { gap: studentColors.spacing.sm },
  courseCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 10,
    backgroundColor: studentColors.white,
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
  courseMarkText: { color: studentColors.primaryStrong, fontSize: 13, fontWeight: "700" },
  courseCopy: { flex: 1, minWidth: 0, gap: studentColors.spacing.xs },
  courseName: { color: studentColors.text, fontSize: 11, fontWeight: "700" },
  courseMeta: { color: studentColors.muted, fontSize: 8, lineHeight: 13 },
  batchMeta: { color: studentColors.primary, fontSize: 8, lineHeight: 13 },
  courseArrow: { alignSelf: "center", color: "#8583cc", fontSize: 19 },
  detailPanel: {
    gap: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  detailHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  detailMark: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#eeedff",
  },
  detailMarkText: { color: studentColors.primaryStrong, fontSize: 16, fontWeight: "700" },
  detailTitleCopy: { flex: 1, minWidth: 0, gap: 3 },
  detailTitle: { color: studentColors.text, fontSize: 15, fontWeight: "700" },
  detailSection: { gap: studentColors.spacing.sm },
  detailSectionTitle: { color: studentColors.text, fontSize: 12, fontWeight: "700" },
  batchChipRow: { gap: 7, paddingRight: 4 },
  batchChip: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 8,
    backgroundColor: studentColors.white,
  },
  batchChipSelected: { borderColor: "#deddff", backgroundColor: "#f0efff" },
  batchChipName: { color: studentColors.muted, fontSize: 9, fontWeight: "600" },
  batchChipNameSelected: { color: studentColors.primaryStrong },
  resourceList: { gap: studentColors.spacing.sm },
  resourceCard: {
    gap: 9,
    padding: 11,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  resourceCardMain: { flexDirection: "row", alignItems: "center", gap: 9 },
  resourceMark: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: "#eeedff",
  },
  resourceMarkText: { color: studentColors.primaryStrong, fontSize: 8, fontWeight: "800" },
  resourceCopy: { flex: 1, minWidth: 0, gap: 3 },
  resourceName: { color: studentColors.text, fontSize: 10, fontWeight: "700" },
  resourceMeta: { color: studentColors.muted, fontSize: 8, lineHeight: 12 },
  resourceActions: { flexDirection: "row", justifyContent: "flex-end", gap: 7 },
  resourcePreviewButton: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#dedff4",
    borderRadius: 8,
    backgroundColor: "#f7f6ff",
  },
  resourcePreviewText: { color: studentColors.primaryStrong, fontSize: 9, fontWeight: "700" },
  resourceDownloadButton: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#5554b5",
  },
  resourceDownloadText: { color: studentColors.white, fontSize: 9, fontWeight: "700" },
  emptyState: {
    minHeight: 108,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    padding: studentColors.spacing.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: studentColors.borderSubtle,
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  emptyMark: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: studentColors.primarySoft,
  },
  emptyMarkText: { color: "#7774db", fontSize: 16, fontWeight: "700" },
  emptyText: { color: studentColors.muted, fontSize: 9, lineHeight: 14, textAlign: "center" },
  note: { color: studentColors.muted, fontSize: 8, lineHeight: 13 },
  statusCard: {
    minHeight: 140,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 13,
    backgroundColor: studentColors.white,
  },
  statusTitle: { color: studentColors.text, fontSize: 14, fontWeight: "700" },
  error: { color: "#a83232", fontSize: 10, lineHeight: 15, textAlign: "center" },
});
