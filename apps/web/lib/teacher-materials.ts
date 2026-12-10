export type TeacherMaterialKind =
  | "Academic note"
  | "PDF"
  | "Worksheet"
  | "Study material";

export interface TeacherMaterialCourse {
  id: string;
  name: string;
  subjects?: string[];
}

export interface TeacherMaterialBatch {
  id: string;
  name: string;
  courseId: string;
}

export interface TeacherMaterialScope {
  courses: TeacherMaterialCourse[];
  batches: TeacherMaterialBatch[];
}

export interface TeacherManagedMaterial {
  id: string;
  teacherId: string;
  courseId: string;
  batchId: string;
  subject: string;
  title: string;
  kind: TeacherMaterialKind;
  description: string;
  body: string;
  attachmentName: string;
  attachmentType: string;
  attachmentSize: number;
  attachment?: Blob;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherMaterialDraft {
  courseId: string;
  batchId: string;
  subject: string;
  title: string;
  kind: TeacherMaterialKind;
  description: string;
  body: string;
  /** undefined keeps an existing file, null removes it, and Blob replaces/adds it. */
  attachment?: Blob | null;
}

export interface TeacherMaterialRepository {
  list(): Promise<TeacherManagedMaterial[]>;
  put(material: TeacherManagedMaterial): Promise<void>;
}

export const TEACHER_MATERIAL_MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_MATERIAL_KINDS = new Set<TeacherMaterialKind>([
  "Academic note",
  "PDF",
  "Worksheet",
  "Study material",
]);

export function subjectsForCourse(course: TeacherMaterialCourse | undefined) {
  const subjects = (course?.subjects ?? []).map((subject) => subject.trim()).filter(Boolean);
  return [...new Set(subjects.length ? subjects : course ? [course.name] : [])];
}

function allowedBatches(scope: TeacherMaterialScope) {
  const courses = new Map(scope.courses.map((course) => [course.id, course]));
  return new Map(
    scope.batches
      .filter((batch) => courses.has(batch.courseId))
      .map((batch) => [batch.id, batch]),
  );
}

function assertAssignedScope(
  teacherId: string,
  scope: TeacherMaterialScope,
  courseId: string,
  batchId: string,
  subject: string,
) {
  if (!teacherId.trim()) throw new TypeError("A signed-in Teacher is required.");
  const course = scope.courses.find((item) => item.id === courseId);
  const batch = allowedBatches(scope).get(batchId);
  if (!course || !batch || batch.courseId !== course.id) {
    throw new TypeError("Choose a course and batch assigned to your Teacher account.");
  }
  if (!subjectsForCourse(course).includes(subject.trim())) {
    throw new TypeError("Choose a subject assigned to this course.");
  }
  return { course, batch };
}

function fileExtension(name: string) {
  return name.trim().toLocaleLowerCase().split(".").pop() ?? "";
}

function validateAttachment(kind: TeacherMaterialKind, attachment?: Blob | null) {
  if (!attachment) return;
  const named = attachment as Blob & { name?: string };
  const extension = fileExtension(named.name ?? "");
  const pdf = extension === "pdf" || attachment.type === "application/pdf";
  const allowedExtensions =
    kind === "PDF"
      ? new Set(["pdf"])
      : kind === "Worksheet"
        ? new Set(["pdf", "doc", "docx", "odt"])
        : new Set(["pdf", "doc", "docx", "odt", "ppt", "pptx", "xls", "xlsx", "txt"]);
  if (!allowedExtensions.has(extension) && !(pdf && allowedExtensions.has("pdf"))) {
    throw new TypeError(
      kind === "PDF"
        ? "Upload a PDF file for this material."
        : "Use a PDF, Office document, or text file for this material.",
    );
  }
  if (attachment.size <= 0) throw new TypeError("Choose a file that is not empty.");
  if (attachment.size > TEACHER_MATERIAL_MAX_FILE_SIZE) {
    throw new TypeError("Files must be 20 MB or smaller.");
  }
}

function cleanDraft(draft: TeacherMaterialDraft) {
  const title = draft.title.trim();
  const subject = draft.subject.trim();
  const description = draft.description.trim();
  const body = draft.body.trim();
  if (!title) throw new TypeError("Enter a material title.");
  if (title.length > 120) throw new TypeError("Titles must be 120 characters or fewer.");
  if (!ALLOWED_MATERIAL_KINDS.has(draft.kind)) throw new TypeError("Choose a valid material type.");
  if (description.length > 500) throw new TypeError("Descriptions must be 500 characters or fewer.");
  if (body.length > 50_000) throw new TypeError("Notes must be 50,000 characters or fewer.");
  if (draft.kind === "Academic note" && !body) {
    throw new TypeError("Add the academic note content before saving.");
  }
  validateAttachment(draft.kind, draft.attachment);
  if (draft.kind === "PDF" && !draft.attachment) {
    throw new TypeError("Select a PDF file before saving.");
  }
  if (!body && !draft.attachment) {
    throw new TypeError("Add note content or attach a file before saving.");
  }
  return { ...draft, title, subject, description, body };
}

function canSeeMaterial(
  material: TeacherManagedMaterial,
  teacherId: string,
  scope: TeacherMaterialScope,
) {
  const course = scope.courses.find((item) => item.id === material.courseId);
  const batch = allowedBatches(scope).get(material.batchId);
  return Boolean(
    material.teacherId === teacherId &&
      course &&
      batch?.courseId === course.id &&
      subjectsForCourse(course).includes(material.subject),
  );
}

export async function listTeacherManagedMaterials(
  teacherId: string,
  scope: TeacherMaterialScope,
  repository: TeacherMaterialRepository,
) {
  return (await repository.list())
    .filter((material) => canSeeMaterial(material, teacherId, scope))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function createTeacherMaterial(
  teacherId: string,
  scope: TeacherMaterialScope,
  draft: TeacherMaterialDraft,
  repository: TeacherMaterialRepository,
  now = new Date(),
  createId = () => globalThis.crypto.randomUUID(),
) {
  const clean = cleanDraft(draft);
  assertAssignedScope(teacherId, scope, clean.courseId, clean.batchId, clean.subject);
  if (!Number.isFinite(now.getTime())) throw new TypeError("The material date is invalid.");
  const attachment = clean.attachment ?? undefined;
  const material: TeacherManagedMaterial = {
    ...clean,
    id: createId(),
    teacherId,
    attachmentName: attachment ? ((attachment as Blob & { name?: string }).name ?? "attachment") : "",
    attachmentType: attachment?.type ?? "",
    attachmentSize: attachment?.size ?? 0,
    attachment,
    archived: false,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  await repository.put(material);
  return material;
}

export async function updateTeacherMaterial(
  teacherId: string,
  scope: TeacherMaterialScope,
  id: string,
  draft: TeacherMaterialDraft,
  repository: TeacherMaterialRepository,
  now = new Date(),
) {
  const existing = (await repository.list()).find(
    (material) => material.id === id && canSeeMaterial(material, teacherId, scope),
  );
  if (!existing) throw new TypeError("This material is no longer in your assigned scope.");
  const clean = cleanDraft({
    ...draft,
    attachment: draft.attachment === undefined ? existing.attachment : draft.attachment,
  });
  assertAssignedScope(teacherId, scope, clean.courseId, clean.batchId, clean.subject);
  if (!Number.isFinite(now.getTime())) throw new TypeError("The material date is invalid.");
  const attachment = clean.attachment ?? undefined;
  validateAttachment(clean.kind, attachment);
  if (clean.kind === "PDF" && !attachment) throw new TypeError("Select a PDF file before saving.");
  if (!clean.body && !attachment) throw new TypeError("Add note content or attach a file before saving.");
  const material: TeacherManagedMaterial = {
    ...existing,
    ...clean,
    attachment,
    attachmentName: attachment
      ? ((attachment as Blob & { name?: string }).name ?? existing.attachmentName ?? "attachment")
      : "",
    attachmentType: attachment?.type ?? "",
    attachmentSize: attachment?.size ?? 0,
    updatedAt: now.toISOString(),
  };
  await repository.put(material);
  return material;
}

export async function setTeacherMaterialArchived(
  teacherId: string,
  scope: TeacherMaterialScope,
  id: string,
  archived: boolean,
  repository: TeacherMaterialRepository,
  now = new Date(),
) {
  const existing = (await repository.list()).find(
    (material) => material.id === id && canSeeMaterial(material, teacherId, scope),
  );
  if (!existing) throw new TypeError("This material is no longer in your assigned scope.");
  const material = { ...existing, archived, updatedAt: now.toISOString() };
  await repository.put(material);
  return material;
}

const DATABASE_NAME = "coaching-erp-teacher-materials";
const DATABASE_VERSION = 1;
const STORE_NAME = "materials";

function openTeacherMaterialsDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Browser file storage is unavailable in this context."));
      return;
    }
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open material storage."));
    request.onblocked = () => reject(new Error("Close other Coaching ERP tabs to open material storage."));
  });
}

