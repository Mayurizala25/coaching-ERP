export interface AssignmentCourse {
  id: string;
  name: string;
  subjects?: string[];
}

export interface AssignmentBatch {
  id: string;
  name: string;
  courseId: string;
}

export interface AssignmentStudent {
  id: string;
  name: string;
  admissionNumber?: string;
  batchIds: string[];
}

export interface TeacherAssignmentScope {
  courses: AssignmentCourse[];
  batches: AssignmentBatch[];
  students: AssignmentStudent[];
}

export interface StudentAssignmentScope {
  courses: AssignmentCourse[];
  batches: AssignmentBatch[];
}

export interface TeacherAssignmentRecord {
  id: string;
  teacherId: string;
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
  subject: string;
  title: string;
  dueDate: string;
  instructions: string;
  attachmentName: string;
  attachmentType: string;
  attachmentSize: number;
  attachment?: Blob;
  published: boolean;
  demo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherAssignmentDraft {
  courseId: string;
  batchId: string;
  subject: string;
  title: string;
  dueDate: string;
  instructions: string;
  attachment?: Blob;
}

export interface StudentAssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  file: Blob;
  submittedAt: string;
  reviewedAt: string;
  reviewNote: string;
}

export interface StudentAssignmentRecord extends TeacherAssignmentRecord {
  submission?: StudentAssignmentSubmission;
}

export interface TeacherAssignmentRepository {
  listAssignments(): Promise<TeacherAssignmentRecord[]>;
  putAssignment(assignment: TeacherAssignmentRecord): Promise<void>;
  listSubmissions(): Promise<StudentAssignmentSubmission[]>;
  putSubmission(submission: StudentAssignmentSubmission): Promise<void>;
}

export const ASSIGNMENT_FILE_MAX_SIZE = 20 * 1024 * 1024;
const ALLOWED_ASSIGNMENT_EXTENSIONS = new Set(["pdf", "doc", "docx"]);

export function assignmentSubjects(course: AssignmentCourse | undefined) {
  const configured = (course?.subjects ?? []).map((value) => value.trim()).filter(Boolean);
  return [...new Set(configured.length ? configured : course ? [course.name] : [])];
}

