import {
  DEFAULT_ACADEMIC_CLASS_PRESETS,
  buildAcademicClassCode,
  formatAcademicClassName,
} from "./course-options";

export type AccountState = "invited" | "active" | "suspended";
export type UserRole = "Admin" | "Teacher" | "Student" | "Parent";

export interface PersonRecord {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  address: string;
  photoDataUrl: string;
  admissionNumber: string;
  primaryCourseId?: string;
  employeeId: string;
  currentSchool: string;
  currentClass: string;
  medium: string;
  academicStream?: string;
  city: string;
  state: string;
  pincode: string;
  educationBoard: string;
  joinDate: string;
  guardians: StudentGuardianRecord[];
  employmentType: string;
  joiningDate: string;
  specialization: string;
  biography: string;
  accountState: AccountState;
  createdAt: string;
}

export interface StudentGuardianRecord {
  id: string;
  name: string;
  relation: string;
  phone: string;
  email: string;
  occupation: string;
  isPrimaryContact: boolean;
  canPickup: boolean;
}

export type StudentRecord = PersonRecord;
export type TeacherRecord = PersonRecord;

export interface UserRoleRecord {
  userId: string;
  role: UserRole;
  createdAt: string;
}

export interface InquiryRecord {
  id: string;
  contactName: string;
  email: string;
  phone: string;
  gender: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
  guardianRelation: string;
  school: string;
  grade: string;
  courseInterest: string;
  board: string;
  medium: string;
  source: string;
  preferredBatch: string;
  preferredTiming: string;
  remarks: string;
  status: InquiryStatus;
  studentId: string | null;
  createdAt: string;
}

export type InquiryStatus =
  | "new"
  | "contacted"
  | "interested"
  | "demo-scheduled"
  | "demo-completed"
  | "negotiation"
  | "converted"
  | "lost"
  | "not-interested";

export interface CourseRecord {
  id: string;
  name: string;
  code: string;
  category: string;
  academicClass?: string;
  board?: string;
  medium?: string;
  entrancePreparation?: string;
  subjects?: string[];
  monthlyFee?: number;
  yearlyFee?: number;
  duration: string;
  sessionCount: number;
  description: string;
  createdAt: string;
}

export interface ExamTypeRecord {
  id: string;
  name: string;
  description: string;
  weightage: number;
  active: boolean;
  createdAt: string;
}

export interface ExamRecord {
  id: string;
  examTypeId: string;
  batchId: string | null;
  name: string;
  courseId: string;
  examDate: string;
  startTime: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  venue: string;
  instructions: string;
  createdAt: string;
}

export interface ExamResultReference {
  examId: string;
  studentId: string;
}

export type ExamResultStatus = "draft" | "published";