export class IndexedDbTeacherMaterialRepository implements TeacherMaterialRepository {
  async list() {
    const database = await openTeacherMaterialsDatabase();
    return new Promise<TeacherManagedMaterial[]>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result as TeacherManagedMaterial[]);
      request.onerror = () => reject(request.error ?? new Error("Unable to read study materials."));
      transaction.oncomplete = () => database.close();
      transaction.onerror = () => database.close();
    });
  }

  async put(material: TeacherManagedMaterial) {
    const database = await openTeacherMaterialsDatabase();
    return new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(material);
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error ?? new Error("Unable to save this study material."));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error ?? new Error("Saving this study material was interrupted."));
      };
    });
  }
}

export async function seedTeacherDemoMaterials(
  teacherId: string,
  scope: TeacherMaterialScope,
  repository: TeacherMaterialRepository,
  now = new Date(),
) {
  const all = await repository.list();
  const teacherMaterials = all.filter((material) => material.teacherId === teacherId);
  if (teacherMaterials.length && !teacherMaterials.some((material) => material.id.startsWith(`teacher-demo-material:${teacherId}:`))) {
    return listTeacherManagedMaterials(teacherId, scope, repository);
  }
  const existingIds = new Set(teacherMaterials.map((material) => material.id));
  const courses = new Map(scope.courses.map((course) => [course.id, course]));
  let seedIndex = 0;
  for (const batch of scope.batches) {
    const course = courses.get(batch.courseId);
    if (!course) continue;
    const subjects = subjectsForCourse(course);
    if (!subjects.length) continue;
    const topic = subjects[0];
    const seedDrafts: TeacherMaterialDraft[] = [
      {
        courseId: course.id,
        batchId: batch.id,
        subject: topic,
        title: `${topic}: core concepts & worked examples`,
        kind: "Academic note",
        description: `Teacher-prepared revision notes for ${batch.name}.`,
        body: `Learning goals\n• Recall the key ideas in ${topic}.\n• Explain how the core concepts connect.\n• Apply the method to a worked example.\n\nWorked example\nModel one problem step by step, then ask learners to explain why each step works.\n\nCheck for understanding\nInvite each learner to solve a similar question independently and note any misconception for the next lesson.`,
      },
      {
        courseId: course.id,
        batchId: batch.id,
        subject: topic,
        title: `${topic}: practice worksheet 01`,
        kind: "Worksheet",
        description: `A short, differentiated practice set for ${batch.name}.`,
        body: `Practice set\n1. Define the main idea in your own words.\n2. Solve a guided example and show each step.\n3. Try a similar question without the worked solution.\n4. Write one question you would like to discuss in class.\n\nTeacher note\nUse the final question as an exit ticket and revisit any common errors in the next lesson.`,
      },
    ];
    for (const draft of seedDrafts) {
      const material: TeacherManagedMaterial = {
        ...draft,
        id: `teacher-demo-material:${teacherId}:${batch.id}:${seedIndex++}`,
        teacherId,
        attachmentName: "",
        attachmentType: "",
        attachmentSize: 0,
        attachment: undefined,
        archived: false,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      if (!existingIds.has(material.id)) await repository.put(material);
    }
  }
  return listTeacherManagedMaterials(teacherId, scope, repository);
}
