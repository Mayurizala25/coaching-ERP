"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AdminDataError,
  type BatchRecord,
  type CourseRecord,
  type ExamRecord,
  type ExamResultRecord,
  type ExamTypeRecord,
  type StudentRecord,
} from "@coaching-erp/shared";
import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-results.module.css";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load Exam results.";
}

export default function AdminResults() {
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [examTypes, setExamTypes] = useState<ExamTypeRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [eligibleStudents, setEligibleStudents] = useState<StudentRecord[]>([]);
  const [records, setRecords] = useState<ExamResultRecord[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function loadData(preferredExamId?: string) {
    try {
      const service = createBrowserAdminDataService();
      const nextExams = service.exams.list();
      const nextBatches = service.batches.list();
      const nextCourses = service.courses.list();
      const nextExamTypes = service.examTypes.list();
      const nextStudents = service.students.list();
      const nextRecords = service.examResults.list();
      const supportedExams = nextExams.filter((exam) => {
        const batch = nextBatches.find(({ id }) => id === exam.batchId);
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
      setBatches(nextBatches);
      setCourses(nextCourses);
      setExamTypes(nextExamTypes);
      setStudents(nextStudents);
      setRecords(nextRecords);
      setSelectedExamId(nextExamId);
      setEligibleStudents(
        nextExamId ? service.examResults.listEligibleStudents(nextExamId) : [],
      );
      setError("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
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
  const courseName = (courseId: string) =>
    courses.find(({ id }) => id === courseId)?.name ?? "Academic class";
  const batchName = (batchId: string | null) =>
    batches.find(({ id }) => id === batchId)?.name ?? "No Batch";
  const examName = (exam: ExamRecord) =>
    exam.name ||
    examTypes.find(({ id }) => id === exam.examTypeId)?.name ||
    "Exam";

  function handleExamChange(examId: string) {
    setSelectedExamId(examId);
    try {
      setEligibleStudents(
        examId
          ? createBrowserAdminDataService().examResults.listEligibleStudents(examId)
          : [],
      );
      setError("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  function handleSaveDraft(
    event: FormEvent<HTMLFormElement>,
    studentId: string,
  ) {
    event.preventDefault();
    const enteredMarks = marks[studentId];
    if (!selectedExamId || enteredMarks === undefined || enteredMarks.trim() === "") {
      setError("Enter marks before saving the draft.");
      return;
    }
    try {
      createBrowserAdminDataService().examResults.saveDraft({
        examId: selectedExamId,
        studentId,
        marksObtained: Number(enteredMarks),
      });
      setNotice("Draft marks saved.");
      setError("");
      loadData(selectedExamId);
    } catch (caught) {
      setError(
        caught instanceof AdminDataError || caught instanceof Error
          ? caught.message
          : "Unable to save draft marks.",
      );
    }
  }

  function handlePublish(record: ExamResultRecord) {
    if (!selectedExam) return;
    const student = students.find(({ id }) => id === record.studentId);
    if (
      !window.confirm(
        `Publish ${examName(selectedExam)} for ${student?.displayName ?? "this Student"}? Published marks cannot be changed.`,
      )
    ) {
      return;
    }
    try {
      createBrowserAdminDataService().examResults.publish(record.id);
      setNotice("Result published to the Student's portal.");
      setError("");
      loadData(selectedExamId);
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ACADEMIC</p>
          <h1>Result Management</h1>
          <p>Select an existing Exam to enter and publish marks for its active, enrolled Students.</p>
        </div>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}

      <section className={styles.panel} aria-labelledby="results-exam-heading">
        <div className={styles.panelHeading}>
          <div>
            <h2 id="results-exam-heading">Exam</h2>
            <p>Only Exams with a Batch and positive total marks can receive results.</p>
          </div>
          <label className={styles.examSelect}>
            <span>Select Exam</span>
            <select
              onChange={(event) => handleExamChange(event.target.value)}
              value={selectedExamId}
            >
              {exams.length === 0 && <option value="">No eligible Exams</option>}
              {exams.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {examName(exam)} · {batchName(exam.batchId)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedExam ? (
          <>
            <div className={styles.examMeta}>
              <span>{courseName(selectedExam.courseId)}</span>
              <span>{batchName(selectedExam.batchId)}</span>
              <span>{selectedExam.examDate || "Date not set"}</span>
              <span>Maximum marks: {selectedExam.totalMarks}</span>
            </div>
            {isLoading ? (
              <p className={styles.empty}>Loading eligible Students…</p>
            ) : eligibleStudents.length === 0 ? (
              <p className={styles.empty}>No active Students are enrolled in this Exam’s Batch.</p>
            ) : (
              <div className={styles.studentList}>
                {eligibleStudents.map((student) => {
                  const record = records.find(
                    (item) =>
                      item.examId === selectedExam.id &&
                      item.studentId === student.id,
                  );
                  const published = record?.status === "published";
                  return (
                    <form
                      className={styles.studentRow}
                      key={student.id}
                      onSubmit={(event) => handleSaveDraft(event, student.id)}
                    >
                      <div className={styles.studentCopy}>
                        <strong>{student.displayName}</strong>
                        <span>{student.admissionNumber || student.email || "Student"}</span>
                      </div>
                      <label className={styles.markField}>
                        <span>Marks / {selectedExam.totalMarks}</span>
                        <input
                          disabled={published}
                          max={selectedExam.totalMarks}
                          min={0}
                          onChange={(event) =>
                            setMarks((current) => ({
                              ...current,
                              [student.id]: event.target.value,
                            }))
                          }
                          required
                          step="any"
                          type="number"
                          value={marks[student.id] ?? ""}
                        />
                      </label>
                      {published ? (
                        <span className={styles.published}>Published</span>
                      ) : (
                        <button className={styles.secondaryButton} type="submit">
                          Save draft
                        </button>
                      )}
                      {record?.status === "draft" && (
                        <button
                          className={styles.primaryButton}
                          onClick={() => handlePublish(record)}
                          type="button"
                        >
                          Publish
                        </button>
                      )}
                    </form>
                  );
                })}
              </div>
            )}
          </>
        ) : !isLoading ? (
          <p className={styles.empty}>
            No eligible Exams. Assign a Batch and set positive total marks in the existing Exam record first.
          </p>
        ) : (
          <p className={styles.empty}>Loading Exams…</p>
        )}
      </section>
      <p className={styles.footer}>
        Drafts are Admin-only. Publishing makes marks visible only to the matching Student. Published marks cannot be edited.
      </p>
    </div>
  );
}
