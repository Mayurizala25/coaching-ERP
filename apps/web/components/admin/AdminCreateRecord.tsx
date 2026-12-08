"use client";

import {
  AdminDataError,
  createPasswordVerifier,
  generateBatchCode,
  normalizeLocalUserId,
  saveTeacherPasswordVerifier,
  type InquiryStatus,
  type StudentGuardianRecord,
  type CourseRecord,
  type BatchRecord,
  type ExamTypeRecord,
  validateLocalPassword,
} from "@coaching-erp/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import { createBrowserCredentialStorage } from "../../lib/local-auth";
import {
  PROFILE_PHOTO_SIZE_LIMIT,
  readProfilePhoto,
} from "../../lib/profile-photo";
import styles from "./admin-create-record.module.css";

export type AdminCreateKind =
  | "inquiry"
  | "student"
  | "teacher"
  | "batch"
  | "course"
  | "exam";

const routeInfo: Record<
  AdminCreateKind,
  { title: string; description: string; list: string }
> = {
  inquiry: {
    title: "New Enquiry",
    description: "Enter the prospective student's details.",
    list: "/admin/inquiries",
  },
  student: {
    title: "Add Student",
    description: "Complete each step to add a student.",
    list: "/admin/students",
  },
  teacher: {
    title: "Add Teacher",
    description: "Enter the teacher's profile and employment details.",
    list: "/admin/teachers",
  },
  batch: {
    title: "Add Batch",
    description: "Create a batch for a course.",
    list: "/admin/batches",
  },
  course: {
    title: "Add Course",
    description: "Add a course to the course catalog.",
    list: "/admin/courses",
  },
  exam: {
    title: "Create Exam",
    description: "Enter the exam schedule and details.",
    list: "/admin/exams",
  },
};

const emptyGuardian = (): StudentGuardianRecord => ({
  id: crypto.randomUUID(),
  name: "",
  relation: "",
  phone: "",
  email: "",
  occupation: "",
  isPrimaryContact: true,
  canPickup: false,
});

const inquiryStatuses: Array<{ value: InquiryStatus; label: string }> = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "interested", label: "Interested" },
  { value: "demo-scheduled", label: "Demo Scheduled" },
  { value: "demo-completed", label: "Demo Completed" },
  { value: "negotiation", label: "Negotiation" },
  { value: "converted", label: "Converted" },
  { value: "lost", label: "Lost" },
  { value: "not-interested", label: "Not Interested" },
];

function isInquiryStatus(value: string): value is InquiryStatus {
  return inquiryStatuses.some((status) => status.value === value);
}

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The record could not be saved. Please try again.";
}