function cleanDate(value: string) {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const date = new Date(`${trimmed}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === trimmed;
}

function validateFile(file?: Blob) {
  if (!file) return;
  const named = file as Blob & { name?: string };
  const extension = (named.name ?? "").trim().toLocaleLowerCase().split(".").pop() ?? "";
  if (!ALLOWED_ASSIGNMENT_EXTENSIONS.has(extension)) {
    throw new TypeError("Choose a PDF, DOC, or DOCX file.");
  }
  if (!file.size) throw new TypeError("Choose a file that is not empty.");
  if (file.size > ASSIGNMENT_FILE_MAX_SIZE) throw new TypeError("Files must be 20 MB or smaller.");
}

function assertTeacherAssignmentScope(
  teacherId: string,
  scope: TeacherAssignmentScope,
  courseId: string,
  batchId: string,
  subject: string,
) {
  if (!teacherId.trim()) throw new TypeError("A signed-in Teacher is required.");
  const course = scope.courses.find((item) => item.id === courseId);
  const batch = scope.batches.find((item) => item.id === batchId);
  if (!course || !batch || batch.courseId !== course.id) {
    throw new TypeError("Choose a course and batch assigned to your Teacher account.");
  }
  if (!assignmentSubjects(course).includes(subject.trim())) {
    throw new TypeError("Choose a subject assigned to this course.");
  }
  return { course, batch };
}

function canTeacherAccess(
  assignment: TeacherAssignmentRecord,
  teacherId: string,
  scope: TeacherAssignmentScope,
) {
  const course = scope.courses.find(({ id }) => id === assignment.courseId);
  const batch = scope.batches.find(({ id }) => id === assignment.batchId);
  return Boolean(
    assignment.teacherId === teacherId &&
    course &&
    batch?.courseId === course.id &&
    assignmentSubjects(course).includes(assignment.subject),
  );
}

function canStudentAccess(
  assignment: TeacherAssignmentRecord,
  scope: StudentAssignmentScope,
) {
  const course = scope.courses.find(({ id }) => id === assignment.courseId);
  const batch = scope.batches.find(({ id }) => id === assignment.batchId);
  return Boolean(
    assignment.published &&
    course &&
    batch?.courseId === course.id &&
    assignmentSubjects(course).includes(assignment.subject),
  );
}

function cleanDraft(draft: TeacherAssignmentDraft) {
  const title = draft.title.trim();
  const subject = draft.subject.trim();
  const instructions = draft.instructions.trim();
  if (!title) throw new TypeError("Enter an assignment title.");
  if (title.length > 140) throw new TypeError("Assignment titles must be 140 characters or fewer.");
  if (!cleanDate(draft.dueDate)) throw new TypeError("Choose a valid due date.");
  if (instructions.length > 20_000) throw new TypeError("Instructions must be 20,000 characters or fewer.");
  validateFile(draft.attachment);
  if (!instructions && !draft.attachment) throw new TypeError("Add typed instructions or attach a PDF/DOC file.");
  return { ...draft, title, subject, instructions };
}

export async function listTeacherAssignments(
  teacherId: string,
  scope: TeacherAssignmentScope,
  repository: TeacherAssignmentRepository,
) {
  return (await repository.listAssignments())
    .filter((record) => canTeacherAccess(record, teacherId, scope))
    .map((record) => ({
      ...record,
      courseName: scope.courses.find(({ id }) => id === record.courseId)?.name ?? record.courseName,
      batchName: scope.batches.find(({ id }) => id === record.batchId)?.name ?? record.batchName,
    }))
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate) || right.updatedAt.localeCompare(left.updatedAt));
}

export async function createTeacherAssignment(
  teacherId: string,
  scope: TeacherAssignmentScope,
  draft: TeacherAssignmentDraft,
  repository: TeacherAssignmentRepository,
  now = new Date(),
  createId = () => globalThis.crypto.randomUUID(),
) {
  const clean = cleanDraft(draft);
  const { course, batch } = assertTeacherAssignmentScope(
    teacherId, scope, clean.courseId, clean.batchId, clean.subject,
  );
  if (!Number.isFinite(now.getTime())) throw new TypeError("The assignment date is invalid.");
  const assignment: TeacherAssignmentRecord = {
    ...clean,
    id: createId(),
    teacherId,
    courseName: course.name,
    batchName: batch.name,
    attachmentName: (clean.attachment as (Blob & { name?: string }) | undefined)?.name ?? "",
    attachmentType: clean.attachment?.type ?? "",
    attachmentSize: clean.attachment?.size ?? 0,
    attachment: clean.attachment,
    published: true,
    demo: false,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  await repository.putAssignment(assignment);
  return assignment;
}

export async function publishTeacherAssignment(
  teacherId: string,
  scope: TeacherAssignmentScope,
  assignmentId: string,
  repository: TeacherAssignmentRepository,
  now = new Date(),
) {
  const assignment = (await repository.listAssignments()).find(
    (record) => record.id === assignmentId && canTeacherAccess(record, teacherId, scope),
  );
  if (!assignment) throw new TypeError("This assignment is no longer in your assigned scope.");
  const published = { ...assignment, published: true, updatedAt: now.toISOString() };
  await repository.putAssignment(published);
  return published;
}

export async function listStudentAssignments(
  studentId: string,
  scope: StudentAssignmentScope,
  repository: TeacherAssignmentRepository,
) {
  if (!studentId.trim()) throw new TypeError("A signed-in Student is required.");
  const [assignments, submissions] = await Promise.all([
    repository.listAssignments(),
    repository.listSubmissions(),
  ]);
  const studentSubmissions = new Map(
    submissions.filter(({ studentId: owner }) => owner === studentId)
      .map((submission) => [submission.assignmentId, submission]),
  );
  return assignments
    .filter((assignment) => canStudentAccess(assignment, scope))
    .map((assignment) => ({
      ...assignment,
      courseName: scope.courses.find(({ id }) => id === assignment.courseId)?.name ?? assignment.courseName,
      batchName: scope.batches.find(({ id }) => id === assignment.batchId)?.name ?? assignment.batchName,
      submission: studentSubmissions.get(assignment.id),
    }))
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
}

export async function submitStudentAssignment(
  studentId: string,
  studentName: string,
  admissionNumber: string,
  scope: StudentAssignmentScope,
  assignmentId: string,
  file: Blob,
  repository: TeacherAssignmentRepository,
  now = new Date(),
) {
  if (!studentId.trim()) throw new TypeError("A signed-in Student is required.");
  const assignment = (await repository.listAssignments()).find(({ id }) => id === assignmentId);
  if (!assignment || !canStudentAccess(assignment, scope)) {
    throw new TypeError("This assignment is not published for your enrolled courses.");
  }
  validateFile(file);
  const named = file as Blob & { name?: string };
  const previous = (await repository.listSubmissions()).find(
    (submission) => submission.assignmentId === assignment.id && submission.studentId === studentId,
  );
  const submission: StudentAssignmentSubmission = {
    id: previous?.id ?? `${assignment.id}:${studentId}`,
    assignmentId: assignment.id,
    studentId,
    studentName: studentName.trim() || "Student",
    admissionNumber,
    fileName: named.name ?? "submission",
    fileType: file.type,
    fileSize: file.size,
    file,
    submittedAt: now.toISOString(),
    reviewedAt: "",
    reviewNote: "",
  };
  await repository.putSubmission(submission);
  return submission;
}

export async function listTeacherAssignmentSubmissions(
  teacherId: string,
  scope: TeacherAssignmentScope,
  assignmentId: string,
  repository: TeacherAssignmentRepository,
) {
  const assignment = (await repository.listAssignments()).find(
    (record) => record.id === assignmentId && canTeacherAccess(record, teacherId, scope),
  );
  if (!assignment) throw new TypeError("This assignment is no longer in your assigned scope.");
  const students = new Map(scope.students.map((student) => [student.id, student]));
  return (await repository.listSubmissions())
    .filter((submission) => submission.assignmentId === assignment.id && students.get(submission.studentId)?.batchIds.includes(assignment.batchId))
    .map((submission) => ({
      ...submission,
      studentName: students.get(submission.studentId)?.name ?? submission.studentName,
      admissionNumber: students.get(submission.studentId)?.admissionNumber ?? submission.admissionNumber,
    }))
    .sort((left, right) => left.studentName.localeCompare(right.studentName));
}

export async function reviewTeacherSubmission(
  teacherId: string,
  scope: TeacherAssignmentScope,
  submissionId: string,
  reviewNote: string,
  repository: TeacherAssignmentRepository,
  now = new Date(),
) {
  const submissions = await repository.listSubmissions();
  const submission = submissions.find(({ id }) => id === submissionId);
  if (!submission) {
    throw new TypeError("This submission is outside your assigned student scope.");
  }
  const assignment = (await repository.listAssignments()).find(
    (record) => record.id === submission.assignmentId && canTeacherAccess(record, teacherId, scope),
  );
  if (!assignment) throw new TypeError("This submission is outside your assigned assignment scope.");
  if (!scope.students.some(({ id, batchIds }) => id === submission.studentId && batchIds.includes(assignment.batchId))) {
    throw new TypeError("This submission is outside your assigned student scope.");
  }
  const reviewed = {
    ...submission,
    reviewedAt: now.toISOString(),
    reviewNote: reviewNote.trim().slice(0, 2_000),
  };
  await repository.putSubmission(reviewed);
  return reviewed;
}

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export async function seedTeacherDemoAssignments(
  teacherId: string,
  scope: TeacherAssignmentScope,
  repository: TeacherAssignmentRepository,
  now = new Date(),
) {
  const existing = await repository.listAssignments();
  const existingBatches = new Set(existing
    .filter((record) => record.teacherId === teacherId)
    .map(({ batchId }) => batchId));
  const dueDate = new Date(now);
  dueDate.setDate(dueDate.getDate() + 7);
  const courses = new Map(scope.courses.map((course) => [course.id, course]));
  for (const batch of scope.batches) {
    if (existingBatches.has(batch.id)) continue;
    const course = courses.get(batch.courseId);
    const subject = assignmentSubjects(course)[0];
    if (!course || !subject) continue;
    const assignment: TeacherAssignmentRecord = {
      id: `teacher-demo-assignment:${teacherId}:${batch.id}`,
      teacherId,
      courseId: course.id,
      courseName: course.name,
      batchId: batch.id,
      batchName: batch.name,
      subject,
      title: `${subject}: weekly practice and reflection`,
      dueDate: localDateKey(dueDate),
      instructions: `Complete this week’s practice for ${subject}.\n\n1. Answer the assigned review questions in your own words.\n2. Show your working for each problem.\n3. Add a short reflection on one idea you understand better now.\n\nUpload one readable PDF or DOC/DOCX file before the due date.`,
      attachmentName: "",
      attachmentType: "",
      attachmentSize: 0,
      published: true,
      demo: true,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    await repository.putAssignment(assignment);
  }
  return listTeacherAssignments(teacherId, scope, repository);
}

const DATABASE_NAME = "coaching-erp-teacher-assignments";
const DATABASE_VERSION = 1;
const ASSIGNMENT_STORE = "assignments";
const SUBMISSION_STORE = "submissions";
const ASSIGNMENT_CHANGE_EVENT = "coaching-erp:teacher-assignments-change";
const ASSIGNMENT_CHANGE_CHANNEL = "coaching-erp-teacher-assignments-change";

export function subscribeTeacherAssignmentChanges(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handleChange = () => onChange();
  window.addEventListener(ASSIGNMENT_CHANGE_EVENT, handleChange);
  window.addEventListener("focus", handleChange);
  let channel: BroadcastChannel | undefined;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(ASSIGNMENT_CHANGE_CHANNEL);
      channel.addEventListener("message", handleChange);
    }
  } catch {
    // Focus and same-tab notifications still refresh if channels are unavailable.
  }
  return () => {
    window.removeEventListener(ASSIGNMENT_CHANGE_EVENT, handleChange);
    window.removeEventListener("focus", handleChange);
    channel?.removeEventListener("message", handleChange);
    channel?.close();
  };
}

function announceAssignmentChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ASSIGNMENT_CHANGE_EVENT));
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(ASSIGNMENT_CHANGE_CHANNEL);
      channel.postMessage("changed");
      channel.close();
    }
  } catch {
    // The committed IndexedDB change remains available on the next page focus.
  }
}

function openAssignmentDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Browser assignment storage is unavailable in this context."));
      return;
    }
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ASSIGNMENT_STORE)) db.createObjectStore(ASSIGNMENT_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(SUBMISSION_STORE)) db.createObjectStore(SUBMISSION_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open assignment storage."));
    request.onblocked = () => reject(new Error("Close other Coaching ERP tabs to open assignment storage."));
  });
}

export class IndexedDbTeacherAssignmentRepository implements TeacherAssignmentRepository {
  async listAssignments() {
    const db = await openAssignmentDatabase();
    return new Promise<TeacherAssignmentRecord[]>((resolve, reject) => {
      const transaction = db.transaction(ASSIGNMENT_STORE, "readonly");
      const request = transaction.objectStore(ASSIGNMENT_STORE).getAll();
      request.onsuccess = () => resolve(request.result as TeacherAssignmentRecord[]);
      request.onerror = () => reject(request.error ?? new Error("Unable to read assignments."));
      transaction.oncomplete = () => db.close();
      transaction.onerror = () => db.close();
    });
  }

  async putAssignment(assignment: TeacherAssignmentRecord) {
    const db = await openAssignmentDatabase();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(ASSIGNMENT_STORE, "readwrite");
      transaction.objectStore(ASSIGNMENT_STORE).put(assignment);
      transaction.oncomplete = () => { db.close(); announceAssignmentChange(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error ?? new Error("Unable to save assignment.")); };
      transaction.onabort = () => { db.close(); reject(transaction.error ?? new Error("Saving the assignment was interrupted.")); };
    });
  }

  async listSubmissions() {
    const db = await openAssignmentDatabase();
    return new Promise<StudentAssignmentSubmission[]>((resolve, reject) => {
      const transaction = db.transaction(SUBMISSION_STORE, "readonly");
      const request = transaction.objectStore(SUBMISSION_STORE).getAll();
      request.onsuccess = () => resolve(request.result as StudentAssignmentSubmission[]);
      request.onerror = () => reject(request.error ?? new Error("Unable to read submissions."));
      transaction.oncomplete = () => db.close();
      transaction.onerror = () => db.close();
    });
  }

  async putSubmission(submission: StudentAssignmentSubmission) {
    const db = await openAssignmentDatabase();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(SUBMISSION_STORE, "readwrite");
      transaction.objectStore(SUBMISSION_STORE).put(submission);
      transaction.oncomplete = () => { db.close(); announceAssignmentChange(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error ?? new Error("Unable to save submission.")); };
      transaction.onabort = () => { db.close(); reject(transaction.error ?? new Error("Saving the submission was interrupted.")); };
    });
  }
}
