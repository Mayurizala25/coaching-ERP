import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  buildStudentResults,
  type StudentTestResult,
} from "@coaching-erp/shared";
import StudentPortalNavigation, {
  type StudentPortalPage,
} from "./StudentPortalNavigation";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

export default function StudentPortalResults({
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
  const [results, setResults] = useState<StudentTestResult[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadResults() {
      try {
        const mobileData = await import("../../lib/admin-data");
        const service = mobileData.createMobileAdminDataService();
        const result = buildStudentResults(service, studentId);
        if (active) setResults(result);
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error ? caught.message : "Unable to load your test results.",
          );
        }
      }
    }
    void loadResults();
    return () => {
      active = false;
    };
  }, [studentId]);

  const average = results?.length
    ? results.reduce((sum, result) => sum + result.percentage, 0) / results.length
    : null;
  const latest = results?.at(-1);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topbar}>
        <StudentPortalNavigation activePage="results" onNavigate={onNavigate} />
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.topbarButton}>
          <Text style={styles.topbarButtonText}>‹  Dashboard</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onLogout} style={styles.topbarButton}>
          <Text style={styles.topbarButtonText}>Sign out</Text>
        </Pressable>
      </View>

      <View style={styles.heading}>
        <Text style={styles.eyebrow}>YOUR LEARNING</Text>
        <Text accessibilityRole="header" style={styles.title}>Test Results</Text>
        <Text style={styles.description}>
          Review published marks and track your test performance.
        </Text>
      </View>

      {results ? results.length ? (
        <>
          <View style={styles.summary}>
            <Text style={styles.summaryEyebrow}>TEST PERFORMANCE</Text>
            <Text style={styles.summaryTitle}>Your results overview</Text>
            <Text style={styles.summaryDetail}>
              Published assessments from courses and batches linked to your enrollment.
            </Text>
            <View style={styles.summaryStats}>
              <SummaryStat label="Tests" value={String(results.length)} />
              <SummaryStat label="Average score" value={`${average?.toFixed(1)}%`} />
              <SummaryStat label="Latest score" value={`${latest?.totalMarks}/${latest?.maxMarks}`} />
            </View>
          </View>

          {results.some(({ isDemo }) => isDemo) ? (
            <Text accessibilityRole="alert" style={styles.demoNotice}>
              Demo results for STU-DEMO-001 · Fictional sample marks, shown for demonstration only.
            </Text>
          ) : null}

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Performance history</Text>
            <Text style={styles.panelSubtitle}>Overall percentage by test</Text>
            <View style={styles.chart}>
              {results.map((result) => (
                <View key={result.id} style={styles.chartRow}>
                  <Text style={styles.chartDate}>{formatDate(result.date)}</Text>
                  <View
                    accessibilityLabel={`${result.name}: ${result.percentage}%`}
                    accessibilityRole="progressbar"
                    accessibilityValue={{ min: 0, max: 100, now: result.percentage }}
                    style={styles.chartTrack}
                  >
                    <View style={[styles.chartFill, { width: `${result.percentage}%` }]} />
                  </View>
                  <Text style={styles.chartPercent}>{result.percentage}%</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.panel}>
            <View style={styles.historyHeading}>
              <View>
                <Text style={styles.panelTitle}>Test history</Text>
                <Text style={styles.panelSubtitle}>Marks and total scores</Text>
              </View>
              <Text style={styles.count}>{results.length}</Text>
            </View>
            {results.slice().reverse().map((result) => (
              <View key={result.id} style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <View style={styles.resultTitleCopy}>
                    <Text style={styles.resultCourse}>{result.courseName} · {result.batchName}</Text>
                    <Text style={styles.resultTitle}>{result.name}</Text>
                    <Text style={styles.resultDate}>{formatDate(result.date)}</Text>
                  </View>
                  <View style={styles.score}>
                    <Text style={styles.scoreValue}>{result.totalMarks}<Text style={styles.scoreMax}>/{result.maxMarks}</Text></Text>
                    <Text style={styles.scorePercent}>{result.percentage}%</Text>
                  </View>
                </View>
                <View style={styles.subjectList}>
                  {result.subjects.map((subject) => (
                    <View key={subject.subject} style={styles.subjectRow}>
                      <Text style={styles.subjectName}>{subject.subject}</Text>
                      <Text style={styles.subjectScore}>{subject.marks}/{subject.maxMarks}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.published}>
                  {result.isDemo ? "Published · Demo" : "Published"}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Your test results</Text>
          <Text style={styles.panelSubtitle}>Published marks from enrolled courses</Text>
          <EmptyState>No published test results are available for your enrolled courses yet.</EmptyState>
        </View>
      ) : error ? (
        <View accessibilityRole="alert" style={styles.statusCard}>
          <Text style={styles.panelTitle}>Results unavailable</Text>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <View accessibilityRole="progressbar" style={styles.statusCard}>
          <ActivityIndicator color="#5b5bd6" />
          <Text style={styles.description}>Loading your test results…</Text>
        </View>
      )}
      <Text style={styles.footer}>
        Results appear here only after they are published for your Student account.
      </Text>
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

function EmptyState({ children }: { children: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyMark}>···</Text>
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
  eyebrow: { color: "#5b5bd6", fontSize: 9, fontWeight: "700", letterSpacing: 0.8 },
  title: { color: "#172033", fontSize: 25, fontWeight: "700" },
  description: { color: "#748096", fontSize: 11, lineHeight: 17 },
  summary: {
    gap: 5,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e2f5",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  summaryEyebrow: { color: "#5b5bd6", fontSize: 8, fontWeight: "700", letterSpacing: 0.7 },
  summaryTitle: { color: "#172033", fontSize: 14, fontWeight: "700" },
  summaryDetail: { color: "#748096", fontSize: 9, lineHeight: 14 },
  summaryStats: { flexDirection: "row", gap: 7, marginTop: 7 },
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
  demoNotice: {
    padding: 11,
    borderWidth: 1,
    borderColor: "#e2e2f5",
    borderRadius: 9,
    color: "#4b49bf",
    backgroundColor: "#f7f6ff",
    fontSize: 9,
    lineHeight: 15,
  },
  panel: {
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  panelTitle: { color: "#172033", fontSize: 13, fontWeight: "700" },
  panelSubtitle: { color: "#748096", fontSize: 8, lineHeight: 13 },
  chart: { gap: 13, marginTop: 4 },
  chartRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  chartDate: { width: 72, color: "#748096", fontSize: 8 },
  chartTrack: {
    height: 10,
    flex: 1,
    overflow: "hidden",
    borderRadius: 8,
    backgroundColor: "#eeeeff",
  },
  chartFill: { height: "100%", borderRadius: 8, backgroundColor: "#5b5bd6" },
  chartPercent: { width: 39, color: "#172033", fontSize: 8, fontWeight: "700", textAlign: "right" },
  historyHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  count: { color: "#5b5bd6", fontSize: 10, fontWeight: "700" },
  resultCard: {
    gap: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  resultHeader: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  resultTitleCopy: { flex: 1, minWidth: 0, gap: 4 },
  resultCourse: { color: "#5b5bd6", fontSize: 8, fontWeight: "700" },
  resultTitle: { color: "#172033", fontSize: 10, fontWeight: "700" },
  resultDate: { color: "#748096", fontSize: 8 },
  score: { alignItems: "flex-end", gap: 3 },
  scoreValue: { color: "#172033", fontSize: 16, fontWeight: "700" },
  scoreMax: { color: "#748096", fontSize: 9, fontWeight: "500" },
  scorePercent: { color: "#4b49bf", fontSize: 10, fontWeight: "700" },
  subjectList: { gap: 6 },
  subjectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 8,
    borderRadius: 7,
    backgroundColor: "#fff",
  },
  subjectName: { color: "#344054", fontSize: 9 },
  subjectScore: { color: "#172033", fontSize: 9, fontWeight: "700" },
  published: {
    alignSelf: "flex-start",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    color: "#4b49bf",
    backgroundColor: "#eeedff",
    fontSize: 8,
    fontWeight: "700",
  },
  emptyState: {
    minHeight: 108,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    padding: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#dce1eb",
    borderRadius: 10,
    backgroundColor: "#fbfcfe",
  },
  emptyMark: { color: "#7774db", fontSize: 16, fontWeight: "700" },
  emptyText: { color: "#748096", fontSize: 9, lineHeight: 14, textAlign: "center" },
  statusCard: {
    minHeight: 140,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e6eaf0",
    borderRadius: 13,
    backgroundColor: "#fff",
  },
  error: { color: "#a83232", fontSize: 10, lineHeight: 15, textAlign: "center" },
  footer: { paddingVertical: 8, color: "#748096", fontSize: 8, lineHeight: 13 },
});