export interface ExamResultRecord {
  id: string;
  examId: string;
  studentId: string;
  marksObtained: number;
  status: ExamResultStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface SaveExamResultDraftInput {
  examId: string;
  studentId: string;
  marksObtained: number;
}

export interface BatchRecord {
  id: string;
  name: string;
  courseId: string;
  code: string;
  description: string;
  startDate: string;
  endDate: string;
  capacity: number;
  createdAt: string;
}

export function generateBatchCode(
  courseId: string,
  startDate: string,
  courses: ReadonlyArray<Pick<CourseRecord, "id" | "code">>,
) {
  const course = courses.find(({ id }) => id === courseId);
  if (!course?.code || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return "";
  return `${course.code}-${startDate.slice(2, 4)}${startDate.slice(5, 7)}`;
}

export interface TeacherBatchAssignment {
  teacherId: string;
  batchId: string;
  createdAt: string;
}

export interface EnrollmentRecord {
  id: string;
  studentId: string;
  batchId: string;
  createdAt: string;
}

export type AttendanceStatus = "present" | "absent";

export interface AttendanceSession {
  id: string;
  batchId: string;
  date: string;
  startTime: string;
  endTime: string;
  topic: string;
  notes: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  createdAt: string;
}

export type FeeStatus = "unpaid" | "paid";
export type FeePlanFrequency = "one-time" | "monthly" | "six-month-emi" | "yearly";
export type FeePaymentMethod = "cash" | "upi" | "card" | "bank-transfer" | "cheque" | "other";

export interface FeePaymentRecord {
  id: string;
  amount: string;
  method: FeePaymentMethod;
  paidAt: string;
  receiptNumber: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  description: string;
  amount: string;
  status: FeeStatus;
  createdAt: string;
  paidAt: string | null;
  dueDate: string;
  discount: string;
  planFrequency: FeePlanFrequency;
  payments: FeePaymentRecord[];
}

export interface AdminDataState {
  profiles: PersonRecord[];
  userRoles: UserRoleRecord[];
  inquiries: InquiryRecord[];
  courses: CourseRecord[];
  batches: BatchRecord[];
  teacherBatchAssignments: TeacherBatchAssignment[];
  enrollments: EnrollmentRecord[];
  attendanceSessions: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
  feeRecords: FeeRecord[];
  examTypes: ExamTypeRecord[];
  exams: ExamRecord[];
  examResultReferences: ExamResultReference[];
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type AdminDataErrorCode =
  | "storage-unavailable"
  | "storage-read-failed"
  | "storage-write-failed"
  | "corrupt-storage"
  | "unsupported-version"
  | "validation-failed"
  | "not-found"
  | "duplicate"
  | "relationship-conflict";

export class AdminDataError extends Error {
  constructor(
    readonly code: AdminDataErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AdminDataError";
  }
}

export const ADMIN_DATA_STORAGE_KEY = "coaching-erp-admin-data";
export const ADMIN_DATA_SCHEMA_VERSION = 11;
export const EXAM_RESULTS_STORAGE_KEY = `${ADMIN_DATA_STORAGE_KEY}:results:v1`;
const EXAM_RESULTS_STORAGE_VERSION = 1;
export const PROFILE_PHOTO_SIZE_LIMIT = 1024 * 1024;
export const PROFILE_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export type ProfilePhotoMimeType = (typeof PROFILE_PHOTO_MIME_TYPES)[number];

export function isSupportedProfilePhotoMimeType(
  mimeType: string,
): mimeType is ProfilePhotoMimeType {
  return PROFILE_PHOTO_MIME_TYPES.some((supportedType) => supportedType === mimeType);
}

const DEMO_TRAINING_SEED_VERSION_KEY = `${ADMIN_DATA_STORAGE_KEY}:training-seed-version`;
const DEMO_TRAINING_SEED_VERSION = "5";
const TEACHER_DASHBOARD_SEED_VERSION_KEY = `${ADMIN_DATA_STORAGE_KEY}:teacher-dashboard-seed-version`;
const TEACHER_DASHBOARD_SEED_VERSION = "1";
const MAX_PROFILE_PHOTO_DATA_URL_LENGTH = 1_400_000;

export type CreatePersonInput = Pick<PersonRecord, "displayName"> &
  Partial<Pick<PersonRecord, "email">> &
  Partial<
    Omit<
      PersonRecord,
      "id" | "displayName" | "email" | "accountState" | "createdAt"
    >
  > & {
  accountState?: AccountState;
};
export type UpdatePersonInput = Partial<CreatePersonInput>;

export type CreateInquiryInput = Pick<
  InquiryRecord,
  "contactName" | "email"
> &
  Partial<
    Omit<
      InquiryRecord,
      "id" | "contactName" | "email" | "studentId" | "createdAt"
    >
  >;
export type UpdateInquiryInput = Partial<CreateInquiryInput>;
export type CreateCourseInput = Pick<CourseRecord, "name"> &
  Partial<Omit<CourseRecord, "id" | "name" | "createdAt">>;
export type UpdateCourseInput = Partial<CreateCourseInput>;
export type CreateExamTypeInput = Pick<ExamTypeRecord, "name"> &
  Partial<Omit<ExamTypeRecord, "id" | "name" | "createdAt">>;
export type UpdateExamTypeInput = Partial<CreateExamTypeInput>;
export type CreateExamInput = Pick<ExamRecord, "examTypeId"> &
  Partial<Omit<ExamRecord, "id" | "examTypeId" | "createdAt">>;
export type UpdateExamInput = Partial<CreateExamInput>;
export type CreateBatchInput = Pick<BatchRecord, "name" | "courseId"> &
  Partial<Omit<BatchRecord, "id" | "name" | "courseId" | "createdAt">>;
export type UpdateBatchInput = Partial<CreateBatchInput>;
export type CreateAttendanceSessionInput = Pick<
  AttendanceSession,
  "batchId" | "date"
> &
  Partial<
    Omit<AttendanceSession, "id" | "batchId" | "date" | "createdAt">
  >;
export type AttendanceMarkInput = Pick<
  AttendanceRecord,
  "studentId" | "status"
>;
export type CreateFeeRecordInput = Pick<FeeRecord, "description" | "amount"> &
  Partial<Pick<FeeRecord, "dueDate" | "discount" | "planFrequency">>;
export type UpdateFeeRecordInput = Partial<Pick<FeeRecord, "description" | "amount" | "dueDate" | "discount" | "planFrequency">>;
export type RecordFeePaymentInput = Pick<FeePaymentRecord, "amount" | "method">;

export interface CrudService<T, CreateInput, UpdateInput> {
  list(): T[];
  get(id: string): T;
  create(input: CreateInput): T;
  update(id: string, input: UpdateInput): T;
  delete(id: string): void;
}

export interface AdminDataService {
  inquiries: CrudService<
    InquiryRecord,
    CreateInquiryInput,
    UpdateInquiryInput
  > & {
    linkStudent(inquiryId: string, studentId: string): InquiryRecord;
    convertToStudent(inquiryId: string): StudentRecord;
  };
  students: CrudService<
    StudentRecord,
    CreatePersonInput,
    UpdatePersonInput
  >;
  teachers: CrudService<
    TeacherRecord,
    CreatePersonInput,
    UpdatePersonInput
  >;
  courses: CrudService<CourseRecord, CreateCourseInput, UpdateCourseInput>;
  examTypes: CrudService<
    ExamTypeRecord,
    CreateExamTypeInput,
    UpdateExamTypeInput
  >;
  exams: CrudService<ExamRecord, CreateExamInput, UpdateExamInput>;
  examResults: {
    listReferences(): ExamResultReference[];
    list(): ExamResultRecord[];
    listPublishedForStudent(studentId: string): ExamResultRecord[];
    listEligibleStudents(examId: string): StudentRecord[];
    saveDraft(input: SaveExamResultDraftInput): ExamResultRecord;
    publish(id: string): ExamResultRecord;
  };
  batches: CrudService<BatchRecord, CreateBatchInput, UpdateBatchInput>;
  teacherBatchAssignments: {
    list(): TeacherBatchAssignment[];
    assign(teacherId: string, batchId: string): TeacherBatchAssignment;
    remove(teacherId: string, batchId: string): void;
  };
  enrollments: {
    list(): EnrollmentRecord[];
    create(studentId: string, batchId: string): EnrollmentRecord;
    delete(id: string): void;
  };
  attendanceSessions: {
    list(): AttendanceSession[];
    get(id: string): AttendanceSession;
    create(input: CreateAttendanceSessionInput): AttendanceSession;
  };
  attendanceRecords: {
    list(): AttendanceRecord[];
    saveForSession(
      sessionId: string,
      marks: AttendanceMarkInput[],
    ): AttendanceRecord[];
  };
  fees: {
    list(): FeeRecord[];
    listForStudent(studentId: string): FeeRecord[];
    create(studentId: string, input: CreateFeeRecordInput): FeeRecord;
    update(id: string, input: UpdateFeeRecordInput): FeeRecord;
    confirmPayment(id: string): FeeRecord;
    recordPayment(id: string, input: RecordFeePaymentInput): FeeRecord;
    delete(id: string): void;
  };
}

const demoCreatedAt = "2026-06-03T10:00:00.000Z";
const demoIds = {
  students: [
    "11111111-1111-4111-8111-111111111111",
    "11111111-1111-4111-8111-111111111112",
    "11111111-1111-4111-8111-111111111113",
  ],
  teachers: [
    "22222222-2222-4222-8222-222222222221",
    "22222222-2222-4222-8222-222222222222",
  ],
  batches: [
    "44444444-4444-4444-8444-444444444441",
    "44444444-4444-4444-8444-444444444442",
  ],
  inquiries: [
    "55555555-5555-4555-8555-555555555551",
    "55555555-5555-4555-8555-555555555552",
  ],
};

function createDefaultAcademicClasses(createdAt: string): CourseRecord[] {
  return DEFAULT_ACADEMIC_CLASS_PRESETS.map((preset, index) => ({
    id: `77777777-7777-4777-8777-${String(index + 1).padStart(12, "0")}`,
    name: formatAcademicClassName(
      preset.academicClass,
      preset.category,
      preset.board,
      preset.medium,
    ),
    code: buildAcademicClassCode(
      preset.academicClass,
      preset.category,
      preset.board,
      preset.medium,
    ),
    category: preset.category,
    academicClass: preset.academicClass,
    board: preset.board,
    medium: preset.medium,
    subjects: [],
    duration: "",
    sessionCount: 0,
    description: "",
    createdAt,
  }));
}

const trainingDemoIds = {
  inquiries: [
    "55555555-5555-4555-8555-555555555561",
    "55555555-5555-4555-8555-555555555562",
    "55555555-5555-4555-8555-555555555563",
    "55555555-5555-4555-8555-555555555564",
    "55555555-5555-4555-8555-555555555565",
  ],
  students: [
    "11111111-1111-4111-8111-111111111114",
    "11111111-1111-4111-8111-111111111115",
    "11111111-1111-4111-8111-111111111116",
    "11111111-1111-4111-8111-111111111117",
    "11111111-1111-4111-8111-111111111118",
    "11111111-1111-4111-8111-111111111119",
    "11111111-1111-4111-8111-111111111120",
    "11111111-1111-4111-8111-111111111121",
  ],
  teachers: [
    "22222222-2222-4222-8222-222222222223",
    "22222222-2222-4222-8222-222222222224",
    "22222222-2222-4222-8222-222222222225",
  ],
  batches: [
    "44444444-4444-4444-8444-444444444443",
    "44444444-4444-4444-8444-444444444444",
    "44444444-4444-4444-8444-444444444445",
    "44444444-4444-4444-8444-444444444446",
    "44444444-4444-4444-8444-444444444447",
    "44444444-4444-4444-8444-444444444448",
    "44444444-4444-4444-8444-444444444449",
    "44444444-4444-4444-8444-444444444450",
    "44444444-4444-4444-8444-444444444451",
    "44444444-4444-4444-8444-444444444452",
  ],
  enrollments: [
    "66666666-6666-4666-8666-666666666663",
    "66666666-6666-4666-8666-666666666664",
    "66666666-6666-4666-8666-666666666665",
    "66666666-6666-4666-8666-666666666666",
    "66666666-6666-4666-8666-666666666667",
    "66666666-6666-4666-8666-666666666668",
    "66666666-6666-4666-8666-666666666669",
    "66666666-6666-4666-8666-666666666670",
    "66666666-6666-4666-8666-666666666671",
    "66666666-6666-4666-8666-666666666672",
    "66666666-6666-4666-8666-666666666673",
    "66666666-6666-4666-8666-666666666674",
    "66666666-6666-4666-8666-666666666675",
    "66666666-6666-4666-8666-666666666676",
    "66666666-6666-4666-8666-666666666677",
    "66666666-6666-4666-8666-666666666678",
  ],
};

type DemoTrainingData = Pick<
  AdminDataState,
  | "profiles"
  | "userRoles"
  | "courses"
  | "batches"
  | "teacherBatchAssignments"
  | "enrollments"
  | "inquiries"
>;

function createTrainingDemoProfile(
  id: string,
  displayName: string,
  email: string,
  role: "Student" | "Teacher",
  number: number,
  createdAt: string,
  specialization = "",
  admissionNumberPrefix = "AI-2026",
): PersonRecord {
  const recordDate = createdAt.slice(0, 10);
  return {
    id,
    displayName,
    email,
    phone: "",
    guardianName: "",
    guardianEmail: "",
    guardianPhone: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    address: "",
    photoDataUrl: "",
    admissionNumber:
      role === "Student"
        ? `${admissionNumberPrefix}-${String(number).padStart(3, "0")}`
        : "",
    employeeId:
      role === "Teacher" ? `EMP-AI-2026-${String(number).padStart(3, "0")}` : "",
    currentSchool: "",
    currentClass: "",
    medium: "",
    academicStream: "",
    city: "",
    state: "",
    pincode: "",
    educationBoard: "",
    joinDate: role === "Student" ? recordDate : "",
    guardians: [],
    employmentType: "",
    joiningDate: role === "Teacher" ? recordDate : "",
    specialization: role === "Teacher" ? specialization : "",
    biography: "",
    accountState: "active",
    createdAt,
  };
}

function createDemoTrainingData(): DemoTrainingData {
  const createdAt = new Date().toISOString();
  const students = [
    ["Anaya Sharma", "anaya.sharma@example.test"],
    ["Vihaan Patel", "vihaan.patel@example.test"],
    ["Myra Kapoor", "myra.kapoor@example.test"],
    ["Ishaan Verma", "ishaan.verma@example.test"],
    ["Aditi Nair", "aditi.nair@example.test"],
    ["Reyansh Joshi", "reyansh.joshi@example.test"],
    ["Sara Khan", "sara.khan@example.test"],
    ["Kabir Shah", "kabir.shah@example.test"],
  ].map(([displayName, email], index) =>
    createTrainingDemoProfile(
      trainingDemoIds.students[index],
      displayName,
      email,
      "Student",
      index + 4,
      createdAt,
    ),
  );
  const teachers = [
    ["Nisha Rao", "nisha.rao@example.test", "AI automation and developer tools"],
    ["Karan Bhat", "karan.bhat@example.test", "Graphic and brand design"],
    ["Meera Iyer", "meera.iyer@example.test", "Web and app development"],
  ].map(([displayName, email, specialization], index) =>
    createTrainingDemoProfile(
      trainingDemoIds.teachers[index],
      displayName,
      email,
      "Teacher",
      index + 3,
      createdAt,
      specialization,
    ),
  );
  const batchNames = [
    "AI Automation Weekday",
    "AI Developer Evening",
    "Graphic Design Studio",
    "Logo Design Intensive",
    "Web Design Weekday",
    "App Design Evening",
    "Python Programming Weekday",
    "UI/UX Design Studio",
    "Data Analytics Evening",
    "Full-Stack Development Weekday",
  ];
  const batchCodes = [
    "AIA-WD-01",
    "AID-EV-01",
    "GD-WD-01",
    "LD-EV-01",
    "WD-WD-01",
    "AD-EV-01",
    "PY-WD-01",
    "UX-WD-01",
    "DA-EV-01",
    "FS-WD-01",
  ];
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(end.getDate() + 84);
  const batches: BatchRecord[] = batchNames.map((name, index) => ({
    id: trainingDemoIds.batches[index],
    name,
    courseId: "",
    code: batchCodes[index],
    description: `${name} instructor-led batch.`,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    capacity: 20,
    createdAt,
  }));
  const courses: CourseRecord[] = [];
  const teacherBatchAssignments: AdminDataState["teacherBatchAssignments"] =
    batches.map((batch, index) => ({
      teacherId: teachers[index % teachers.length].id,
      batchId: batch.id,
      createdAt,
    }));
  const enrollments: AdminDataState["enrollments"] = [];
  batches.forEach((batch, batchIndex) => {
    const studentIndexes = [batchIndex % students.length];
    if (batchIndex < 6) {
      studentIndexes.push((batchIndex + 1) % students.length);
    }
    studentIndexes.forEach((studentIndex) => {
      enrollments.push({
        id: trainingDemoIds.enrollments[enrollments.length],
        studentId: students[studentIndex].id,
        batchId: batch.id,
        createdAt,
      });
    });
  });

  const inquiries: InquiryRecord[] = [
    {
      contactName: "Aarav Mehta",
      email: "aarav.mehta@example.test",
      phone: "202-555-0101",
      guardianName: "Neha Mehta",
      guardianPhone: "202-555-0111",
      school: "Demo Public School",
      grade: "Class 8",
      board: "GSEB",
      medium: "Gujarati",
      courseInterest: "Mathematics",
      source: "Website",
      preferredBatch: "Weekday evening",
      status: "new" as const,
    },
    {
      contactName: "Kiara Shah",
      email: "kiara.shah@example.test",
      phone: "202-555-0102",
      guardianName: "Ravi Shah",
      guardianPhone: "202-555-0112",
      school: "Demo Valley Academy",
      grade: "Class 9",
      board: "CBSE",
      medium: "English",
      courseInterest: "AI Automation",
      source: "School referral",
      preferredBatch: "Saturday morning",
      status: "contacted" as const,
    },
    {
      contactName: "Dev Patel",
      email: "dev.patel@example.test",
      phone: "202-555-0103",
      guardianName: "Mira Patel",
      guardianPhone: "202-555-0113",
      school: "Demo Central School",
      grade: "Class 10",
      board: "ICSE",
      medium: "Hindi",
      courseInterest: "Python Programming",
      source: "Walk-in",
      preferredBatch: "Weekday afternoon",
      status: "interested" as const,
    },
    {
      contactName: "Sana Iyer",
      email: "sana.iyer@example.test",
      phone: "202-555-0104",
      guardianName: "Arun Iyer",
      guardianPhone: "202-555-0114",
      school: "Demo International School",
      grade: "Class 7",
      board: "GSEB",
      medium: "Gujarati",
      courseInterest: "Graphic Design",
      source: "Social media",
      preferredBatch: "Weekend afternoon",
      status: "demo-scheduled" as const,
    },
    {
      contactName: "Rohan Das",
      email: "rohan.das@example.test",
      phone: "202-555-0105",
      guardianName: "Anita Das",
      guardianPhone: "202-555-0115",
      school: "Demo Community School",
      grade: "Class 11",
      board: "CBSE",
      medium: "Hindi",
      courseInterest: "Full-Stack Web Development",
      source: "Phone enquiry",
      preferredBatch: "Weekday evening",
      status: "negotiation" as const,
    },
  ].map((inquiry, index) => ({
    id: trainingDemoIds.inquiries[index],
    gender: "",
    guardianEmail: "",
    guardianRelation: "",
    remarks: "Demo record for the admin enquiry workflow.",
    preferredTiming: "",
    studentId: null,
    createdAt: new Date(Date.now() - index * 24 * 60 * 60 * 1000).toISOString(),
    ...inquiry,
  }));

  return {
    profiles: [...students, ...teachers],
    userRoles: [
      ...students.map(({ id, createdAt: profileCreatedAt }) => ({
        userId: id,
        role: "Student" as const,
        createdAt: profileCreatedAt,
      })),
      ...teachers.map(({ id, createdAt: profileCreatedAt }) => ({
        userId: id,
        role: "Teacher" as const,
        createdAt: profileCreatedAt,
      })),
    ],
    courses,
    batches,
    teacherBatchAssignments,
    enrollments,
    inquiries,
  };
}

function mergeSeedRecords<T>(
  existing: T[],
  seeded: T[],
  getKey: (record: T) => string,
): T[] {
  const keys = new Set(existing.map(getKey));
  const additions = seeded.filter((record) => {
    const key = getKey(record);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
  return additions.length > 0 ? [...existing, ...additions] : existing;
}

function mergeDemoTrainingData(state: AdminDataState): AdminDataState {
  const seed = createDemoTrainingData();
  const seededInquiries = mergeSeedRecords(
    state.inquiries,
    seed.inquiries,
    ({ id }) => id,
  ).map((inquiry) => {
    const seeded = seed.inquiries.find(({ id }) => id === inquiry.id);
    if (!seeded) return inquiry;
    return {
      ...inquiry,
      grade: inquiry.grade || seeded.grade,
      board: inquiry.board || seeded.board,
      medium: inquiry.medium || seeded.medium,
    };
  });
  return {
    ...state,
    profiles: mergeSeedRecords(state.profiles, seed.profiles, ({ id }) => id),
    userRoles: mergeSeedRecords(
      state.userRoles,
      seed.userRoles,
      ({ userId }) => userId,
    ),
    courses: mergeSeedRecords(state.courses, seed.courses, ({ id }) => id),
    batches: mergeSeedRecords(state.batches, seed.batches, ({ id }) => id),
    teacherBatchAssignments: mergeSeedRecords(
      state.teacherBatchAssignments,
      seed.teacherBatchAssignments,
      ({ teacherId, batchId }) => `${teacherId}:${batchId}`,
    ),
    enrollments: mergeSeedRecords(
      state.enrollments,
      seed.enrollments,
      ({ id }) => id,
    ),
    inquiries: seededInquiries,
  };
}

const teacherDashboardDemoIds = {
  students: [
    "11111111-1111-4111-8111-111111111122",
    "11111111-1111-4111-8111-111111111123",
    "11111111-1111-4111-8111-111111111124",
    "11111111-1111-4111-8111-111111111125",
    "11111111-1111-4111-8111-111111111126",
  ],
  enrollments: [
    "66666666-6666-4666-8666-666666666679",
    "66666666-6666-4666-8666-666666666680",
    "66666666-6666-4666-8666-666666666681",
    "66666666-6666-4666-8666-666666666682",
    "66666666-6666-4666-8666-666666666683",
  ],
  sessions: [
    "77777777-7777-4777-8777-777777777701",
    "77777777-7777-4777-8777-777777777702",
    "77777777-7777-4777-8777-777777777703",
  ],
  attendance: [
    "88888888-8888-4888-8888-888888888801",
    "88888888-8888-4888-8888-888888888802",
    "88888888-8888-4888-8888-888888888803",
    "88888888-8888-4888-8888-888888888804",
    "88888888-8888-4888-8888-888888888805",
    "88888888-8888-4888-8888-888888888806",
  ],
};

function dashboardSeedDate(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function findDashboardSeedDate(
  state: AdminDataState,
  batchId: string,
  preferredOffset: number,
  reservedDates: Set<string>,
) {
  const direction = preferredOffset < 0 ? -1 : 1;
  for (let distance = 0; distance <= 365; distance += 1) {
    const date = dashboardSeedDate(preferredOffset + direction * distance);
    if (
      !reservedDates.has(date) &&
      !state.attendanceSessions.some(
        (session) => session.batchId === batchId && session.date === date,
      )
    ) {
      reservedDates.add(date);
      return date;
    }
  }
  throw new AdminDataError(
    "validation-failed",
    "Unable to choose a unique date for the local Teacher dashboard demo sessions.",
  );
}

function mergeTeacherDashboardDemoData(state: AdminDataState) {
  const teacherId = demoIds.teachers[0];
  const batchId = demoIds.batches[0];
  const batch = state.batches.find((record) => record.id === batchId);
  if (
    roleFor(state, teacherId) !== "Teacher" ||
    !batch ||
    !state.teacherBatchAssignments.some(
      (assignment) =>
        assignment.teacherId === teacherId && assignment.batchId === batchId,
    )
  ) {
    return null;
  }

  const createdAt = new Date().toISOString();
  const studentNames = [
    "Math Demo Learner 01",
    "Math Demo Learner 02",
    "Math Demo Learner 03",
    "Math Demo Learner 04",
    "Math Demo Learner 05",
  ];
  const students = studentNames.map((displayName, index) =>
    createTrainingDemoProfile(
      teacherDashboardDemoIds.students[index],
      displayName,
      `math.demo.learner${String(index + 1).padStart(2, "0")}@example.test`,
      "Student",
      index + 1,
      createdAt,
      "",
      "MATH-DEMO",
    ),
  );
  const userRoles: UserRoleRecord[] = students.map((student) => ({
    userId: student.id,
    role: "Student",
    createdAt,
  }));
  const enrollments: EnrollmentRecord[] = students.map((student, index) => ({
    id: teacherDashboardDemoIds.enrollments[index],
    studentId: student.id,
    batchId,
    createdAt,
  }));

  const reservedDates = new Set<string>();
  const sessionSpecs = [
    { topic: "Algebra practice", offset: -1 },
    { topic: "Functions and graphs", offset: 0 },
    { topic: "Weekly problem-solving", offset: 2 },
  ] as const;
  const sessions: AttendanceSession[] = sessionSpecs.map(
    ({ topic, offset }, index) => {
      const id = teacherDashboardDemoIds.sessions[index];
      const existing = state.attendanceSessions.find((session) => session.id === id);
      if (existing) {
        if (existing.batchId !== batchId) {
          throw new AdminDataError(
            "duplicate",
            "A Teacher dashboard demo session ID is already used by another batch.",
          );
        }
        reservedDates.add(existing.date);
        return existing;
      }
      return {
        id,
        batchId,
        date: findDashboardSeedDate(state, batchId, offset, reservedDates),
        startTime: "16:00",
        endTime: "17:30",
        topic,
        notes: "",
        createdAt,
      };
    },
  );
  const existingBatchStudentIds = state.enrollments
    .filter((enrollment) => enrollment.batchId === batchId)
    .map((enrollment) => enrollment.studentId);
  const attendanceStudentIds = [
    ...new Set([
      ...existingBatchStudentIds,
      ...students.map((student) => student.id),
    ]),
  ];
  const seededAttendanceStatuses = ["present", "present", "present", "absent", "present"] as const;
  const pastSessionAttendance: AttendanceRecord[] = attendanceStudentIds
    .map((studentId, index) => {
      const studentIndex = students.findIndex((student) => student.id === studentId);
      const status =
        studentIndex < 0
          ? "present"
          : seededAttendanceStatuses[studentIndex];
      if (!status || index >= teacherDashboardDemoIds.attendance.length) {
        return null;
      }
      return {
        id: teacherDashboardDemoIds.attendance[index],
        sessionId: sessions[0].id,
        studentId,
        status,
        createdAt,
      } satisfies AttendanceRecord;
    })
    .filter((record): record is AttendanceRecord => record !== null);

  return {
    ...state,
    profiles: mergeSeedRecords(state.profiles, students, ({ id }) => id),
    userRoles: mergeSeedRecords(
      state.userRoles,
      userRoles,
      ({ userId }) => userId,
    ),
    enrollments: mergeSeedRecords(
      state.enrollments,
      enrollments,
      ({ studentId, batchId: enrollmentBatchId }) =>
        `${studentId}:${enrollmentBatchId}`,
    ),
    attendanceSessions: mergeSeedRecords(
      state.attendanceSessions,
      sessions,
      ({ id }) => id,
    ),
    attendanceRecords: mergeSeedRecords(
      state.attendanceRecords,
      pastSessionAttendance,
      ({ sessionId, studentId }) => `${sessionId}:${studentId}`,
    ),
  };
}

export function createDemoAdminData(): AdminDataState {
  const students: StudentRecord[] = [
    {
      id: demoIds.students[0],
      displayName: "Aarav Demo",
      email: "aarav@example.test",
      phone: "",
      guardianName: "",
      guardianEmail: "",
      guardianPhone: "",
      dateOfBirth: "",
      gender: "",
      bloodGroup: "",
      address: "",
      photoDataUrl: "",
      admissionNumber: "STU-2026-0001",
      employeeId: "",
      currentSchool: "",
      currentClass: "",
      medium: "",
      city: "",
      state: "",
      pincode: "",
      educationBoard: "",
      joinDate: "",
      guardians: [],
      employmentType: "",
      joiningDate: "",
      specialization: "",
      biography: "",
      accountState: "active",
      createdAt: demoCreatedAt,
    },
    {
      id: demoIds.students[1],
      displayName: "Mira Demo",
      email: "mira@example.test",
      phone: "",
      guardianName: "",
      guardianEmail: "",
      guardianPhone: "",
      dateOfBirth: "",
      gender: "",
      bloodGroup: "",
      address: "",
      photoDataUrl: "",
      admissionNumber: "STU-2026-0002",
      employeeId: "",
      currentSchool: "",
      currentClass: "",
      medium: "",
      city: "",
      state: "",
      pincode: "",
      educationBoard: "",
      joinDate: "",
      guardians: [],
      employmentType: "",
      joiningDate: "",
      specialization: "",
      biography: "",
      accountState: "active",
      createdAt: demoCreatedAt,
    },
    {
      id: demoIds.students[2],
      displayName: "Kabir Demo",
      email: "kabir@example.test",
      phone: "",
      guardianName: "",
      guardianEmail: "",
      guardianPhone: "",
      dateOfBirth: "",
      gender: "",
      bloodGroup: "",
      address: "",
      photoDataUrl: "",
      admissionNumber: "STU-2026-0003",
      employeeId: "",
      currentSchool: "",
      currentClass: "",
      medium: "",
      city: "",
      state: "",
      pincode: "",
      educationBoard: "",
      joinDate: "",
      guardians: [],
      employmentType: "",
      joiningDate: "",
      specialization: "",
      biography: "",
      accountState: "active",
      createdAt: demoCreatedAt,
    },
  ];
  const teachers: TeacherRecord[] = [
    {
      id: demoIds.teachers[0],
      displayName: "Riya Teacher",
      email: "riya.teacher@example.test",
      phone: "",
      guardianName: "",
      guardianEmail: "",
      guardianPhone: "",
      dateOfBirth: "",
      gender: "",
      bloodGroup: "",
      address: "",
      photoDataUrl: "",
      admissionNumber: "",
      employeeId: "",
      currentSchool: "",
      currentClass: "",
      medium: "",
      city: "",
      state: "",
      pincode: "",
      educationBoard: "",
      joinDate: "",
      guardians: [],
      employmentType: "",
      joiningDate: "",
      specialization: "",
      biography: "",
      accountState: "active",
      createdAt: demoCreatedAt,
    },
    {
      id: demoIds.teachers[1],
      displayName: "Arjun Teacher",
      email: "arjun.teacher@example.test",
      phone: "",
      guardianName: "",
      guardianEmail: "",
      guardianPhone: "",
      dateOfBirth: "",
      gender: "",
      bloodGroup: "",
      address: "",
      photoDataUrl: "",
      admissionNumber: "",
      employeeId: "",
      currentSchool: "",
      currentClass: "",
      medium: "",
      city: "",
      state: "",
      pincode: "",
      educationBoard: "",
      joinDate: "",
      guardians: [],
      employmentType: "",
      joiningDate: "",
      specialization: "",
      biography: "",
      accountState: "active",
      createdAt: demoCreatedAt,
    },
  ];

  const initialData: AdminDataState = {
    profiles: [...students, ...teachers],
    userRoles: [
      ...students.map(({ id, createdAt }) => ({
        userId: id,
        role: "Student" as const,
        createdAt,
      })),
      ...teachers.map(({ id, createdAt }) => ({
        userId: id,
        role: "Teacher" as const,
        createdAt,
      })),
    ],
    inquiries: [
      {
        id: demoIds.inquiries[0],
        contactName: "Sam Prospect",
        email: "sam.prospect@example.test",
        phone: "",
        gender: "",
        guardianName: "",
        guardianEmail: "",
        guardianPhone: "",
        guardianRelation: "",
        school: "",
        grade: "",
        courseInterest: "",
        board: "",
        medium: "",
        source: "",
        preferredBatch: "",
        preferredTiming: "",
        remarks: "",
        status: "new",
        studentId: students[0].id,
        createdAt: demoCreatedAt,
      },
      {
        id: demoIds.inquiries[1],
        contactName: "Taylor Prospect",
        email: "taylor.prospect@example.test",
        phone: "",
        gender: "",
        guardianName: "",
        guardianEmail: "",
        guardianPhone: "",
        guardianRelation: "",
        school: "",
        grade: "",
        courseInterest: "",
        board: "",
        medium: "",
        source: "",
        preferredBatch: "",
        preferredTiming: "",
        remarks: "",
        status: "new",
        studentId: null,
        createdAt: demoCreatedAt,
      },
    ],
    courses: createDefaultAcademicClasses(demoCreatedAt),
    batches: [
      {
        id: demoIds.batches[0],
        name: "Morning batch",
        courseId: "",
        code: "",
        description: "",
        startDate: "",
        endDate: "",
        capacity: 0,
        createdAt: demoCreatedAt,
      },
      {
        id: demoIds.batches[1],
        name: "Evening batch",
        courseId: "",
        code: "",
        description: "",
        startDate: "",
        endDate: "",
        capacity: 0,
        createdAt: demoCreatedAt,
      },
    ],
    teacherBatchAssignments: [
      {
        teacherId: teachers[0].id,
        batchId: demoIds.batches[0],
        createdAt: demoCreatedAt,
      },
      {
        teacherId: teachers[1].id,
        batchId: demoIds.batches[1],
        createdAt: demoCreatedAt,
      },
    ],
    enrollments: [
      {
        id: "66666666-6666-4666-8666-666666666661",
        studentId: students[0].id,
        batchId: demoIds.batches[0],
        createdAt: demoCreatedAt,
      },
      {
        id: "66666666-6666-4666-8666-666666666662",
        studentId: students[1].id,
        batchId: demoIds.batches[1],
        createdAt: demoCreatedAt,
      },
    ],
    attendanceSessions: [],
    attendanceRecords: [],
    feeRecords: [],
    examTypes: [],
    exams: [],
    examResultReferences: [],
  };
  return mergeDemoTrainingData(initialData);
}

type IdentifiedRecord = { id: string };
type DataCollection =
  | "inquiries"
  | "courses"
  | "batches"
  | "exam types"
  | "exams";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(message: string): never {
  throw new AdminDataError("validation-failed", message);
}

function requireRecord(value: unknown, label: string) {
  if (!isRecord(value)) invalid(`${label} must be an object.`);
  return value;
}

function optionalEmail(value: unknown, label: string) {
  const email = optionalText(value, label);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    invalid(`${label} must be a valid email address.`);
  }
  return email.toLowerCase();
}

function optionalDateOnly(value: unknown, label: string) {
  const date = optionalText(value, label);
  return date ? requireDateOnly(date, label) : "";
}

function optionalTime(value: unknown, label: string) {
  const time = optionalText(value, label);
  if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    invalid(`${label} must be a time in HH:MM format.`);
  }
  return time;
}

function requireArray(value: unknown, label: string) {
  if (!Array.isArray(value)) invalid(`${label} must be an array.`);
  return value;
}

function requireText(value: unknown, label: string) {
  if (typeof value !== "string" || value.trim() === "") {
    invalid(`${label} is required.`);
  }
  return value.trim();
}

function optionalText(value: unknown, label: string) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") invalid(`${label} must be text.`);
  return value.trim();
}

function optionalTextArray(value: unknown, label: string) {
  if (value === undefined || value === null) return [];
  return requireArray(value, label).map((item, index) =>
    requireText(item, `${label}[${index}]`),
  );
}

function optionalNumber(value: unknown, label: string) {
  if (value === undefined || value === null) return 0;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    invalid(`${label} must be a nonnegative number.`);
  }
  return value;
}

function optionalFeeAmount(value: unknown, label: string) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    invalid(`${label} must be a nonnegative number.`);
  }
  return value;
}