export default function AdminCreateRecord({
  kind,
  recordId,
}: {
  kind: AdminCreateKind;
  recordId?: string;
}) {
  const router = useRouter();
  const page = routeInfo[kind];
  const [values, setValues] = useState<Record<string, string>>({});
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [inquirySources, setInquirySources] = useState<string[]>([]);
  const [examTypes, setExamTypes] = useState<ExamTypeRecord[]>([]);
  const [guardians, setGuardians] = useState<StudentGuardianRecord[]>([
    emptyGuardian(),
  ]);
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [isReadingPhoto, setIsReadingPhoto] = useState(false);
  const [studentStep, setStudentStep] = useState(1);
  const [batchCodeCustomized, setBatchCodeCustomized] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    try {
      const service = createBrowserAdminDataService();
      const listedCourses = service.courses.list();
      setCourses(listedCourses);
      setBatches(service.batches.list());
      setInquirySources(
        [...new Set(service.inquiries.list().map(({ source }) => source).filter(Boolean))].sort(),
      );
      setExamTypes(service.examTypes.list());
      if (recordId) {
        if (kind === "inquiry") {
          const record = service.inquiries.get(recordId);
          setValues({
            contactName: record.contactName,
            email: record.email,
            phone: record.phone,
            gender: record.gender,
            guardianName: record.guardianName,
            guardianEmail: record.guardianEmail,
            guardianPhone: record.guardianPhone,
            guardianRelation: record.guardianRelation,
            school: record.school,
            grade: record.grade,
            source: record.source,
            preferredBatchTiming: [record.preferredBatch, record.preferredTiming]
              .filter(Boolean)
              .join(" / "),
            remarks: record.remarks,
            status: record.status,
          });
        } else if (kind === "student" || kind === "teacher") {
          const record =
            kind === "student"
              ? service.students.get(recordId)
              : service.teachers.get(recordId);
          const [firstName = "", ...lastNames] = record.displayName.split(" ");
          setValues({
            firstName,
            lastName: lastNames.join(" "),
            email: record.email,
            phone: record.phone,
            dateOfBirth: record.dateOfBirth,
            gender: record.gender,
            bloodGroup: record.bloodGroup,
            address: record.address,
            city: record.city,
            state: record.state,
            pincode: record.pincode,
            currentSchool: record.currentSchool,
            currentClass: record.currentClass,
            educationBoard: record.educationBoard,
            joinDate: record.joinDate,
            employeeId: record.employeeId,
            employmentType: record.employmentType,
            joiningDate: record.joiningDate,
            specialization: record.specialization,
            biography: record.biography,
          });
          setPhotoDataUrl(record.photoDataUrl);
          if (kind === "student") {
            setGuardians(
              record.guardians.length ? record.guardians : [emptyGuardian()],
            );
          }
        } else if (kind === "batch") {
          const record = service.batches.get(recordId);
          setBatchCodeCustomized(true);
          setValues({
            name: record.name,
            courseId: record.courseId,
            code: record.code,
            description: record.description,
            startDate: record.startDate,
            endDate: record.endDate,
            capacity: String(record.capacity),
          });
        } else if (kind === "course") {
          const record = service.courses.get(recordId);
          setValues({
            name: record.name,
            code: record.code,
            category: record.category,
            duration: record.duration,
            description: record.description,
            sessionCount: String(record.sessionCount),
          });
        } else {
          const record = service.exams.get(recordId);
          setValues({
            name: record.name,
            examTypeId: record.examTypeId,
            courseId: record.courseId,
            examDate: record.examDate,
            startTime: record.startTime,
            venue: record.venue,
            instructions: record.instructions,
            batchId: record.batchId ?? "",
            durationMinutes: String(record.durationMinutes),
            totalMarks: String(record.totalMarks),
            passingMarks: String(record.passingMarks),
          });
        }
      }
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [kind, recordId]);

  useEffect(() => {
    if (kind !== "batch" || recordId || batchCodeCustomized) return;
    const code = generateBatchCode(
      values.courseId ?? "",
      values.startDate ?? "",
      courses,
    );
    if (code && values.code !== code) {
      setValues((current) => ({ ...current, code }));
    }
  }, [
    batchCodeCustomized,
    courses,
    kind,
    recordId,
    values.code,
    values.courseId,
    values.startDate,
  ]);

  const pageTitle = recordId
    ? `Edit ${page.title.replace("Add ", "")}`
    : page.title;
  const pageDescription = recordId
    ? `Update the ${kind} details.`
    : page.description;

  function setValue(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    if (kind === "batch" && key === "code") {
      const generated = generateBatchCode(
        values.courseId ?? "",
        values.startDate ?? "",
        courses,
      );
      setBatchCodeCustomized(Boolean(value.trim()) && value !== generated);
    }
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setFormError("");
    setIsReadingPhoto(true);
    try {
      setPhotoDataUrl(await readProfilePhoto(file));
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setIsReadingPhoto(false);
    }
  }

  function renderProfilePhoto(label: string) {
    return (
      <div className={styles.photoField}>
        <label className={styles.field}>
          <span>{label}</span>
          <input
            accept="image/jpeg,image/png,image/webp"
            aria-label="Profile photo"
            onChange={handlePhotoChange}
            type="file"
          />
        </label>
        <small>
          JPG, PNG, or WebP, up to {PROFILE_PHOTO_SIZE_LIMIT / (1024 * 1024)} MB.
        </small>
        {isReadingPhoto && <small role="status">Reading image…</small>}
        {photoDataUrl && (
          <div className={styles.photoPreviewRow}>
            <img
              alt={`${label} preview`}
              className={styles.photoPreview}
              src={photoDataUrl}
            />
            <button
              className={styles.secondaryButton}
              onClick={() => setPhotoDataUrl("")}
              type="button"
            >
              Remove photo
            </button>
          </div>
        )}
      </div>
    );
  }

  function input(
    key: string,
    label: string,
    type = "text",
    required = false,
    options?: { maxLength?: number; min?: number; max?: number },
  ) {
    return (
      <label className={styles.field} key={key}>
        <span>
          {label}
          {required && <span className={styles.required}> *</span>}
        </span>
        <input
          autoCapitalize={
            type === "email" || type === "tel" || type === "password"
              ? "none"
              : "sentences"
          }
          autoComplete={
            type === "password"
              ? "new-password"
              : type === "email"
                ? "email"
                : type === "tel"
                  ? "tel"
                  : key === "firstName"
                    ? "given-name"
                    : key === "lastName"
                      ? "family-name"
                      : key === "dateOfBirth"
                        ? "bday"
                        : "off"
          }
          maxLength={options?.maxLength}
          max={options?.max}
          min={options?.min}
          inputMode={key === "pincode" ? "numeric" : undefined}
          name={key}
          onChange={(event) => setValue(key, event.target.value)}
          required={required}
          type={type}
          value={values[key] ?? ""}
        />
      </label>
    );
  }

  function select(
    key: string,
    label: string,
    options: Array<{ value: string; label: string }>,
    required = false,
  ) {
    return (
      <label className={styles.field} key={key}>
        <span>
          {label}
          {required && <span className={styles.required}> *</span>}
        </span>
        <select
          name={key}
          onChange={(event) => setValue(key, event.target.value)}
          required={required}
          value={values[key] ?? ""}
        >
          <option value="">Select {label.toLocaleLowerCase()}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  function textarea(key: string, label: string, maxLength?: number) {
    return (
      <label className={`${styles.field} ${styles.fullWidth}`} key={key}>
        <span>{label}</span>
        <textarea
          maxLength={maxLength}
          name={key}
          onChange={(event) => setValue(key, event.target.value)}
          rows={4}
          value={values[key] ?? ""}
        />
        {maxLength && (
          <small>{(values[key] ?? "").length}/{maxLength}</small>
        )}
      </label>
    );
  }

  function section(title: string, content: ReactNode, description?: string) {
    return (
      <section className={styles.section} key={title}>
        <div>
          <h2>{title}</h2>
          {description && <p className={styles.sectionDescription}>{description}</p>}
        </div>
        <div className={styles.fields}>{content}</div>
      </section>
    );
  }

  function validateStudentStep(step: number) {
    const requiredFields =
      step === 1
        ? [
            ["firstName", "Enter a first name."],
            ["lastName", "Enter a last name."],
            ["gender", "Enter a gender."],
          ]
        : step === 2
          ? [
              ["currentClass", "Select the current class."],
              ["educationBoard", "Select the education board."],
            ]
          : [];
    for (const [key, message] of requiredFields) {
      if (!values[key]?.trim()) {
        setFormError(message);
        return false;
      }
    }
    if (step === 1 && values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      setFormError("Enter a valid email address.");
      return false;
    }
    if (step === 1 && values.pincode && !/^\d{6}$/.test(values.pincode)) {
      setFormError("Enter a six-digit pincode.");
      return false;
    }
    if (
      step === 3 &&
      (!guardians.length ||
        !guardians.some((guardian) => guardian.isPrimaryContact) ||
        guardians.some(
          (guardian) =>
            !guardian.name.trim() ||
            !guardian.relation.trim() ||
            !guardian.phone.trim(),
        ))
    ) {
      setFormError("Enter each guardian's name, relation, and phone, and select a primary contact.");
      return false;
    }
    setFormError("");
    return true;
  }

  function addGuardian() {
    setGuardians((current) => [
      ...current,
      { ...emptyGuardian(), isPrimaryContact: false },
    ]);
  }

  function updateGuardian(
    index: number,
    key: keyof StudentGuardianRecord,
    value: string | boolean,
  ) {
    setGuardians((current) =>
      current.map((guardian, itemIndex) =>
        itemIndex === index ? { ...guardian, [key]: value } : guardian,
      ),
    );
  }

  function togglePrimaryContact(index: number, checked: boolean) {
    setGuardians((current) =>
      current.map((guardian, itemIndex) => ({
        ...guardian,
        isPrimaryContact: itemIndex === index && checked,
      })),
    );
  }

  function handleStudentNext() {
    if (validateStudentStep(studentStep)) {
      setStudentStep((current) => Math.min(current + 1, 3));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (kind === "student" && !validateStudentStep(3)) return;
    setFormError("");
    if (kind === "teacher") {
      const password = values.password ?? "";
      const confirmation = values.confirmPassword ?? "";
      if (!recordId && !password) {
        setFormError("Set an initial password for this Teacher.");
        return;
      }
      if (password) {
        const passwordError = validateLocalPassword(password);
        if (passwordError) {
          setFormError(passwordError);
          return;
        }
        if (password !== confirmation) {
          setFormError("Passwords do not match.");
          return;
        }
      }
    }
    setIsSaving(true);
    try {
      const service = createBrowserAdminDataService();
      if (kind === "inquiry") {
        const status = values.status ?? "";
        const validStatus = isInquiryStatus(status) ? status : undefined;
        const inquiryInput = {
          contactName: values.contactName?.trim() ?? "",
          email: values.email?.trim() ?? "",
          phone: values.phone ?? "",
          gender: values.gender ?? "",
          guardianName: values.guardianName ?? "",
          guardianEmail: values.guardianEmail ?? "",
          guardianPhone: values.guardianPhone ?? "",
          guardianRelation: values.guardianRelation ?? "",
          school: values.school ?? "",
          grade: values.grade ?? "",
          source: values.source ?? "",
          preferredBatch: values.preferredBatchTiming ?? "",
          preferredTiming: "",
          remarks: values.remarks ?? "",
          ...(recordId && validStatus ? { status: validStatus } : {}),
        };
        if (recordId) service.inquiries.update(recordId, inquiryInput);
        else service.inquiries.create(inquiryInput);
      } else if (kind === "student") {
        const primaryGuardian =
          guardians.find(({ isPrimaryContact }) => isPrimaryContact) ??
          guardians[0];
        const streetAddress = values.address ?? "";
        const studentInput = {
          displayName: `${values.firstName?.trim() ?? ""} ${values.lastName?.trim() ?? ""}`.trim(),
          email: values.email?.trim() ?? "",
          phone: values.phone ?? "",
          dateOfBirth: values.dateOfBirth ?? "",
          gender: values.gender ?? "",
          bloodGroup: values.bloodGroup ?? "",
          address: [streetAddress, values.city, values.state, values.pincode]
            .filter(Boolean)
            .join(", "),
          photoDataUrl,
          city: values.city ?? "",
          state: values.state ?? "",
          pincode: values.pincode ?? "",
          currentSchool: values.currentSchool ?? "",
          currentClass: values.currentClass ?? "",
          educationBoard: values.educationBoard ?? "",
          joinDate: values.joinDate ?? "",
          guardians,
          guardianName: primaryGuardian.name,
          guardianPhone: primaryGuardian.phone,
          guardianEmail: primaryGuardian.email,
        };
        if (recordId) service.students.update(recordId, studentInput);
        else service.students.create(studentInput);
      } else if (kind === "teacher") {
        const teacherInput = {
          displayName: `${values.firstName?.trim() ?? ""} ${values.lastName?.trim() ?? ""}`.trim(),
          email: values.email?.trim() ?? "",
          phone: values.phone ?? "",
          employeeId: values.employeeId ?? "",
          employmentType: values.employmentType ?? "",
          joiningDate: values.joiningDate ?? "",
          specialization: values.specialization ?? "",
          biography: values.biography ?? "",
          photoDataUrl,
        };
        const password = values.password ?? "";
        const previousTeacher = recordId
          ? service.teachers.get(recordId)
          : null;
        if (
          previousTeacher &&
          normalizeLocalUserId(previousTeacher.email) !==
            normalizeLocalUserId(teacherInput.email) &&
          !password
        ) {
          throw new Error("Set a new password when changing the Teacher email.");
        }
        const verifier = password
          ? await createPasswordVerifier(password)
          : null;
        const teacher = recordId
          ? service.teachers.update(recordId, teacherInput)
          : service.teachers.create(teacherInput);
        if (verifier) {
          try {
            await saveTeacherPasswordVerifier(
              createBrowserCredentialStorage(),
              service,
              teacher.id,
              verifier,
            );
          } catch (error) {
            if (previousTeacher) {
              service.teachers.update(previousTeacher.id, previousTeacher);
            } else {
              service.teachers.delete(teacher.id);
            }
            throw error;
          }
        }
      } else if (kind === "batch") {
        const batchInput = {
          name: values.name?.trim() ?? "",
          courseId: values.courseId ?? "",
          code: values.code ?? "",
          description: values.description ?? "",
          startDate: values.startDate ?? "",
          endDate: values.endDate ?? "",
          capacity: Number(values.capacity ?? 0),
        };
        if (recordId) service.batches.update(recordId, batchInput);
        else service.batches.create(batchInput);
      } else if (kind === "course") {
        const courseInput = {
          name: values.name?.trim() ?? "",
          code: values.code ?? "",
          category: values.category ?? "",
          duration: values.duration ?? "",
          sessionCount: Number(values.sessionCount ?? 0),
          description: values.description ?? "",
        };
        if (recordId) service.courses.update(recordId, courseInput);
        else service.courses.create(courseInput);
      } else {
        const examInput = {
          examTypeId: values.examTypeId ?? "",
          batchId: values.batchId || null,
          name: values.name?.trim() ?? "",
          courseId: values.courseId ?? "",
          examDate: values.examDate ?? "",
          startTime: values.startTime ?? "",
          durationMinutes: Number(values.durationMinutes ?? 0),
          totalMarks: Number(values.totalMarks ?? 0),
          passingMarks: Number(values.passingMarks ?? 0),
          venue: values.venue ?? "",
          instructions: values.instructions ?? "",
        };
        if (recordId) service.exams.update(recordId, examInput);
        else service.exams.create(examInput);
      }
      router.push(page.list);
    } catch (error) {
      setFormError(getErrorMessage(error));
      setIsSaving(false);
    }
  }

  function renderStudentGuardians() {
    const relations = [
      "Father",
      "Mother",
      "Guardian",
      "Grandfather",
      "Grandmother",
      "Uncle",
      "Aunt",
      "Brother",
      "Sister",
      "Other",
    ];
    return (
      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>Guardians</h2>
            <p>Add at least one guardian. Name, relation, and phone are required.</p>
          </div>
          <button className={styles.secondaryButton} onClick={addGuardian} type="button">
            Add Guardian
          </button>
        </div>
        <div className={styles.guardianList}>
          {guardians.map((guardian, index) => (
            <fieldset className={styles.guardian} key={guardian.id}>
              <legend>Guardian {index + 1}</legend>
              <div className={styles.fields}>
                <label className={styles.field}>
                  <span>Name <span className={styles.required}>*</span></span>
                  <input
                    onChange={(event) =>
                      updateGuardian(index, "name", event.target.value)
                    }
                    required
                    value={guardian.name}
                  />
                </label>
                <label className={styles.field}>
                  <span>Relation <span className={styles.required}>*</span></span>
                  <select
                    onChange={(event) =>
                      updateGuardian(index, "relation", event.target.value)
                    }
                    required
                    value={guardian.relation}
                  >
                    <option value="">Select relation</option>
                    {relations.map((relation) => (
                      <option key={relation} value={relation}>{relation}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.field}>
                  <span>Phone <span className={styles.required}>*</span></span>
                  <input
                    onChange={(event) =>
                      updateGuardian(index, "phone", event.target.value)
                    }
                    required
                    type="tel"
                    value={guardian.phone}
                  />
                </label>
                <label className={styles.field}>
                  <span>Email</span>
                  <input
                    onChange={(event) =>
                      updateGuardian(index, "email", event.target.value)
                    }
                    type="email"
                    value={guardian.email}
                  />
                </label>
                <label className={styles.field}>
                  <span>Occupation</span>
                  <input
                    onChange={(event) =>
                      updateGuardian(index, "occupation", event.target.value)
                    }
                    value={guardian.occupation}
                  />
                </label>
              </div>
              <div className={styles.checkRow}>
                <label>
                  <input
                    checked={guardian.isPrimaryContact}
                    onChange={(event) =>
                      togglePrimaryContact(index, event.target.checked)
                    }
                    type="checkbox"
                  />
                  Primary contact
                </label>
                <label>
                  <input
                    checked={guardian.canPickup}
                    onChange={(event) =>
                      updateGuardian(index, "canPickup", event.target.checked)
                    }
                    type="checkbox"
                  />
                  Can pick up student
                </label>
                {guardians.length > 1 && (
                  <button
                    className={styles.removeButton}
                    onClick={() =>
                      setGuardians((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                    type="button"
                  >
                    Remove
                  </button>
                )}
              </div>
            </fieldset>
          ))}
        </div>
      </section>
    );
  }

  function renderFields() {
    if (kind === "inquiry") {
      return (
        <>
          {section(
            "Student Information",
            <>
              {input("contactName", "Student name", "text", true)}
              {input("phone", "Student phone", "tel", true)}
              {select("gender", "Gender", [
                { value: "Male", label: "Male" },
                { value: "Female", label: "Female" },
                { value: "Other", label: "Other" },
              ])}
              {input("email", "Email", "email")}
              {input("school", "Current school")}
              {input("grade", "Current class")}
            </>,
            "Enter the student's contact and academic details.",
          )}
          {section(
            "Guardian Information",
            <>
              {input("guardianName", "Guardian name", "text", true)}
              {input("guardianPhone", "Guardian phone", "tel", true)}
              {input("guardianEmail", "Guardian email", "email")}
              {select("guardianRelation", "Relation", [
                { value: "Father", label: "Father" },
                { value: "Mother", label: "Mother" },
                { value: "Guardian", label: "Guardian" },
                { value: "Other", label: "Other" },
              ])}
            </>,
            "Add a parent or guardian contact.",
          )}
          {section(
            "Enquiry Details",
            <>
              {recordId &&
                select("status", "Status", inquiryStatuses, true)}
              {select(
                "source",
                "Source",
                inquirySources.map((source) => ({
                  value: source,
                  label: source,
                })),
              )}
              {input("preferredBatchTiming", "Preferred batch / timing")}
              {textarea("remarks", "Remarks", 1000)}
            </>,
            "Record how the student found us and their preferences.",
          )}
        </>
      );
    }
    if (kind === "student") {
      if (studentStep === 1) {
        return (
          <>
            <div className={styles.stepper} aria-label="Student form steps">
              <span aria-current="step">1. Personal</span><span>2. Academic</span><span>3. Guardians</span>
            </div>
            {section(
              "Personal Information",
              <>
                {input("firstName", "First name", "text", true)}
                {input("lastName", "Last name", "text", true)}
                {input("email", "Email", "email")}
                {input("phone", "Phone", "tel")}
                {input("dateOfBirth", "Date of birth", "date")}
                {input("gender", "Gender", "text", true)}
                {input("bloodGroup", "Blood group")}
                {input("address", "Street address")}
                {input("city", "City")}
                {input("state", "State")}
                {input("pincode", "Pincode", "text")}
                {renderProfilePhoto("Student photo")}
              </>,
            )}
          </>
        );
      }
      if (studentStep === 2) {
        return (
          <>
            <div className={styles.stepper}>
              <span>1. Personal</span><span aria-current="step">2. Academic</span><span>3. Guardians</span>
            </div>
            {section(
              "Academic Information",
              <>
                {input("currentSchool", "Current school")}
                {input("currentClass", "Current class", "text", true)}
                {select(
                  "educationBoard",
                  "Education board",
                  ["CBSE", "ICSE", "State Board", "IB", "Cambridge", "Other"].map((item) => ({
                    value: item,
                    label: item,
                  })),
                  true,
                )}
                {input("joinDate", "Join date", "date")}
              </>,
            )}
          </>
        );
      }
      return (
        <>
          <div className={styles.stepper}>
            <span>1. Personal</span><span>2. Academic</span><span aria-current="step">3. Guardians</span>
          </div>
          {renderStudentGuardians()}
        </>
      );
    }
    if (kind === "teacher") {
      return (
        <>
          {section(
            "Teacher Information",
            <>
              {input("email", "Email", "email", true)}
              {input("firstName", "First name", "text", true)}
              {input("lastName", "Last name", "text", true)}
              {input(
                "password",
                recordId ? "New password (optional)" : "Initial password",
                "password",
                !recordId,
              )}
              {input(
                "confirmPassword",
                recordId ? "Confirm new password" : "Confirm password",
                "password",
                !recordId,
              )}
              {input("phone", "Phone", "tel")}
              {renderProfilePhoto("Teacher photo")}
              {input("employeeId", "Employee ID")}
              {select(
                "employmentType",
                "Employment type",
                ["Full Time", "Part Time", "Visiting", "Contract"].map((item) => ({
                  value: item,
                  label: item,
                })),
                true,
              )}
              {input("joiningDate", "Joining date", "date")}
              {input("specialization", "Specialization")}
              {textarea("biography", "Biography", 500)}
            </>,
          )}
          <p className={styles.note}>
            Teachers sign in with their email. Passwords are stored only as
            salted PBKDF2 verifiers; activate the Teacher account before sign-in.
          </p>
        </>
      );
    }
    if (kind === "batch") {
      return section(
        "Batch Information",
        <>
          {select(
            "courseId",
            "Course",
            courses.map(({ id, name }) => ({ value: id, label: name })),
            true,
          )}
          {input("code", "Batch code")}
          {input("name", "Batch name", "text", true)}
          {input("startDate", "Start date", "date", true)}
          {input("endDate", "End date", "date")}
          {input("capacity", "Capacity", "number", true, { min: 1, max: 1000 })}
          {textarea("description", "Description", 500)}
        </>,
      );
    }
    if (kind === "course") {
      return section(
        "Course Information",
        <>
          {input("name", "Course name", "text", true)}
          {input("code", "Course code", "text", true)}
          {select("category", "Category", [])}
          {input("duration", "Duration (months)", "number")}
          {input("sessionCount", "Total sessions", "number", false, { min: 0 })}
          {textarea("description", "Description")}
        </>,
      );
    }
    return (
      <>
        {section(
          "Exam Information",
          <>
            {input("name", "Exam name", "text", true)}
            {select(
              "examTypeId",
              "Exam Type",
              examTypes.map(({ id, name }) => ({ value: id, label: name })),
              true,
            )}
            {select(
              "courseId",
              "Course",
              courses.map(({ id, name }) => ({ value: id, label: name })),
              true,
            )}
            {select(
              "batchId",
              "Batch (Optional)",
              batches.map(({ id, name }) => ({ value: id, label: name })),
            )}
            {input("examDate", "Exam date", "date", true)}
            {input("startTime", "Exam time", "time", true)}
            {input("durationMinutes", "Duration (minutes)", "number", true, { min: 1 })}
            {input("totalMarks", "Total marks", "number", true, { min: 0 })}
            {input("passingMarks", "Passing marks", "number", true, { min: 0 })}
            {input("venue", "Venue")}
            {textarea("instructions", "Instructions")}
          </>,
        )}
        {examTypes.length === 0 && (
          <p className={styles.note}>
            Add an Exam Type before creating an exam.
          </p>
        )}
      </>
    );
  }

  return (
    <div className={styles.page}>
      <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
        <Link href="/admin">Home</Link><span aria-hidden="true">/</span>
        <Link href={page.list}>{page.title.replace("Add ", "")}</Link>
        <span aria-hidden="true">/</span><span>{pageTitle}</span>
      </nav>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Administration</p>
          <h1>{pageTitle}</h1>
          <p className={styles.description}>{pageDescription}</p>
        </div>
      </header>
      {loadError && <p className={styles.error} role="alert">{loadError}</p>}
      {isLoading ? (
        <p role="status">Loading form data…</p>
      ) : (
        <form className={styles.panel} onSubmit={handleSubmit}>
          {renderFields()}
          {formError && <p className={styles.error} role="alert">{formError}</p>}
          <div className={styles.actions}>
            <Link className={styles.secondaryButton} href={page.list}>Cancel</Link>
            {kind === "student" && studentStep > 1 && (
              <button
                className={styles.secondaryButton}
                onClick={() => {
                  setFormError("");
                  setStudentStep((current) => Math.max(current - 1, 1));
                }}
                type="button"
              >
                Back
              </button>
            )}
            {kind === "student" && studentStep < 3 ? (
              <button
                className={styles.primaryButton}
                disabled={isReadingPhoto}
                key="student-next"
                onClick={(event) => {
                  event.preventDefault();
                  handleStudentNext();
                }}
                type="button"
              >
                Next
              </button>
            ) : (
              <button
                className={styles.primaryButton}
                disabled={
                  isSaving ||
                  isReadingPhoto ||
                  (kind === "exam" && examTypes.length === 0)
                }
                key="student-submit"
                type="submit"
              >
                {isReadingPhoto
                  ? "Reading photo…"
                  : isSaving
                  ? "Saving…"
                  : kind === "exam" && !recordId
                    ? "Create Exam"
                    : recordId
                      ? "Save changes"
                      : "Save"}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
