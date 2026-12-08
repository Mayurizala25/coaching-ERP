import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AdminDataError,
  type AdminDataService,
  type ExamRecord,
  type ExamResultRecord,
  type ExamTypeRecord,
  type StudentRecord,
} from "@coaching-erp/shared";

type Palette = {
  surface: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  primary: string;
  successText: string;
  dangerText: string;
};

export default function AdminResultsManagement({
  service,
  palette,
}: {
  service: AdminDataService;
  palette: Palette;
}) {
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [examTypes, setExamTypes] = useState<ExamTypeRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [eligibleStudents, setEligibleStudents] = useState<StudentRecord[]>([]);
  const [records, setRecords] = useState<ExamResultRecord[]>([]);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  function reload(preferredExamId?: string) {
    try {
      const allExams = service.exams.list();
      const batches = service.batches.list();
      const types = service.examTypes.list();
      const supportedExams = allExams.filter((exam) => {
        const batch = batches.find(({ id }) => id === exam.batchId);
        return Boolean(
          batch &&
            exam.totalMarks > 0 &&
            (!exam.courseId || exam.courseId === batch.courseId),
        );
      });
      const nextExamId =
        (preferredExamId &&
        supportedExams.some(({ id }) => id === preferredExamId)
          ? preferredExamId
          : supportedExams[0]?.id) ?? "";
      setExams(supportedExams);
      setExamTypes(types);
      setStudents(service.students.list());
      setRecords(service.examResults.list());
      setSelectedExamId(nextExamId);
      setEligibleStudents(
        nextExamId
          ? service.examResults.listEligibleStudents(nextExamId)
          : [],
      );
      setError("");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to load Exam results.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    reload();
  }, []);

  useEffect(() => {
    const examRecords = records.filter(({ examId }) => examId === selectedExamId);
    setMarks(
      Object.fromEntries(
        examRecords.map(({ studentId, marksObtained }) => [
          studentId,
          String(marksObtained),
        ]),
      ),
    );
  }, [records, selectedExamId]);

  const selectedExam = exams.find(({ id }) => id === selectedExamId);
  const examLabel = (exam: ExamRecord) =>
    exam.name ||
    examTypes.find(({ id }) => id === exam.examTypeId)?.name ||
    "Exam";

  function selectExam(examId: string) {
    setSelectedExamId(examId);
    try {
      setEligibleStudents(service.examResults.listEligibleStudents(examId));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load Students.");
    }
  }

  function saveDraft(studentId: string) {
    const enteredMarks = marks[studentId];
    if (!selectedExamId || enteredMarks === undefined || !enteredMarks.trim()) {
      setError("Enter marks before saving the draft.");
      return;
    }
    try {
      service.examResults.saveDraft({
        examId: selectedExamId,
        studentId,
        marksObtained: Number(enteredMarks),
      });
      setNotice("Draft marks saved.");
      setError("");
      reload(selectedExamId);
    } catch (caught) {
      setError(
        caught instanceof AdminDataError || caught instanceof Error
          ? caught.message
          : "Unable to save draft marks.",
      );
    }
  }

  function publish(record: ExamResultRecord) {
    const student = students.find(({ id }) => id === record.studentId);
    Alert.alert(
      "Publish result?",
      `Publish marks for ${student?.displayName ?? "this Student"}? Published marks cannot be changed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Publish",
          onPress: () => {
            try {
              service.examResults.publish(record.id);
              setNotice("Result published to the Student's portal.");
              setError("");
              reload(selectedExamId);
            } catch (caught) {
              setError(
                caught instanceof Error ? caught.message : "Unable to publish result.",
              );
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.page}>
      <Text style={[styles.description, { color: palette.textMuted }]}>
        Select an existing Exam to enter and publish marks for its active, enrolled Students.
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.message, { color: palette.dangerText }]}>
          {error}
        </Text>
      ) : null}
      {notice ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: palette.successText }]}>
          {notice}
        </Text>
      ) : null}
      {exams.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.examChoices}
        >
          {exams.map((exam) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: selectedExamId === exam.id }}
              key={exam.id}
              onPress={() => selectExam(exam.id)}
              style={[
                styles.examChoice,
                {
                  backgroundColor:
                    selectedExamId === exam.id ? palette.primary : palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.examChoiceTitle,
                  { color: selectedExamId === exam.id ? "#fff" : palette.text },
                ]}
              >
                {examLabel(exam)}
              </Text>
              <Text
                style={[
                  styles.examChoiceMeta,
                  { color: selectedExamId === exam.id ? "#fff" : palette.textMuted },
                ]}
              >
                {exam.examDate || "Date not set"} · Max {exam.totalMarks}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.empty, { color: palette.textMuted }]}>
            {isLoading
              ? "Loading Exams…"
              : "No eligible Exams. A Batch and positive total marks are required."}
          </Text>
        </View>
      )}
      {selectedExam ? (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {examLabel(selectedExam)} · {selectedExam.totalMarks} maximum marks
          </Text>
          {eligibleStudents.length ? (
            eligibleStudents.map((student) => {
              const record = records.find(
                (item) =>
                  item.examId === selectedExam.id &&
                  item.studentId === student.id,
              );
              const published = record?.status === "published";
              return (
                <View
                  key={student.id}
                  style={[styles.studentRow, { borderColor: palette.border }]}
                >
                  <View style={styles.studentInfo}>
                    <Text style={[styles.studentName, { color: palette.text }]}>
                      {student.displayName}
                    </Text>
                    <Text style={[styles.studentMeta, { color: palette.textMuted }]}>
                      {student.admissionNumber || student.email || "Student"}
                    </Text>
                  </View>
                  <TextInput
                    accessibilityLabel={`Marks for ${student.displayName}`}
                    editable={!published}
                    keyboardType="decimal-pad"
                    maxLength={12}
                    onChangeText={(value) =>
                      setMarks((current) => ({ ...current, [student.id]: value }))
                    }
                    placeholder={`Marks / ${selectedExam.totalMarks}`}
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.markInput,
                      { borderColor: palette.border, color: palette.text },
                    ]}
                    value={marks[student.id] ?? ""}
                  />
                  {published ? (
                    <Text style={[styles.published, { color: palette.successText }]}>
                      Published · {record?.marksObtained}/{selectedExam.totalMarks}
                    </Text>
                  ) : (
                    <View style={styles.actions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => saveDraft(student.id)}
                        style={[styles.actionButton, { backgroundColor: palette.surfaceMuted }]}
                      >
                        <Text style={[styles.actionText, { color: palette.text }]}>
                          Save draft
                        </Text>
                      </Pressable>
                      {record?.status === "draft" ? (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => publish(record)}
                          style={[styles.actionButton, { backgroundColor: palette.primary }]}
                        >
                          <Text style={[styles.actionText, { color: "#fff" }]}>
                            Publish
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  )}
                </View>
              );
            })
          ) : (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              No active Students are enrolled in this Exam’s Batch.
            </Text>
          )}
        </View>
      ) : null}
      <Text style={[styles.footer, { color: palette.textMuted }]}>
        Drafts are Admin-only. Published marks are visible only to the matching Student and cannot be edited.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12 },
  description: { fontSize: 13, lineHeight: 20 },
  message: { fontSize: 13, lineHeight: 19 },
  examChoices: { gap: 9, paddingBottom: 2 },
  examChoice: {
    maxWidth: 250,
    gap: 5,
    padding: 12,
    borderWidth: 1,
    borderRadius: 9,
  },
  examChoiceTitle: { fontSize: 13, fontWeight: "700" },
  examChoiceMeta: { fontSize: 11 },
  card: { gap: 12, padding: 14, borderWidth: 1, borderRadius: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  studentRow: {
    gap: 9,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  studentInfo: { gap: 3 },
  studentName: { fontSize: 14, fontWeight: "600" },
  studentMeta: { fontSize: 11 },
  markInput: {
    minHeight: 42,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 7,
    fontSize: 14,
  },
  actions: { flexDirection: "row", gap: 8 },
  actionButton: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 7,
  },
  actionText: { fontSize: 12, fontWeight: "600" },
  published: { fontSize: 12, fontWeight: "600" },
  empty: { fontSize: 13, lineHeight: 19 },
  footer: { fontSize: 11, lineHeight: 17 },
});