function optionalBoolean(value: unknown, label: string) {
  if (value === undefined || value === null) return true;
  if (typeof value !== "boolean") invalid(`${label} must be true or false.`);
  return value;
}

function requireDecimalAmount(value: unknown, label: string) {
  const amount = requireText(value, label);
  if (!/^\d+(?:\.\d+)?$/.test(amount)) {
    invalid(`${label} must be a nonnegative decimal amount.`);
  }
  const [whole, fraction] = amount.split(".");
  const normalizedWhole = whole.replace(/^0+(?=\d)/, "");
  return fraction === undefined
    ? normalizedWhole
    : `${normalizedWhole}.${fraction}`;
}

function requireId(value: unknown, label: string) {
  const id = requireText(value, label);
  if (!/^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id)) {
    invalid(`${label} must be a UUID.`);
  }
  return id;
}

function requireDate(value: unknown, label: string) {
  const date = requireText(value, label);
  if (!Number.isFinite(Date.parse(date))) invalid(`${label} must be a valid date.`);
  return date;
}

function requireDateOnly(value: unknown, label: string) {
  const date = requireText(value, label);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    invalid(`${label} must be a calendar date in YYYY-MM-DD format.`);
  }
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (
    !Number.isFinite(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    invalid(`${label} must be a valid calendar date.`);
  }
  return date;
}

