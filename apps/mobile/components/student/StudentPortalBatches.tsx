import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  buildStudentProfileData,
  type StudentProfileData,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";
import { studentColors } from "./student-colors";

function formatDate(value: string) {
  if (!value) return "Not provided";
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
}

export default function StudentPortalBatches({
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
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadBatches() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const result = buildStudentProfileData(service, studentId);
        if (active) setProfile(result);
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unable to load your enrolled batches.",
          );
        }
      }
    }

    void loadBatches();
    return () => {
      active = false;
    };
  }, [studentId]);

  const courses = useMemo(
    () =>
      profile
        ? Array.from(
            new Map(
              profile.enrollments.map(({ course }) => [course.id, course]),
            ).values(),
          )
        : [],
    [profile],
  );
  const filteredEnrollments = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return (
      profile?.enrollments.filter(({ batch, course }) => {
        const matchesCourse = !courseId || course.id === courseId;
        const matchesSearch = [batch.name, batch.code, course.name, course.code]
          .join(" ")
          .toLocaleLowerCase()
          .includes(query);
        return matchesCourse && matchesSearch;
      }) ?? []
    );
  }, [courseId, profile, search]);
  const selectedEnrollment =
    filteredEnrollments.find(({ batch }) => batch.id === selectedId) ??
    filteredEnrollments[0] ??
    null;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="batches" onNavigate={onNavigate} />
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
        <Text style={styles.eyebrow}>YOUR ENROLLMENTS</Text>
        <Text accessibilityRole="header" style={styles.title}>
          My Batches
        </Text>
        <Text style={styles.description}>
          Read-only details for batches linked to your Student account.
        </Text>
      </View>

      {profile ? (
        <>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryCount}>{profile.enrollments.length}</Text>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryTitle}>Enrolled batches</Text>
              <Text style={styles.summaryDescription}>
                Count reflects your recorded enrollments only.
              </Text>
            </View>
          </View>

          <View style={styles.filters}>
            <TextInput
              accessibilityLabel="Search enrolled batches"
              onChangeText={setSearch}
              placeholder="Search course or batch"
              placeholderTextColor={studentColors.placeholder}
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

          {selectedEnrollment ? (
            <View style={styles.workspace}>
              <View style={styles.panel}>
                <Text style={styles.panelTitle}>
                  Your batches ({filteredEnrollments.length})
                </Text>
                {filteredEnrollments.map(({ batch, course }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: selectedEnrollment.batch.id === batch.id }}
                    key={batch.id}
                    onPress={() => setSelectedId(batch.id)}
                    style={[
                      styles.batchCard,
                      selectedEnrollment.batch.id === batch.id &&
                        styles.batchCardSelected,
                    ]}
                  >
                    <View style={styles.batchIcon}>
                      <Text style={styles.batchIconText}>
                        {course.name.slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.batchCopy}>
                      <Text style={styles.batchName}>{batch.name}</Text>
                      <Text style={styles.batchMeta}>{course.name}</Text>
                      <Text style={styles.batchCode}>
                        {batch.code || "Batch code not provided"}
                      </Text>
                    </View>
                    <Text style={styles.cardArrow}>›</Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.panel}>
                <Text style={styles.eyebrow}>ENROLLMENT DETAILS</Text>
                <Text accessibilityRole="header" style={styles.detailTitle}>
                  {selectedEnrollment.batch.name}
                </Text>
                <Detail label="Course" value={selectedEnrollment.course.name} />
                <Detail
                  label="Course code"
                  value={selectedEnrollment.course.code || "Not provided"}
                />
                <Detail
                  label="Batch code"
                  value={selectedEnrollment.batch.code || "Not provided"}
                />
                <Detail
                  label="Start date"
                  value={formatDate(selectedEnrollment.batch.startDate)}
                />
                <Detail
                  label="End date"
                  value={formatDate(selectedEnrollment.batch.endDate)}
                />
                <Text style={styles.footer}>
                  No batch roster or other Students&apos; information is shown.
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyMark}>···</Text>
              <Text style={styles.emptyText}>
                {profile.enrollments.length === 0
                  ? "No batch enrollments are linked to your Student account yet."
                  : "No enrolled batches match your search or course filter."}
              </Text>
            </View>
          )}
        </>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.errorTitle}>My Batches unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <Text style={styles.description}>Loading your batches…</Text>
        </View>
      )}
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
    padding: studentColors.spacing.lg,
    paddingBottom: 30,
    backgroundColor: studentColors.background,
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
  summaryCard: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 14,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 12,
    backgroundColor: studentColors.white,
  },
  summaryCount: { color: studentColors.primaryStrong, fontSize: 27, fontWeight: "700" },
  summaryCopy: { flex: 1, gap: studentColors.spacing.xs },
  summaryTitle: { color: studentColors.text, fontSize: 12, fontWeight: "700" },
  summaryDescription: { color: studentColors.muted, fontSize: 9 },
  filters: {
    gap: 9,
    padding: studentColors.spacing.md,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 12,
    backgroundColor: studentColors.white,
  },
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
  filterLabel: { color: studentColors.muted, fontSize: 9, fontWeight: "700" },
  chipList: { gap: 7 },
  chip: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 9,
    backgroundColor: studentColors.white,
  },
  chipSelected: { borderColor: "#b8b6f1", backgroundColor: "#f0efff" },
  chipText: { color: "#667085", fontSize: 9, fontWeight: "600" },
  chipTextSelected: { color: studentColors.primaryDeep },
  workspace: { gap: 10 },
  panel: {
    gap: 10,
    padding: 13,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 12,
    backgroundColor: studentColors.white,
  },
  panelTitle: { color: studentColors.text, fontSize: 11, fontWeight: "700" },
  batchCard: {
    minHeight: 69,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 10,
    backgroundColor: studentColors.white,
  },
  batchCardSelected: { borderColor: "#b8b6f1", backgroundColor: "#f7f6ff" },
  batchIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: "#e9e9ff",
  },
  batchIconText: { color: studentColors.primaryStrong, fontSize: 13, fontWeight: "700" },
  batchCopy: { flex: 1, gap: 3 },
  batchName: { color: studentColors.text, fontSize: 11, fontWeight: "700" },
  batchMeta: { color: studentColors.muted, fontSize: 9 },
  batchCode: { color: studentColors.primary, fontSize: 8, fontWeight: "600" },
  cardArrow: { color: "#8583cc", fontSize: 18 },
  detailTitle: { color: studentColors.text, fontSize: 17, fontWeight: "700" },
  detailRow: {
    minHeight: 37,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#eef0f4",
  },
  detailLabel: { color: studentColors.muted, fontSize: 9 },
  detailValue: {
    flex: 1,
    color: studentColors.text,
    fontSize: 9,
    fontWeight: "600",
    textAlign: "right",
  },
  footer: { color: studentColors.muted, fontSize: 9, lineHeight: 14 },
  emptyState: {
    alignItems: "center",
    gap: studentColors.spacing.sm,
    padding: studentColors.spacing.xl,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 12,
    backgroundColor: studentColors.white,
  },
  emptyMark: { color: "#8a88d8", fontSize: 24, fontWeight: "700" },
  emptyText: { color: studentColors.muted, fontSize: 10, lineHeight: 16, textAlign: "center" },
  statusCard: {
    alignItems: "center",
    gap: 9,
    padding: 20,
    borderWidth: 1,
    borderColor: studentColors.border,
    borderRadius: 12,
    backgroundColor: studentColors.white,
  },
  errorTitle: { color: studentColors.text, fontSize: 14, fontWeight: "700" },
  error: { color: studentColors.danger, fontSize: 10, lineHeight: 16, textAlign: "center" },
});