function parseAttendanceStatus(value: unknown): AttendanceStatus {
  if (value === "present" || value === "absent") return value;
  return invalid("status must be present or absent.");
}

function parseAccountState(value: unknown): AccountState {
  if (value === "invited" || value === "active" || value === "suspended") {
    return value;
  }
  return invalid("accountState must be invited, active, or suspended.");
}

function parseRole(value: unknown): UserRole {
  if (
    value === "Admin" ||
    value === "Teacher" ||
    value === "Student" ||
    value === "Parent"
  ) {
    return value;
  }
  return invalid("role is not an approved user role.");
}

function parseStudentGuardian(value: unknown): StudentGuardianRecord {
  const record = requireRecord(value, "student guardian");
  const isPrimaryContact = record.isPrimaryContact ?? false;
  const canPickup = record.canPickup ?? false;
  if (typeof isPrimaryContact !== "boolean" || typeof canPickup !== "boolean") {
    invalid("Student guardian flags must be true or false.");
  }
  return {
    id: requireId(record.id, "studentGuardian.id"),
    name: requireText(record.name, "studentGuardian.name"),
    relation: requireText(record.relation, "studentGuardian.relation"),
    phone: optionalText(record.phone, "studentGuardian.phone"),
    email: optionalEmail(record.email, "studentGuardian.email"),
    occupation: optionalText(record.occupation, "studentGuardian.occupation"),
    isPrimaryContact,
    canPickup,
  };
}

function parsePincode(value: unknown) {
  const pincode = optionalText(value, "profile.pincode");
  if (pincode && !/^\d{6}$/.test(pincode)) {
    invalid("profile.pincode must contain exactly six digits.");
  }
  return pincode;
}

function parseProfilePhoto(value: unknown) {
  const photoDataUrl = optionalText(value, "profile.photoDataUrl");
  const mimeType = photoDataUrl.match(/^data:([^;]+);base64,/)?.[1] ?? "";
  if (
    photoDataUrl &&
    (photoDataUrl.length > MAX_PROFILE_PHOTO_DATA_URL_LENGTH ||
      !isSupportedProfilePhotoMimeType(mimeType) ||
      !/^data:image\/[^;]+;base64,[A-Za-z0-9+/]+={0,2}$/.test(photoDataUrl))
  ) {
    invalid("profile.photoDataUrl must be a supported, size-limited image.");
  }
  return photoDataUrl;
}

function parseProfile(value: unknown): PersonRecord {
  const record = requireRecord(value, "profile");
  const legacyGuardians =
    !Array.isArray(record.guardians) && record.guardianName
      ? [
          {
            id: createId(),
            name: optionalText(record.guardianName, "profile.guardianName"),
            relation: "Guardian",
            phone: optionalText(record.guardianPhone, "profile.guardianPhone"),
            email: optionalEmail(record.guardianEmail, "profile.guardianEmail"),
            occupation: "",
            isPrimaryContact: true,
            canPickup: false,
          },
        ]
      : [];
  const guardians = Array.isArray(record.guardians)
    ? record.guardians.map(parseStudentGuardian)
    : legacyGuardians;
  assertUnique(guardians.map(({ id }) => id), "student guardian IDs");
  if (guardians.filter(({ isPrimaryContact }) => isPrimaryContact).length > 1) {
    invalid("A student can have only one primary guardian contact.");
  }
  return {
    id: requireId(record.id, "profile.id"),
    displayName: requireText(record.displayName, "profile.displayName"),
    email: optionalEmail(record.email, "profile.email"),
    phone: optionalText(record.phone, "profile.phone"),
    guardianName: optionalText(record.guardianName, "profile.guardianName"),
    guardianEmail: optionalEmail(record.guardianEmail, "profile.guardianEmail"),
    guardianPhone: optionalText(record.guardianPhone, "profile.guardianPhone"),
    dateOfBirth: optionalDateOnly(record.dateOfBirth, "profile.dateOfBirth"),
    gender: optionalText(record.gender, "profile.gender"),
    bloodGroup: optionalText(record.bloodGroup, "profile.bloodGroup"),
    address: optionalText(record.address, "profile.address"),
    photoDataUrl: parseProfilePhoto(record.photoDataUrl),
    admissionNumber: optionalText(record.admissionNumber, "profile.admissionNumber"),
    primaryCourseId: optionalText(record.primaryCourseId, "profile.primaryCourseId"),
    employeeId: optionalText(record.employeeId, "profile.employeeId"),
    currentSchool: optionalText(record.currentSchool, "profile.currentSchool"),
    currentClass: optionalText(record.currentClass, "profile.currentClass"),
    medium: optionalText(record.medium, "profile.medium"),
    academicStream: optionalText(record.academicStream, "profile.academicStream"),
    city: optionalText(record.city, "profile.city"),
    state: optionalText(record.state, "profile.state"),
    pincode: parsePincode(record.pincode),
    educationBoard: optionalText(record.educationBoard, "profile.educationBoard"),
    joinDate: optionalDateOnly(record.joinDate, "profile.joinDate"),
    guardians,
    employmentType: optionalText(record.employmentType, "profile.employmentType"),
    joiningDate: optionalDateOnly(record.joiningDate, "profile.joiningDate"),
    specialization: optionalText(record.specialization, "profile.specialization"),
    biography: optionalText(record.biography, "profile.biography"),
    accountState: parseAccountState(record.accountState),
    createdAt: requireDate(record.createdAt, "profile.createdAt"),
  };
}

function parseRoleRecord(value: unknown): UserRoleRecord {
  const record = requireRecord(value, "user role");
  return {
    userId: requireId(record.userId, "userRole.userId"),
    role: parseRole(record.role),
    createdAt: requireDate(record.createdAt, "userRole.createdAt"),
  };
}

function parseInquiry(value: unknown): InquiryRecord {
  const record = requireRecord(value, "inquiry");
  const status =
    record.status ?? (record.studentId ? "converted" : "new");
  if (
    status !== "new" &&
    status !== "contacted" &&
    status !== "interested" &&
    status !== "demo-scheduled" &&
    status !== "demo-completed" &&
    status !== "negotiation" &&
    status !== "converted" &&
    status !== "lost" &&
    status !== "not-interested"
  ) {
    invalid("inquiry.status is not supported.");
  }
  return {
    id: requireId(record.id, "inquiry.id"),
    contactName: requireText(record.contactName, "inquiry.contactName"),
    email: optionalEmail(record.email, "inquiry.email"),
    phone: optionalText(record.phone, "inquiry.phone"),
    gender: optionalText(record.gender, "inquiry.gender"),
    guardianName: optionalText(record.guardianName, "inquiry.guardianName"),
    guardianEmail: optionalEmail(record.guardianEmail, "inquiry.guardianEmail"),
    guardianPhone: optionalText(record.guardianPhone, "inquiry.guardianPhone"),
    guardianRelation: optionalText(
      record.guardianRelation,
      "inquiry.guardianRelation",
    ),
    school: optionalText(record.school, "inquiry.school"),
    grade: optionalText(record.grade, "inquiry.grade"),
    courseInterest: optionalText(record.courseInterest, "inquiry.courseInterest"),
    board: optionalText(record.board, "inquiry.board"),
    medium: optionalText(record.medium, "inquiry.medium"),
    source: optionalText(record.source, "inquiry.source"),
    preferredBatch: optionalText(record.preferredBatch, "inquiry.preferredBatch"),
    preferredTiming: optionalText(record.preferredTiming, "inquiry.preferredTiming"),
    remarks: optionalText(record.remarks, "inquiry.remarks"),
    status,
    studentId:
      record.studentId === null || record.studentId === undefined
        ? null
        : requireId(record.studentId, "inquiry.studentId"),
    createdAt: requireDate(record.createdAt, "inquiry.createdAt"),
  };
}

function parseCourse(value: unknown): CourseRecord {
  const record = requireRecord(value, "course");
  return {
    id: requireId(record.id, "course.id"),
    name: requireText(record.name, "course.name"),
    code: optionalText(record.code, "course.code"),
    category: optionalText(record.category, "course.category"),
    academicClass: optionalText(record.academicClass, "course.academicClass"),
    board: optionalText(record.board, "course.board"),
    medium: optionalText(record.medium, "course.medium"),
    entrancePreparation: optionalText(
      record.entrancePreparation,
      "course.entrancePreparation",
    ),
    subjects: optionalTextArray(record.subjects, "course.subjects"),
    monthlyFee: optionalFeeAmount(record.monthlyFee, "course.monthlyFee"),
    yearlyFee: optionalFeeAmount(record.yearlyFee, "course.yearlyFee"),
    duration: optionalText(record.duration, "course.duration"),
    sessionCount: optionalNumber(record.sessionCount, "course.sessionCount"),
    description: optionalText(record.description, "course.description"),
    createdAt: requireDate(record.createdAt, "course.createdAt"),
  };
}

function parseExamType(value: unknown): ExamTypeRecord {
  const record = requireRecord(value, "exam type");
  return {
    id: requireId(record.id, "examType.id"),
    name: requireText(record.name, "examType.name"),
    description: optionalText(record.description, "examType.description"),
    weightage: optionalNumber(record.weightage, "examType.weightage"),
    active: optionalBoolean(record.active, "examType.active"),
    createdAt: requireDate(record.createdAt, "examType.createdAt"),
  };
}

function parseExam(value: unknown): ExamRecord {
  const record = requireRecord(value, "exam");
  return {
    id: requireId(record.id, "exam.id"),
    examTypeId: requireId(record.examTypeId, "exam.examTypeId"),
    batchId:
      record.batchId === null || record.batchId === undefined
        ? null
        : requireId(record.batchId, "exam.batchId"),
    name: optionalText(record.name, "exam.name"),
    courseId: optionalText(record.courseId, "exam.courseId"),
    examDate: optionalDateOnly(record.examDate, "exam.examDate"),
    startTime: optionalTime(record.startTime, "exam.startTime"),
    durationMinutes: optionalNumber(record.durationMinutes, "exam.durationMinutes"),
    totalMarks: optionalNumber(record.totalMarks, "exam.totalMarks"),
    passingMarks: optionalNumber(record.passingMarks, "exam.passingMarks"),
    venue: optionalText(record.venue, "exam.venue"),
    instructions: optionalText(record.instructions, "exam.instructions"),
    createdAt: requireDate(record.createdAt, "exam.createdAt"),
  };
}

function parseExamResultReference(value: unknown): ExamResultReference {
  const record = requireRecord(value, "exam result reference");
  return {
    examId: requireId(record.examId, "examResultReference.examId"),
    studentId: requireId(record.studentId, "examResultReference.studentId"),
  };
}

function parseExamResultStatus(value: unknown): ExamResultStatus {
  if (value === "draft" || value === "published") return value;
  return invalid("Exam result status must be draft or published.");
}

function parseExamResultRecord(value: unknown): ExamResultRecord {
  const record = requireRecord(value, "exam result");
  if (
    typeof record.marksObtained !== "number" ||
    !Number.isFinite(record.marksObtained) ||
    record.marksObtained < 0
  ) {
    invalid("Exam result marks must be a nonnegative number.");
  }
  const status = parseExamResultStatus(record.status);
  const publishedAt =
    record.publishedAt === null
      ? null
      : requireDate(record.publishedAt, "examResult.publishedAt");
  if ((status === "published") !== (publishedAt !== null)) {
    invalid("A published result must have a publication date.");
  }
  return {
    id: requireId(record.id, "examResult.id"),
    examId: requireId(record.examId, "examResult.examId"),
    studentId: requireId(record.studentId, "examResult.studentId"),
    marksObtained: record.marksObtained,
    status,
    createdAt: requireDate(record.createdAt, "examResult.createdAt"),
    updatedAt: requireDate(record.updatedAt, "examResult.updatedAt"),
    publishedAt,
  };
}

function parseBatch(value: unknown): BatchRecord {
  const record = requireRecord(value, "batch");
  return {
    id: requireId(record.id, "batch.id"),
    name: requireText(record.name, "batch.name"),
    courseId: optionalText(record.courseId, "batch.courseId"),
    code: optionalText(record.code, "batch.code"),
    description: optionalText(record.description, "batch.description"),
    startDate: optionalDateOnly(record.startDate, "batch.startDate"),
    endDate: optionalDateOnly(record.endDate, "batch.endDate"),
    capacity: optionalNumber(record.capacity, "batch.capacity"),
    createdAt: requireDate(record.createdAt, "batch.createdAt"),
  };
}

function parseAssignment(value: unknown): TeacherBatchAssignment {
  const record = requireRecord(value, "teacher-batch assignment");
  return {
    teacherId: requireId(record.teacherId, "assignment.teacherId"),
    batchId: requireId(record.batchId, "assignment.batchId"),
    createdAt: requireDate(record.createdAt, "assignment.createdAt"),
  };
}

function parseEnrollment(value: unknown): EnrollmentRecord {
  const record = requireRecord(value, "enrollment");
  return {
    id: requireId(record.id, "enrollment.id"),
    studentId: requireId(record.studentId, "enrollment.studentId"),
    batchId: requireId(record.batchId, "enrollment.batchId"),
    createdAt: requireDate(record.createdAt, "enrollment.createdAt"),
  };
}

function parseAttendanceSession(value: unknown): AttendanceSession {
  const record = requireRecord(value, "attendance session");
  return {
    id: requireId(record.id, "attendanceSession.id"),
    batchId: requireId(record.batchId, "attendanceSession.batchId"),
    date: requireDateOnly(record.date, "attendanceSession.date"),
    startTime: optionalTime(record.startTime, "attendanceSession.startTime"),
    endTime: optionalTime(record.endTime, "attendanceSession.endTime"),
    topic: optionalText(record.topic, "attendanceSession.topic"),
    notes: optionalText(record.notes, "attendanceSession.notes"),
    createdAt: requireDate(record.createdAt, "attendanceSession.createdAt"),
  };
}

function parseAttendanceRecord(value: unknown): AttendanceRecord {
  const record = requireRecord(value, "attendance record");
  return {
    id: requireId(record.id, "attendanceRecord.id"),
    sessionId: requireId(record.sessionId, "attendanceRecord.sessionId"),
    studentId: requireId(record.studentId, "attendanceRecord.studentId"),
    status: parseAttendanceStatus(record.status),
    createdAt: requireDate(record.createdAt, "attendanceRecord.createdAt"),
  };
}

function parseFeeStatus(value: unknown): FeeStatus {
  if (value === "unpaid" || value === "paid") return value;
  return invalid("fee.status must be unpaid or paid.");
}

function parseFeePaymentMethod(value: unknown): FeePaymentMethod {
  if (["cash", "upi", "card", "bank-transfer", "cheque", "other"].includes(String(value))) {
    return value as FeePaymentMethod;
  }
  return invalid("fee payment method is invalid.");
}

function parseFeePayment(value: unknown): FeePaymentRecord {
  const record = requireRecord(value, "fee payment");
  return {
    id: requireId(record.id, "feePayment.id"),
    amount: requireDecimalAmount(record.amount, "feePayment.amount"),
    method: parseFeePaymentMethod(record.method),
    paidAt: requireDate(record.paidAt, "feePayment.paidAt"),
    receiptNumber: requireText(record.receiptNumber, "feePayment.receiptNumber"),
  };
}

function parseFeeRecord(value: unknown): FeeRecord {
  const record = requireRecord(value, "fee record");
  const amount = requireDecimalAmount(record.amount, "fee.amount");
  const discount = record.discount === undefined
    ? "0"
    : requireDecimalAmount(record.discount, "fee.discount");
  if (Number(discount) > Number(amount)) {
    invalid("Fee discount cannot exceed the billed amount.");
  }
  const legacyStatus = parseFeeStatus(record.status);
  const legacyPaidAt = record.paidAt === null || record.paidAt === undefined
    ? null
    : requireDate(record.paidAt, "fee.paidAt");
  let payments = Array.isArray(record.payments)
    ? record.payments.map(parseFeePayment)
    : [];
  if (payments.length === 0 && legacyStatus === "paid" && legacyPaidAt) {
    payments = [{
      id: createId(),
      amount,
      method: "other",
      paidAt: legacyPaidAt,
      receiptNumber: requireId(record.id, "fee.id"),
    }];
  }
  const paid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  if (paid > Number(amount) - Number(discount) + 0.005) {
    invalid("Fee payments cannot exceed the amount after discount.");
  }
  const status: FeeStatus = paid + 0.005 >= Number(amount) - Number(discount)
    ? "paid"
    : "unpaid";
  const paidAt = status === "paid"
    ? payments.reduce<string | null>((latest, payment) => !latest || payment.paidAt > latest ? payment.paidAt : latest, null)
    : null;
  const planFrequency = record.planFrequency === undefined
    ? "one-time"
    : record.planFrequency;
  if (!["one-time", "monthly", "six-month-emi", "yearly"].includes(String(planFrequency))) {
    invalid("fee.planFrequency is invalid.");
  }
  return {
    id: requireId(record.id, "fee.id"),
    studentId: requireId(record.studentId, "fee.studentId"),
    description: requireText(record.description, "fee.description"),
    amount,
    status,
    createdAt: requireDate(record.createdAt, "fee.createdAt"),
    paidAt,
    dueDate: optionalDateOnly(record.dueDate, "fee.dueDate"),
    discount,
    planFrequency: planFrequency as FeePlanFrequency,
    payments,
  };
}

function parseState(value: unknown): AdminDataState {
  const record = requireRecord(value, "admin data");
  const state: AdminDataState = {
    profiles: requireArray(record.profiles, "profiles").map(parseProfile),
    userRoles: requireArray(record.userRoles, "userRoles").map(parseRoleRecord),
    inquiries: requireArray(record.inquiries, "inquiries").map(parseInquiry),
    courses: requireArray(record.courses, "courses").map(parseCourse),
    batches: requireArray(record.batches, "batches").map(parseBatch),
    teacherBatchAssignments: requireArray(
      record.teacherBatchAssignments,
      "teacherBatchAssignments",
    ).map(parseAssignment),
    enrollments: requireArray(record.enrollments, "enrollments").map(parseEnrollment),
    attendanceSessions: requireArray(
      record.attendanceSessions,
      "attendanceSessions",
    ).map(parseAttendanceSession),
    attendanceRecords: requireArray(
      record.attendanceRecords,
      "attendanceRecords",
    ).map(parseAttendanceRecord),
    feeRecords: requireArray(record.feeRecords, "feeRecords").map(parseFeeRecord),
    examTypes: requireArray(record.examTypes, "examTypes").map(parseExamType),
    exams: requireArray(record.exams, "exams").map(parseExam),
    examResultReferences: requireArray(
      record.examResultReferences,
      "examResultReferences",
    ).map(parseExamResultReference),
  };

  validateRelations(state);
  return state;
}

function assertUnique(values: string[], label: string) {
  if (new Set(values).size !== values.length) invalid(`${label} must be unique.`);
}

function validateRelations(state: AdminDataState) {
  assertUnique(state.profiles.map(({ id }) => id), "profile IDs");
  assertUnique(state.userRoles.map(({ userId }) => userId), "user role user IDs");
  assertUnique(state.inquiries.map(({ id }) => id), "inquiry IDs");
  assertUnique(state.courses.map(({ id }) => id), "course IDs");
  assertUnique(state.batches.map(({ id }) => id), "batch IDs");
  assertUnique(state.enrollments.map(({ id }) => id), "enrollment IDs");
  assertUnique(
    state.enrollments.map(
      ({ studentId, batchId }) => `${studentId}:${batchId}`,
    ),
    "student/batch enrollments",
  );
  assertUnique(
    state.attendanceSessions.map(({ id }) => id),
    "attendance session IDs",
  );
  assertUnique(
    state.attendanceRecords.map(({ id }) => id),
    "attendance record IDs",
  );
  assertUnique(state.feeRecords.map(({ id }) => id), "fee record IDs");
  assertUnique(state.examTypes.map(({ id }) => id), "exam type IDs");
  assertUnique(state.exams.map(({ id }) => id), "exam IDs");
  assertUnique(
    state.examResultReferences.map(({ examId, studentId }) => `${examId}:${studentId}`),
    "exam/student result references",
  );

  const profileIds = new Set(state.profiles.map(({ id }) => id));
  const roleByUserId = new Map(
    state.userRoles.map(({ userId, role }) => [userId, role]),
  );
  const courseIds = new Set(state.courses.map(({ id }) => id));
  const batchIds = new Set(state.batches.map(({ id }) => id));
  const examTypeIds = new Set(state.examTypes.map(({ id }) => id));
  const examIds = new Set(state.exams.map(({ id }) => id));
  const studentIds = new Set(
    state.userRoles
      .filter(({ role }) => role === "Student")
      .map(({ userId }) => userId),
  );
  const attendanceSessionsById = new Map(
    state.attendanceSessions.map((session) => [session.id, session]),
  );

  for (const role of state.userRoles) {
    if (!profileIds.has(role.userId)) invalid("A user role references a missing profile.");
  }
  for (const inquiry of state.inquiries) {
    if (
      inquiry.studentId !== null &&
      roleByUserId.get(inquiry.studentId) !== "Student"
    ) {
      invalid("An inquiry must reference an existing Student profile.");
    }
  }
  for (const batch of state.batches) {
    if (batch.courseId && !courseIds.has(batch.courseId)) {
      invalid("A batch must reference an existing Academic Class.");
    }
  }

  const assignmentPairs = state.teacherBatchAssignments.map(
    ({ teacherId, batchId }) => `${teacherId}:${batchId}`,
  );
  assertUnique(assignmentPairs, "teacher/batch assignments");
  for (const assignment of state.teacherBatchAssignments) {
    if (
      roleByUserId.get(assignment.teacherId) !== "Teacher" ||
      !batchIds.has(assignment.batchId)
    ) {
      invalid("A teacher assignment must reference an existing Teacher and batch.");
    }
  }
  for (const enrollment of state.enrollments) {
    if (
      roleByUserId.get(enrollment.studentId) !== "Student" ||
      !batchIds.has(enrollment.batchId)
    ) {
      invalid("An enrollment must reference an existing Student and batch.");
    }
  }
  assertUnique(
    state.attendanceSessions.map(({ batchId, date }) => `${batchId}:${date}`),
    "batch/date attendance sessions",
  );
  for (const session of state.attendanceSessions) {
    if (!batchIds.has(session.batchId)) {
      invalid("An attendance session must reference an existing Batch.");
    }
  }
  assertUnique(
    state.attendanceRecords.map(
      ({ sessionId, studentId }) => `${sessionId}:${studentId}`,
    ),
    "attendance session/student records",
  );
  for (const attendanceRecord of state.attendanceRecords) {
    if (
      !attendanceSessionsById.has(attendanceRecord.sessionId) ||
      roleByUserId.get(attendanceRecord.studentId) !== "Student"
    ) {
      invalid(
        "An attendance record must reference an existing session and Student.",
      );
    }
  }
  for (const fee of state.feeRecords) {
    if (!studentIds.has(fee.studentId)) {
      invalid("A fee record must reference an existing Student.");
    }
  }
  for (const exam of state.exams) {
    if (
      !examTypeIds.has(exam.examTypeId) ||
      (exam.batchId !== null && !batchIds.has(exam.batchId)) ||
      (exam.courseId !== "" && !courseIds.has(exam.courseId))
    ) {
      invalid("An Exam must reference an existing Exam Type and any selected Batch.");
    }
  }
  for (const resultReference of state.examResultReferences) {
    if (
      !examIds.has(resultReference.examId) ||
      roleByUserId.get(resultReference.studentId) !== "Student"
    ) {
      invalid(
        "An Exam result reference must link an existing Exam and Student.",
      );
    }
  }
}

function createId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function findById<T extends IdentifiedRecord>(records: T[], id: string, label: string) {
  const record = records.find((item) => item.id === id);
  if (!record) throw new AdminDataError("not-found", `${label} was not found.`);
  return record;
}

function createRecordCrud<T extends IdentifiedRecord, CreateInput, UpdateInput>(
  collection: DataCollection,
  listFor: (state: AdminDataState) => T[],
  createRecord: (input: CreateInput, now: string) => T,
  updateRecord: (record: T, input: UpdateInput) => T,
  beforeDelete: (record: T, state: AdminDataState) => void,
  read: () => AdminDataState,
  mutate: <R>(operation: (state: AdminDataState) => R) => R,
  beforeUpdate?: (
    record: T,
    updated: T,
    state: AdminDataState,
  ) => void,
): CrudService<T, CreateInput, UpdateInput> {
  return {
    list: () => listFor(read()).map((record) => ({ ...record })),
    get: (id) => ({ ...findById(listFor(read()), id, collection) }),
    create: (input) =>
      mutate((state) => {
        const record = createRecord(input, new Date().toISOString());
        const records = listFor(state);
        if (records.some((item) => item.id === record.id)) {
          throw new AdminDataError("duplicate", `${collection} ID already exists.`);
        }
        records.push(record);
        return { ...record };
      }),
    update: (id, input) =>
      mutate((state) => {
        const records = listFor(state);
        const index = records.findIndex((record) => record.id === id);
        if (index < 0) throw new AdminDataError("not-found", `${collection} was not found.`);
        const updated = updateRecord(records[index], input);
        beforeUpdate?.(records[index], updated, state);
        records[index] = updated;
        return { ...records[index] };
      }),
    delete: (id) =>
      mutate((state) => {
        const records = listFor(state);
        const index = records.findIndex((record) => record.id === id);
        if (index < 0) throw new AdminDataError("not-found", `${collection} was not found.`);
        beforeDelete(records[index], state);
        records.splice(index, 1);
      }),
  };
}

function roleFor(state: AdminDataState, userId: string) {
  return state.userRoles.find((record) => record.userId === userId)?.role;
}

function profileForRole(
  state: AdminDataState,
  userId: string,
  role: "Student" | "Teacher",
) {
  if (roleFor(state, userId) !== role) {
    throw new AdminDataError("not-found", `${role} was not found.`);
  }
  return findById(state.profiles, userId, role);
}

function assertNoProfileReferences(
  state: AdminDataState,
  profile: PersonRecord,
  role: "Student" | "Teacher",
  hasAdditionalReferences = false,
) {
  const referenced =
    role === "Student"
      ? state.enrollments.some(({ studentId }) => studentId === profile.id) ||
        state.inquiries.some(({ studentId }) => studentId === profile.id) ||
        state.feeRecords.some(({ studentId }) => studentId === profile.id) ||
        state.attendanceRecords.some(
          ({ studentId }) => studentId === profile.id,
        ) ||
        state.examResultReferences.some(
          ({ studentId }) => studentId === profile.id,
        ) ||
        hasAdditionalReferences
      : state.teacherBatchAssignments.some(
          ({ teacherId }) => teacherId === profile.id,
        );
  if (referenced) {
    throw new AdminDataError(
      "relationship-conflict",
      `Remove related records before deleting this ${role}.`,
    );
  }
}

function createPersonCrud(
  role: "Student" | "Teacher",
  read: () => AdminDataState,
  mutate: <R>(operation: (state: AdminDataState) => R) => R,
  hasAdditionalReferences?: (
    state: AdminDataState,
    profile: PersonRecord,
  ) => boolean,
): CrudService<PersonRecord, CreatePersonInput, UpdatePersonInput> {
  const listForRole = (state: AdminDataState) => {
    const userIds = new Set(
      state.userRoles
        .filter((userRole) => userRole.role === role)
        .map(({ userId }) => userId),
    );
    return state.profiles.filter(({ id }) => userIds.has(id));
  };
  const assertPrimaryCourseExists = (
    state: AdminDataState,
    profile: PersonRecord,
  ) => {
    if (
      role === "Student" &&
      profile.primaryCourseId &&
      !state.courses.some(({ id }) => id === profile.primaryCourseId)
    ) {
      invalid("profile.primaryCourseId must reference an existing Course.");
    }
  };

  return {
    list: () => listForRole(read()).map((record) => ({ ...record })),
    get: (id) => ({ ...profileForRole(read(), id, role) }),
    create: (input) =>
      mutate((state) => {
        const profile = parseProfile({
          ...input,
          id: createId(),
          accountState: input.accountState ?? "invited",
          createdAt: new Date().toISOString(),
        });
        assertPrimaryCourseExists(state, profile);
        if (state.profiles.some(({ id }) => id === profile.id)) {
          throw new AdminDataError("duplicate", "Profile ID already exists.");
        }
        state.profiles.push(profile);
        state.userRoles.push({
          userId: profile.id,
          role,
          createdAt: profile.createdAt,
        });
        return { ...profile };
      }),
    update: (id, input) =>
      mutate((state) => {
        const current = profileForRole(state, id, role);
        const updated = parseProfile({ ...current, ...input, id });
        assertPrimaryCourseExists(state, updated);
        const index = state.profiles.findIndex((profile) => profile.id === id);
        state.profiles[index] = updated;
        return { ...updated };
      }),
    delete: (id) =>
      mutate((state) => {
        const profile = profileForRole(state, id, role);
        assertNoProfileReferences(
          state,
          profile,
          role,
          hasAdditionalReferences?.(state, profile),
        );
        state.profiles = state.profiles.filter(({ id: profileId }) => profileId !== id);
        state.userRoles = state.userRoles.filter(({ userId }) => userId !== id);
      }),
  };
}

export function createAdminDataService(
  storage: KeyValueStorage,
): AdminDataService {
  const read = () => {
    let storedValue: string | null;
    try {
      storedValue = storage.getItem(ADMIN_DATA_STORAGE_KEY);
    } catch {
      throw new AdminDataError("storage-read-failed", "Unable to read local Admin data.");
    }

    if (storedValue === null) {
      const seed = createDemoAdminData();
      write(seed);
      markDemoTrainingSeedApplied();
      return ensureTeacherDashboardDemoSeed(seed);
    }

    let envelope: unknown;
    try {
      envelope = JSON.parse(storedValue);
    } catch {
      throw new AdminDataError(
        "corrupt-storage",
        "Local Admin data is not valid JSON; it was left unchanged.",
      );
    }

    if (!isRecord(envelope) || typeof envelope.version !== "number") {
      throw new AdminDataError(
        "corrupt-storage",
        "Local Admin data has an invalid versioned envelope.",
      );
    }
    if (
      Number.isInteger(envelope.version) &&
      envelope.version >= 1 &&
      envelope.version < ADMIN_DATA_SCHEMA_VERSION
    ) {
      if (!isRecord(envelope.data)) {
        throw new AdminDataError(
          "corrupt-storage",
          "Local Admin data has an invalid versioned payload.",
        );
      }
      const migratedState = parseState({
        ...envelope.data,
        attendanceSessions: envelope.data.attendanceSessions ?? [],
        attendanceRecords: envelope.data.attendanceRecords ?? [],
        feeRecords: envelope.data.feeRecords ?? [],
        examTypes: envelope.data.examTypes ?? [],
        exams: envelope.data.exams ?? [],
        examResultReferences: envelope.data.examResultReferences ?? [],
      });
      write(migratedState);
      return ensureTeacherDashboardDemoSeed(
        ensureDemoTrainingSeed(migratedState),
      );
    }
    if (envelope.version !== ADMIN_DATA_SCHEMA_VERSION) {
      throw new AdminDataError(
        "unsupported-version",
        `Local Admin data version ${envelope.version} is not supported.`,
      );
    }
    return ensureTeacherDashboardDemoSeed(
      ensureDemoTrainingSeed(parseState(envelope.data)),
    );
  };

  const write = (value: AdminDataState) => {
    const state = parseState(value);
    try {
      storage.setItem(
        ADMIN_DATA_STORAGE_KEY,
        JSON.stringify({ version: ADMIN_DATA_SCHEMA_VERSION, data: state }),
      );
    } catch {
      throw new AdminDataError(
        "storage-write-failed",
        "Unable to save local Admin data. Check browser storage availability.",
      );
    }
  };

  const markDemoTrainingSeedApplied = () => {
    try {
      storage.setItem(
        DEMO_TRAINING_SEED_VERSION_KEY,
        DEMO_TRAINING_SEED_VERSION,
      );
    } catch {
      throw new AdminDataError(
        "storage-write-failed",
        "Unable to record the local demo data seed version.",
      );
    }
  };

  const markTeacherDashboardDemoSeedApplied = () => {
    try {
      storage.setItem(
        TEACHER_DASHBOARD_SEED_VERSION_KEY,
        TEACHER_DASHBOARD_SEED_VERSION,
      );
    } catch {
      throw new AdminDataError(
        "storage-write-failed",
        "Unable to record the local Teacher dashboard demo data seed version.",
      );
    }
  };

  const ensureDemoTrainingSeed = (state: AdminDataState) => {
    let seedVersion: string | null;
    try {
      seedVersion = storage.getItem(DEMO_TRAINING_SEED_VERSION_KEY);
    } catch {
      throw new AdminDataError(
        "storage-read-failed",
        "Unable to read the local demo data seed version.",
      );
    }
    if (seedVersion === DEMO_TRAINING_SEED_VERSION) return state;

    const legacyCourseIds = new Set(state.courses.map(({ id }) => id));
    const linkedBatchCount = state.batches.filter(
      ({ courseId }) => Boolean(courseId),
    ).length;
    // Replace only the exact v4 local catalog and links approved for cleanup.
    const isApprovedLegacyCatalog =
      seedVersion === "4" &&
      state.courses.length === 18 &&
      state.batches.length === 12 &&
      linkedBatchCount === 12 &&
      state.batches.every(({ courseId }) => legacyCourseIds.has(courseId)) &&
      !state.profiles.some(
        ({ primaryCourseId }) =>
          primaryCourseId && legacyCourseIds.has(primaryCourseId),
      ) &&
      !state.exams.some(({ courseId }) => legacyCourseIds.has(courseId));
    const catalogState = isApprovedLegacyCatalog
      ? {
          ...state,
          courses: createDefaultAcademicClasses(demoCreatedAt),
          batches: state.batches.map((batch) => ({
            ...batch,
            courseId: "",
          })),
        }
      : state;
    const seededState = mergeDemoTrainingData(catalogState);
    const hasNewRecords =
      seededState.profiles.length !== state.profiles.length ||
      seededState.userRoles.length !== state.userRoles.length ||
      seededState.courses.length !== state.courses.length ||
      seededState.batches.length !== state.batches.length ||
      seededState.teacherBatchAssignments.length !==
        state.teacherBatchAssignments.length ||
      seededState.enrollments.length !== state.enrollments.length;
    const inquiriesWereAdded =
      seededState.inquiries.length !== state.inquiries.length;
    const inquiriesWereEnriched = seededState.inquiries.some((inquiry) => {
      const existing = state.inquiries.find(({ id }) => id === inquiry.id);
      return existing && (
        existing.grade !== inquiry.grade ||
        existing.board !== inquiry.board ||
        existing.medium !== inquiry.medium
      );
    });
    if (hasNewRecords || inquiriesWereAdded || inquiriesWereEnriched) {
      write(seededState);
    }
    markDemoTrainingSeedApplied();
    return seededState;
  };

  const ensureTeacherDashboardDemoSeed = (state: AdminDataState) => {
    let seedVersion: string | null;
    try {
      seedVersion = storage.getItem(TEACHER_DASHBOARD_SEED_VERSION_KEY);
    } catch {
      throw new AdminDataError(
        "storage-read-failed",
        "Unable to read the local Teacher dashboard demo seed version.",
      );
    }
    if (seedVersion === TEACHER_DASHBOARD_SEED_VERSION) return state;

    const seededState = mergeTeacherDashboardDemoData(state);
    if (!seededState) return state;
    const hasNewRecords =
      seededState.profiles.length !== state.profiles.length ||
      seededState.userRoles.length !== state.userRoles.length ||
      seededState.enrollments.length !== state.enrollments.length ||
      seededState.attendanceSessions.length !== state.attendanceSessions.length ||
      seededState.attendanceRecords.length !== state.attendanceRecords.length;
    if (hasNewRecords) write(seededState);
    markTeacherDashboardDemoSeedApplied();
    return seededState;
  };

  const mutate = <R>(operation: (state: AdminDataState) => R): R => {
    const state = read();
    const result = operation(state);
    write(state);
    return result;
  };

  const validateExamResults = (
    records: ExamResultRecord[],
    state: AdminDataState,
  ) => {
    assertUnique(records.map(({ id }) => id), "exam result IDs");
    assertUnique(
      records.map(({ examId, studentId }) => `${examId}:${studentId}`),
      "exam/student result records",
    );
    for (const result of records) {
      const exam = state.exams.find(({ id }) => id === result.examId);
      const batch = exam?.batchId
        ? state.batches.find(({ id }) => id === exam.batchId)
        : undefined;
      const enrolled = state.enrollments.some(
        ({ studentId, batchId }) =>
          studentId === result.studentId && batchId === exam?.batchId,
      );
      if (
        !exam ||
        !batch ||
        !enrolled ||
        roleFor(state, result.studentId) !== "Student" ||
        !Number.isFinite(exam.totalMarks) ||
        exam.totalMarks <= 0 ||
        (exam.courseId && batch.courseId !== exam.courseId) ||
        result.marksObtained > exam.totalMarks
      ) {
        throw new AdminDataError(
          "relationship-conflict",
          "Each result must match an existing Exam, its Batch, and an enrolled Student.",
        );
      }
    }
  };

  const readExamResults = (state = read()): ExamResultRecord[] => {
    let storedValue: string | null;
    try {
      storedValue = storage.getItem(EXAM_RESULTS_STORAGE_KEY);
    } catch {
      throw new AdminDataError(
        "storage-read-failed",
        "Unable to read local Exam results.",
      );
    }
    if (storedValue === null) return [];

    let envelope: unknown;
    try {
      envelope = JSON.parse(storedValue);
    } catch {
      throw new AdminDataError(
        "corrupt-storage",
        "Local Exam results are not valid JSON; they were left unchanged.",
      );
    }
    if (!isRecord(envelope) || !Array.isArray(envelope.records)) {
      throw new AdminDataError(
        "corrupt-storage",
        "Local Exam results have an invalid versioned envelope.",
      );
    }
    if (envelope.version !== EXAM_RESULTS_STORAGE_VERSION) {
      throw new AdminDataError(
        "unsupported-version",
        `Local Exam results version ${String(envelope.version)} is not supported.`,
      );
    }
    const records = envelope.records.map(parseExamResultRecord);
    validateExamResults(records, state);
    return records;
  };

  const writeExamResults = (
    records: ExamResultRecord[],
    state: AdminDataState,
  ) => {
    validateExamResults(records, state);
    try {
      storage.setItem(
        EXAM_RESULTS_STORAGE_KEY,
        JSON.stringify({
          version: EXAM_RESULTS_STORAGE_VERSION,
          records,
        }),
      );
    } catch {
      throw new AdminDataError(
        "storage-write-failed",
        "Unable to save local Exam results.",
      );
    }
  };

  const getEligibleExamStudents = (state: AdminDataState, examId: string) => {
    const exam = findById(state.exams, examId, "Exam");
    if (!exam.batchId || !Number.isFinite(exam.totalMarks) || exam.totalMarks <= 0) {
      return [];
    }
    const batch = state.batches.find(({ id }) => id === exam.batchId);
    if (!batch || (exam.courseId && batch.courseId !== exam.courseId)) return [];
    return state.enrollments
      .filter(({ batchId }) => batchId === exam.batchId)
      .flatMap(({ studentId }) => {
        const student = state.profiles.find(({ id }) => id === studentId);
        if (
          roleFor(state, studentId) !== "Student" ||
          student?.accountState !== "active"
        ) {
          return [];
        }
        return student ? [{ ...student }] : [];
      });
  };

  const examResults: AdminDataService["examResults"] = {
    listReferences: () => {
      const state = read();
      const references = [
        ...state.examResultReferences,
        ...readExamResults(state).map(({ examId, studentId }) => ({
          examId,
          studentId,
        })),
      ];
      return references.filter(
        (reference, index) =>
          references.findIndex(
            (item) =>
              item.examId === reference.examId &&
              item.studentId === reference.studentId,
          ) === index,
      );
    },
    list: () => readExamResults().map((record) => ({ ...record })),
    listPublishedForStudent: (studentId) => {
      const state = read();
      const validStudentId = requireId(studentId, "examResult.studentId");
      if (roleFor(state, validStudentId) !== "Student") return [];
      return readExamResults(state)
        .filter(
          (record) =>
            record.studentId === validStudentId && record.status === "published",
        )
        .map((record) => ({ ...record }));
    },
    listEligibleStudents: (examId) =>
      getEligibleExamStudents(read(), requireId(examId, "examResult.examId")),
    saveDraft: (input) => {
      const state = read();
      const examId = requireId(input.examId, "examResult.examId");
      const studentId = requireId(input.studentId, "examResult.studentId");
      if (
        typeof input.marksObtained !== "number" ||
        !Number.isFinite(input.marksObtained) ||
        input.marksObtained < 0
      ) {
        throw new AdminDataError(
          "validation-failed",
          "Marks must be a nonnegative number.",
        );
      }
      const exam = findById(state.exams, examId, "Exam");
      const eligible = getEligibleExamStudents(state, examId).some(
        ({ id }) => id === studentId,
      );
      if (!eligible) {
        throw new AdminDataError(
          "relationship-conflict",
          "Only an active Student enrolled in the Exam's Batch can receive marks.",
        );
      }
      if (input.marksObtained > exam.totalMarks) {
        throw new AdminDataError(
          "validation-failed",
          "Marks cannot exceed the Exam's total marks.",
        );
      }
      const records = readExamResults(state);
      const index = records.findIndex(
        (record) =>
          record.examId === examId && record.studentId === studentId,
      );
      const now = new Date().toISOString();
      const existing = index >= 0 ? records[index] : undefined;
      if (existing?.status === "published") {
        throw new AdminDataError(
          "relationship-conflict",
          "Published results cannot be edited.",
        );
      }
      const updated = parseExamResultRecord({
        id: existing?.id ?? createId(),
        examId,
        studentId,
        marksObtained: input.marksObtained,
        status: "draft",
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        publishedAt: null,
      });
      if (index >= 0) records[index] = updated;
      else records.push(updated);
      writeExamResults(records, state);
      return { ...updated };
    },
    publish: (id) => {
      const state = read();
      const validId = requireId(id, "examResult.id");
      const records = readExamResults(state);
      const index = records.findIndex(({ id: recordId }) => recordId === validId);
      if (index < 0) {
        throw new AdminDataError("not-found", "Exam result was not found.");
      }
      const existing = records[index];
      if (existing.status === "published") {
        throw new AdminDataError(
          "relationship-conflict",
          "Published results cannot be changed.",
        );
      }
      if (
        !getEligibleExamStudents(state, existing.examId).some(
          ({ id: studentId }) => studentId === existing.studentId,
        )
      ) {
        throw new AdminDataError(
          "relationship-conflict",
          "Only an active, currently enrolled Student's result can be published.",
        );
      }
      const published = parseExamResultRecord({
        ...existing,
        status: "published",
        updatedAt: new Date().toISOString(),
        publishedAt: new Date().toISOString(),
      });
      records[index] = published;
      writeExamResults(records, state);
      return { ...published };
    },
  };

  const inquiries = createRecordCrud(
    "inquiries",
    (state) => state.inquiries,
    (input: CreateInquiryInput, createdAt): InquiryRecord =>
      parseInquiry({
        status: "new",
        ...input,
        id: createId(),
        studentId: null,
        createdAt,
      }),
    (record, input: UpdateInquiryInput) => parseInquiry({ ...record, ...input }),
    () => undefined,
    read,
    mutate,
  ) as AdminDataService["inquiries"];

  inquiries.linkStudent = (inquiryId, studentId) =>
    mutate((state) => {
      const inquiry = findById(state.inquiries, inquiryId, "Inquiry");
      if (roleFor(state, studentId) !== "Student") {
        throw new AdminDataError(
          "relationship-conflict",
          "The inquiry can only link to an existing Student.",
        );
      }
      if (inquiry.studentId && inquiry.studentId !== studentId) {
        throw new AdminDataError(
          "relationship-conflict",
          "This inquiry is already linked to a different Student.",
        );
      }
      inquiry.studentId = studentId;
      return { ...inquiry };
    });

  inquiries.convertToStudent = (inquiryId) =>
    mutate((state) => {
      const inquiry = findById(state.inquiries, inquiryId, "Inquiry");
      if (inquiry.studentId) {
        inquiry.status = "converted";
        return { ...profileForRole(state, inquiry.studentId, "Student") };
      }

      const student = parseProfile({
        id: createId(),
        displayName: inquiry.contactName,
        email: inquiry.email,
        phone: inquiry.phone,
        gender: inquiry.gender,
        guardianName: inquiry.guardianName,
        guardianEmail: inquiry.guardianEmail,
        guardianPhone: inquiry.guardianPhone,
        guardians: inquiry.guardianName
          ? [
              {
                id: createId(),
                name: inquiry.guardianName,
                relation: inquiry.guardianRelation || "Guardian",
                phone: inquiry.guardianPhone,
                email: inquiry.guardianEmail,
                occupation: "",
                isPrimaryContact: true,
                canPickup: false,
              },
            ]
          : [],
        currentSchool: inquiry.school,
        currentClass: inquiry.grade,
        educationBoard: inquiry.board,
        medium: inquiry.medium,
        accountState: "invited",
        createdAt: new Date().toISOString(),
      });
      state.profiles.push(student);
      state.userRoles.push({
        userId: student.id,
        role: "Student",
        createdAt: student.createdAt,
      });
      inquiry.studentId = student.id;
      inquiry.status = "converted";
      return { ...student };
    });

  read();

  return {
    inquiries,
    students: createPersonCrud(
      "Student",
      read,
      mutate,
      (state, student) =>
        readExamResults(state).some(
          (result) => result.studentId === student.id,
        ),
    ),
    teachers: createPersonCrud("Teacher", read, mutate),
    courses: createRecordCrud(
      "courses",
      (state) => state.courses,
      (input: CreateCourseInput, createdAt): CourseRecord =>
        parseCourse({ ...input, id: createId(), createdAt }),
      (record, input: UpdateCourseInput) => parseCourse({ ...record, ...input }),
      (course, state) => {
        if (
          state.profiles.some(
            (profile) =>
              profile.primaryCourseId === course.id &&
              state.userRoles.some(
                (userRole) =>
                  userRole.userId === profile.id && userRole.role === "Student",
              ),
          ) ||
          state.batches.some((batch) => batch.courseId === course.id) ||
          state.exams.some((exam) => exam.courseId === course.id)
        ) {
          throw new AdminDataError(
            "relationship-conflict",
            "Remove related Students, batches, and Exams before removing this Academic Class.",
          );
        }
      },
      read,
      mutate,
    ),
    examTypes: createRecordCrud(
      "exam types",
      (state) => state.examTypes,
      (input: CreateExamTypeInput, createdAt): ExamTypeRecord =>
        parseExamType({ ...input, id: createId(), createdAt }),
      (record, input: UpdateExamTypeInput) =>
        parseExamType({ ...record, ...input }),
      (examType, state) => {
        if (state.exams.some((exam) => exam.examTypeId === examType.id)) {
          throw new AdminDataError(
            "relationship-conflict",
            "This Exam Type is used by Exams and cannot be deleted.",
          );
        }
      },
      read,
      mutate,
    ),
    exams: createRecordCrud(
      "exams",
      (state) => state.exams,
      (input: CreateExamInput, createdAt): ExamRecord =>
        parseExam({ ...input, id: createId(), createdAt }),
      (record, input: UpdateExamInput) =>
        parseExam({ ...record, ...input }),
      (exam, state) => {
        if (
          state.examResultReferences.some(
            (reference) => reference.examId === exam.id,
          ) ||
          readExamResults(state).some((result) => result.examId === exam.id)
        ) {
          throw new AdminDataError(
            "relationship-conflict",
            "This Exam has result references and cannot be deleted.",
          );
        }
      },
      read,
      mutate,
      (exam, updated, state) => {
        const hasResults = readExamResults(state).some(
          (result) => result.examId === exam.id,
        );
        if (
          hasResults &&
          (exam.batchId !== updated.batchId ||
            exam.courseId !== updated.courseId ||
            exam.totalMarks !== updated.totalMarks)
        ) {
          throw new AdminDataError(
            "relationship-conflict",
            "An Exam's Batch, Course, and total marks cannot change after result entry.",
          );
        }
      },
    ),
    examResults,
    batches: createRecordCrud(
      "batches",
      (state) => state.batches,
      (input: CreateBatchInput, createdAt): BatchRecord =>
        parseBatch({ ...input, id: createId(), createdAt }),
      (record, input: UpdateBatchInput) => parseBatch({ ...record, ...input }),
      (batch, state) => {
        if (
          state.teacherBatchAssignments.some(
            (assignment) => assignment.batchId === batch.id,
          ) ||
          state.enrollments.some((enrollment) => enrollment.batchId === batch.id) ||
          state.attendanceSessions.some((session) => session.batchId === batch.id) ||
          state.exams.some((exam) => exam.batchId === batch.id)
        ) {
          throw new AdminDataError(
            "relationship-conflict",
            "Remove related assignments, enrollments, attendance sessions, and Exams before deleting this Batch.",
          );
        }
      },
      read,
      mutate,
    ),
    teacherBatchAssignments: {
      list: () => read().teacherBatchAssignments.map((record) => ({ ...record })),
      assign: (teacherId, batchId) =>
        mutate((state) => {
          if (roleFor(state, teacherId) !== "Teacher") {
            throw new AdminDataError(
              "relationship-conflict",
              "Assignments require an existing Teacher.",
            );
          }
          if (!state.batches.some((batch) => batch.id === batchId)) {
            throw new AdminDataError(
              "relationship-conflict",
              "Assignments require an existing Batch.",
            );
          }
          const existing = state.teacherBatchAssignments.find(
            (record) =>
              record.teacherId === teacherId && record.batchId === batchId,
          );
          if (existing) return { ...existing };

          const assignment = parseAssignment({
            teacherId,
            batchId,
            createdAt: new Date().toISOString(),
          });
          state.teacherBatchAssignments.push(assignment);
          return { ...assignment };
        }),
      remove: (teacherId, batchId) =>
        mutate((state) => {
          const index = state.teacherBatchAssignments.findIndex(
            (record) =>
              record.teacherId === teacherId && record.batchId === batchId,
          );
          if (index < 0) {
            throw new AdminDataError(
              "not-found",
              "Teacher/batch assignment was not found.",
            );
          }
          state.teacherBatchAssignments.splice(index, 1);
        }),
    },
    enrollments: {
      list: () => read().enrollments.map((record) => ({ ...record })),
      create: (studentId, batchId) =>
        mutate((state) => {
          if (roleFor(state, studentId) !== "Student") {
            throw new AdminDataError(
              "relationship-conflict",
              "Enrollments require an existing Student.",
            );
          }
          if (!state.batches.some((batch) => batch.id === batchId)) {
            throw new AdminDataError(
              "relationship-conflict",
              "Enrollments require an existing Batch.",
            );
          }
          const existing = state.enrollments.find(
            (enrollment) =>
              enrollment.studentId === studentId &&
              enrollment.batchId === batchId,
          );
          if (existing) return { ...existing };

          const enrollment = parseEnrollment({
            id: createId(),
            studentId,
            batchId,
            createdAt: new Date().toISOString(),
          });
          state.enrollments.push(enrollment);
          return { ...enrollment };
        }),
      delete: (id) =>
        mutate((state) => {
          const index = state.enrollments.findIndex(
            (enrollment) => enrollment.id === id,
          );
          if (index < 0) {
            throw new AdminDataError("not-found", "Enrollment was not found.");
          }
          const enrollment = state.enrollments[index];
          if (
            readExamResults(state).some((result) => {
              const exam = state.exams.find(({ id: examId }) => examId === result.examId);
              return (
                result.studentId === enrollment.studentId &&
                exam?.batchId === enrollment.batchId
              );
            })
          ) {
            throw new AdminDataError(
              "relationship-conflict",
              "An enrollment linked to Exam results cannot be removed.",
            );
          }
          state.enrollments.splice(index, 1);
        }),
    },
    attendanceSessions: {
      list: () => read().attendanceSessions.map((session) => ({ ...session })),
      get: (id) => ({
        ...findById(read().attendanceSessions, id, "Attendance session"),
      }),
      create: (input) =>
        mutate((state) => {
          const batchId = requireId(input.batchId, "attendanceSession.batchId");
          const date = requireDateOnly(input.date, "attendanceSession.date");
          if (!state.batches.some((batch) => batch.id === batchId)) {
            throw new AdminDataError(
              "relationship-conflict",
              "An attendance session requires an existing Batch.",
            );
          }
          if (
            state.attendanceSessions.some(
              (session) => session.batchId === batchId && session.date === date,
            )
          ) {
            throw new AdminDataError(
              "duplicate",
              "An attendance session already exists for this Batch and date.",
            );
          }
          const session = parseAttendanceSession({
            id: createId(),
            ...input,
            batchId,
            date,
            createdAt: new Date().toISOString(),
          });
          state.attendanceSessions.push(session);
          return { ...session };
        }),
    },
    attendanceRecords: {
      list: () => read().attendanceRecords.map((record) => ({ ...record })),
      saveForSession: (sessionId, marks) =>
        mutate((state) => {
          const session = findById(
            state.attendanceSessions,
            sessionId,
            "Attendance session",
          );
          if (!Array.isArray(marks)) {
            invalid("Attendance marks must be an array.");
          }

          const seenStudentIds = new Set<string>();
          const parsedMarks = marks.map(({ studentId, status }) => {
            const validStudentId = requireId(
              studentId,
              "attendanceRecord.studentId",
            );
            if (seenStudentIds.has(validStudentId)) {
              throw new AdminDataError(
                "duplicate",
                "A Student can only be marked once per attendance session.",
              );
            }
            seenStudentIds.add(validStudentId);
            return {
              studentId: validStudentId,
              status: parseAttendanceStatus(status),
            };
          });
          const enrolledStudentIds = new Set(
            state.enrollments
              .filter(({ batchId }) => batchId === session.batchId)
              .map(({ studentId }) => studentId),
          );
          for (const mark of parsedMarks) {
            if (
              roleFor(state, mark.studentId) !== "Student" ||
              !enrolledStudentIds.has(mark.studentId)
            ) {
              throw new AdminDataError(
                "relationship-conflict",
                "Attendance can only be marked for Students enrolled in the session's Batch.",
              );
            }
          }

          const savedAt = new Date().toISOString();
          return parsedMarks.map((mark) => {
            const existing = state.attendanceRecords.find(
              (record) =>
                record.sessionId === session.id &&
                record.studentId === mark.studentId,
            );
            if (existing) {
              existing.status = mark.status;
              return { ...existing };
            }
            const attendanceRecord = parseAttendanceRecord({
              id: createId(),
              sessionId: session.id,
              ...mark,
              createdAt: savedAt,
            });
            state.attendanceRecords.push(attendanceRecord);
            return { ...attendanceRecord };
          });
        }),
    },
    fees: {
      list: () => read().feeRecords.map((record) => ({ ...record })),
      listForStudent: (studentId) => {
        const validStudentId = requireId(studentId, "fee.studentId");
        const state = read();
        profileForRole(state, validStudentId, "Student");
        return state.feeRecords
          .filter((record) => record.studentId === validStudentId)
          .map((record) => ({ ...record }));
      },
      create: (studentId, input) =>
        mutate((state) => {
          const validStudentId = requireId(studentId, "fee.studentId");
          profileForRole(state, validStudentId, "Student");
          const fee = parseFeeRecord({
            id: createId(),
            studentId: validStudentId,
            description: input.description,
            amount: input.amount,
            status: "unpaid",
            createdAt: new Date().toISOString(),
            paidAt: null,
            dueDate: input.dueDate ?? "",
            discount: input.discount ?? "0",
            planFrequency: input.planFrequency ?? "one-time",
            payments: [],
          });
          state.feeRecords.push(fee);
          return { ...fee };
        }),
      update: (id, input) =>
        mutate((state) => {
          const fee = findById(state.feeRecords, requireId(id, "fee.id"), "Fee record");
          const updated = parseFeeRecord({ ...fee, ...input });
          const index = state.feeRecords.findIndex(({ id: feeId }) => feeId === fee.id);
          state.feeRecords[index] = updated;
          return { ...updated, payments: updated.payments.map((payment) => ({ ...payment })) };
        }),
      recordPayment: (id, input) =>
        mutate((state) => {
          const fee = findById(
            state.feeRecords,
            requireId(id, "fee.id"),
            "Fee record",
          );
          const paymentAmount = Number(requireDecimalAmount(input.amount, "feePayment.amount"));
          const feeBalance = Number(fee.amount) - Number(fee.discount) - fee.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
          if (paymentAmount <= 0 || paymentAmount > feeBalance + 0.005) {
            throw new AdminDataError("validation-failed", "Payment must be greater than zero and no more than the outstanding fee balance.");
          }
          const paidAt = new Date().toISOString();
          const payment = parseFeePayment({
            id: createId(),
            amount: input.amount,
            method: input.method,
            paidAt,
            receiptNumber: `RCP-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          });
          fee.payments.push(payment);
          const paid = fee.payments.reduce((sum, item) => sum + Number(item.amount), 0);
          fee.status = paid + 0.005 >= Number(fee.amount) - Number(fee.discount) ? "paid" : "unpaid";
          fee.paidAt = fee.status === "paid" ? paidAt : null;
          return { ...fee, payments: fee.payments.map((item) => ({ ...item })) };
        }),
      confirmPayment: (id) =>
        mutate((state) => {
          const fee = findById(
            state.feeRecords,
            requireId(id, "fee.id"),
            "Fee record",
          );
          if (fee.status === "paid") {
            throw new AdminDataError(
              "relationship-conflict",
              "Payment has already been recorded for this fee.",
            );
          }
          const outstanding = Number(fee.amount) - Number(fee.discount) - fee.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
          const paidAt = new Date().toISOString();
          fee.payments.push(parseFeePayment({
            id: createId(),
            amount: outstanding.toFixed(2),
            method: "other",
            paidAt,
            receiptNumber: `RCP-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          }));
          fee.status = "paid";
          fee.paidAt = paidAt;
          return { ...fee, payments: fee.payments.map((item) => ({ ...item })) };
        }),
      delete: (id) =>
        mutate((state) => {
          const validId = requireId(id, "fee.id");
          const index = state.feeRecords.findIndex(
            (record) => record.id === validId,
          );
          if (index < 0) {
            throw new AdminDataError("not-found", "Fee record was not found.");
          }
          if (state.feeRecords[index].payments.length > 0) {
            throw new AdminDataError(
              "relationship-conflict",
              "Fee records with payments cannot be deleted.",
            );
          }
          state.feeRecords.splice(index, 1);
        }),
    },
  };
}

export const DEMO_STUDENT_ADMISSION_NUMBER = "STU-DEMO-001";
export const DEMO_STUDENT_BATCH_CODE = "STU-DEMO-BATCH-001";
const DEMO_STUDENT_EMAIL = "student.demo@example.test";

export function ensureDemoStudentData(
  service: AdminDataService,
): { student: StudentRecord; course: CourseRecord; batch: BatchRecord } {
  const courses = service.courses.list();
  const course = courses.find(({ name }) => name === "Mathematics");
  if (!course) {
    throw new AdminDataError(
      "not-found",
      "The existing demo Mathematics course is unavailable.",
    );
  }

  const demoBatches = service.batches
    .list()
    .filter(
      ({ code }) =>
        code === DEMO_STUDENT_BATCH_CODE ||
        code.startsWith(`${DEMO_STUDENT_BATCH_CODE}-`),
    );
  if (
    demoBatches.filter(({ code }) => code === DEMO_STUDENT_BATCH_CODE).length > 1
  ) {
    throw new AdminDataError("duplicate", "The Student demo Batch code is duplicated.");
  }
  const preferredBatch = demoBatches.find(
    ({ code }) => code === DEMO_STUDENT_BATCH_CODE,
  );
  if (preferredBatch && preferredBatch.courseId !== course.id) {
    throw new AdminDataError(
      "relationship-conflict",
      "The Student demo Batch is assigned to a different course.",
    );
  }
  const teacherBatchIds = new Set(
    service.teacherBatchAssignments.list().map(({ batchId }) => batchId),
  );
  const existingDemoStudent = service.students.list().find(
    ({ admissionNumber }) => admissionNumber === DEMO_STUDENT_ADMISSION_NUMBER,
  );
  const enrolledDemoBatchIds = new Set(
    service.enrollments
      .list()
      .filter(({ studentId }) => studentId === existingDemoStudent?.id)
      .map(({ batchId }) => batchId),
  );
  let batch =
    demoBatches.find(
      (candidate) =>
        candidate.courseId === course.id &&
        enrolledDemoBatchIds.has(candidate.id) &&
        !teacherBatchIds.has(candidate.id),
    ) ??
    (preferredBatch && !teacherBatchIds.has(preferredBatch.id)
      ? preferredBatch
      : undefined) ??
    demoBatches.find(
      (candidate) =>
        candidate.courseId === course.id &&
        !teacherBatchIds.has(candidate.id),
    );
  if (!batch && demoBatches.some(({ courseId }) => courseId !== course.id)) {
    throw new AdminDataError(
      "relationship-conflict",
      "A Student demo Batch is assigned to a different course.",
    );
  }

  const students = service.students.list();
  const matchingStudents = students.filter(
    ({ admissionNumber }) =>
      admissionNumber === DEMO_STUDENT_ADMISSION_NUMBER,
  );
  if (matchingStudents.length > 1) {
    throw new AdminDataError(
      "duplicate",
      "More than one Student uses the demo admission number.",
    );
  }

  let student = matchingStudents[0];
  if (!student) {
    const emailOwner = students.find(
      ({ email }) => email.trim().toLowerCase() === DEMO_STUDENT_EMAIL,
    );
    if (emailOwner) {
      throw new AdminDataError(
        "duplicate",
        "The demo Student email is already assigned to another Student.",
      );
    }

    student = service.students.create({
      displayName: "Avery Demo",
      email: DEMO_STUDENT_EMAIL,
      admissionNumber: DEMO_STUDENT_ADMISSION_NUMBER,
      currentSchool: "Demo Learning Center",
      currentClass: "Grade 8",
      accountState: "active",
    });
  }

  if (student.accountState !== "active") {
    throw new AdminDataError(
      "relationship-conflict",
      "The demo Student account is not active.",
    );
  }

  const demoBatchId = batch?.id;
  const hasDemoBatchEnrollment = Boolean(
    demoBatchId &&
      service.enrollments
        .list()
        .some(
          (enrollment) =>
            enrollment.studentId === student.id &&
            enrollment.batchId === demoBatchId,
        ),
  );
  const legacyTeacherEnrollments =
    !hasDemoBatchEnrollment && student
      ? service.enrollments
          .list()
          .filter(
            (enrollment) =>
              enrollment.studentId === student.id &&
              teacherBatchIds.has(enrollment.batchId),
          )
      : [];
  const preserveLegacyTeacherEnrollments =
    legacyTeacherEnrollments.length > 0 &&
    (
      service.inquiries.list().some(({ studentId }) => studentId === student.id) ||
      service.attendanceRecords
        .list()
        .some(({ studentId }) => studentId === student.id) ||
      service.fees.listForStudent(student.id).length > 0 ||
      service.examResults
        .listReferences()
        .some(({ studentId }) => studentId === student.id)
    );

  if (!batch) {
    const existingBatchCodes = new Set(
      service.batches.list().map(({ code }) => code),
    );
    const baseCode = `${DEMO_STUDENT_BATCH_CODE}-STUDENT-ONLY`;
    let isolatedBatchCode = baseCode;
    let suffix = 2;
    while (existingBatchCodes.has(isolatedBatchCode)) {
      isolatedBatchCode = `${baseCode}-${suffix}`;
      suffix += 1;
    }
    batch = service.batches.create({
      name: "Student demo batch",
      courseId: course.id,
      code: isolatedBatchCode,
      description: "Development-only Student demo Batch; not assigned to a Teacher.",
    });
  }

  for (const enrollment of legacyTeacherEnrollments) {
    if (!preserveLegacyTeacherEnrollments) {
      service.enrollments.delete(enrollment.id);
    }
  }

  const enrollmentExists = service.enrollments
    .list()
    .some(
      (enrollment) =>
        enrollment.studentId === student.id && enrollment.batchId === batch.id,
    );
  if (!enrollmentExists) {
    service.enrollments.create(student.id, batch.id);
  }

  return { student, course, batch };
}
