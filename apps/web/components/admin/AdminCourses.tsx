"use client";

import {
  AdminDataError,
  buildAcademicClassCode,
  COURSE_BOARD_SUGGESTIONS,
  COURSE_CLASS_OPTIONS,
  COURSE_LANGUAGE_SUGGESTIONS,
  COURSE_STREAM_SUGGESTIONS,
  formatAcademicClassName,
  formatCourseFeeSchedule,
  validateAcademicClassDetails,
  type BatchRecord,
  type CourseRecord,
  type EnrollmentRecord,
  type TeacherBatchAssignment,
  type TeacherRecord,
} from "@coaching-erp/shared";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createBrowserAdminDataService } from "../../lib/admin-data";
import styles from "./admin-courses.module.css";

type CourseFilter = "all" | "with-batches" | "without-batches";
type CourseView = "table" | "grid";
type CourseForm = {
  category: string;
  academicClass: string;
  board: string;
  medium: string;
  subjects: string;
  monthlyFee: string;
  yearlyFee: string;
  duration: string;
  description: string;
};
type CourseDialog =
  | { kind: "add" }
  | { kind: "edit"; course: CourseRecord }
  | { kind: "profile"; course: CourseRecord };

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The academic class could not be saved. Please try again.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function CourseActions({
  course,
  onProfile,
  onEdit,
}: {
  course: CourseRecord;
  onProfile: (course: CourseRecord) => void;
  onEdit: (course: CourseRecord) => void;
}) {
  return (
    <div className={styles.rowActions}>
      <button
        aria-label={`View ${course.name} details`}
        className={styles.textButton}
        onClick={() => onProfile(course)}
        type="button"
      >
        Details
      </button>
      <button
        aria-label={`Edit ${course.name}`}
        className={styles.textButton}
        onClick={() => onEdit(course)}
        type="button"
      >
        Edit
      </button>
    </div>
  );
}

export default function AdminCourses() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [assignments, setAssignments] = useState<TeacherBatchAssignment[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState<CourseFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [boardFilter, setBoardFilter] = useState("all");
  const [mediumFilter, setMediumFilter] = useState("all");
  const [view, setView] = useState<CourseView>("grid");
  const [dialog, setDialog] = useState<CourseDialog | null>(null);
  const [courseForm, setCourseForm] = useState<CourseForm>({
    category: "",
    academicClass: "",
    board: "",
    medium: "",
    subjects: "",
    monthlyFee: "",
    yearlyFee: "",
    duration: "",
    description: "",
  });
  const [formError, setFormError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function reloadData() {
    const service = createBrowserAdminDataService();
    setCourses(service.courses.list());
    setBatches(service.batches.list());
    setTeachers(service.teachers.list());
    setAssignments(service.teacherBatchAssignments.list());
    setEnrollments(service.enrollments.list());
  }

  useEffect(() => {
    try {
      reloadData();
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("search");
    if (query) setSearch(query);
  }, []);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;

    if (dialog && !element.open) {
      element.showModal();
    } else if (!dialog && element.open) {
      element.close();
    }
  }, [dialog]);

  const searchTerm = search.trim().toLocaleLowerCase();
  const categories = [
    ...new Set(courses.map(({ category }) => category).filter(Boolean)),
  ].sort();
  const academicClasses = [
    ...new Set([
      ...COURSE_CLASS_OPTIONS,
      ...courses
        .map(({ academicClass }) => academicClass?.trim())
        .filter((value): value is string => Boolean(value)),
    ]),
  ].sort((left, right) => left.localeCompare(right));
  const boards = [
    ...new Set(courses.map(({ board }) => board?.trim()).filter(Boolean)),
  ].sort();
  const mediums = [
    ...new Set(courses.map(({ medium }) => medium?.trim()).filter(Boolean)),
  ].sort();
  function relatedBatches(courseId: string) {
    return batches
      .filter((batch) => batch.courseId === courseId)
      .sort((left, right) => left.name.localeCompare(right.name));
  }

  function batchTeacherNames(batchId: string) {
    return assignments
      .filter((assignment) => assignment.batchId === batchId)
      .map((assignment) =>
        teachers.find(({ id }) => id === assignment.teacherId),
      )
      .filter((teacher): teacher is TeacherRecord => Boolean(teacher))
      .map(({ displayName }) => displayName);
  }

  const filteredCourses = courses
    .filter((course) => {
      const courseBatches = relatedBatches(course.id);
      const matchesSearch =
        !searchTerm ||
        course.name.toLocaleLowerCase().includes(searchTerm) ||
        course.code.toLocaleLowerCase().includes(searchTerm) ||
        course.category.toLocaleLowerCase().includes(searchTerm) ||
        (course.academicClass ?? "").toLocaleLowerCase().includes(searchTerm) ||
        (course.board ?? "").toLocaleLowerCase().includes(searchTerm) ||
        (course.medium ?? "").toLocaleLowerCase().includes(searchTerm) ||
        (course.subjects ?? []).some((subject) =>
          subject.toLocaleLowerCase().includes(searchTerm),
        ) ||
        courseBatches.some((batch) =>
          batch.name.toLocaleLowerCase().includes(searchTerm),
        );
      const matchesFilter =
        courseFilter === "all" ||
        (courseFilter === "with-batches" && courseBatches.length > 0) ||
        (courseFilter === "without-batches" && courseBatches.length === 0);
      const matchesCategory =
        categoryFilter === "all" || course.category === categoryFilter;
      const matchesClass =
        classFilter === "all" || course.academicClass === classFilter;
      const matchesBoard = boardFilter === "all" || course.board === boardFilter;
      const matchesMedium =
        mediumFilter === "all" || course.medium === mediumFilter;
      return (
        matchesSearch &&
        matchesFilter &&
        matchesCategory &&
        matchesClass &&
        matchesBoard &&
        matchesMedium
      );
    })
    .sort((left, right) => left.name.localeCompare(right.name));

  const profileBatches =
    dialog?.kind === "profile" ? relatedBatches(dialog.course.id) : [];

  function openAdd() {
    router.push("/admin/courses/new");
  }

  function openEdit(course: CourseRecord) {
    setCourseForm({
      category: course.category,
      academicClass: course.academicClass ?? "",
      board: course.board ?? "",
      medium: course.medium ?? "",
      subjects: (course.subjects ?? []).join(", "),
      monthlyFee: course.monthlyFee === undefined ? "" : String(course.monthlyFee),
      yearlyFee: course.yearlyFee === undefined ? "" : String(course.yearlyFee),
      duration: course.duration,
      description: course.description,
    });
    setFormError("");
    setDialogError("");
    setSuccessMessage("");
    setDialog({ kind: "edit", course });
  }

  function openDialog(nextDialog: CourseDialog) {
    setDialogError("");
    setSuccessMessage("");
    setDialog(nextDialog);
  }

  function closeDialog() {
    if (isSaving) return;
    setDialog(null);
    setDialogError("");
    setFormError("");
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || (dialog.kind !== "add" && dialog.kind !== "edit")) return;
    const academicClass = courseForm.academicClass.trim();
    const medium = courseForm.medium.trim();
    const category = courseForm.category.trim();
    const board = courseForm.board.trim();
    const validationError = validateAcademicClassDetails({
      academicClass,
      category,
      board,
      medium,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }
    const name = formatAcademicClassName(
      academicClass,
      category,
      board,
      medium,
    );
    const monthlyFee =
      courseForm.monthlyFee.trim() === ""
        ? undefined
        : Number(courseForm.monthlyFee);
    const yearlyFee =
      courseForm.yearlyFee.trim() === ""
        ? undefined
        : Number(courseForm.yearlyFee);
    if (
      [monthlyFee, yearlyFee].some(
        (fee) => fee !== undefined && (!Number.isFinite(fee) || fee < 0),
      )
    ) {
      setFormError("Monthly and yearly fees must be nonnegative amounts.");
      return;
    }

    setFormError("");
    setDialogError("");
    setIsSaving(true);
    try {
      const service = createBrowserAdminDataService();
      const input = {
        ...courseForm,
        name,
        code: buildAcademicClassCode(
          academicClass,
          category,
          board,
          medium,
        ),
        academicClass,
        category,
        board,
        medium,
        subjects: courseForm.subjects
          .split(",")
          .map((subject) => subject.trim())
          .filter(Boolean),
        monthlyFee,
        yearlyFee,
      };
      if (dialog.kind === "add") {
        service.courses.create(input);
        setSuccessMessage("Academic class added.");
      } else {
        service.courses.update(dialog.course.id, input);
        setSuccessMessage("Academic class updated.");
      }
      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const classesWithFees = courses.filter(
    ({ monthlyFee, yearlyFee }) =>
      monthlyFee !== undefined || yearlyFee !== undefined,
  ).length;
  const profileBatchesCount =
    dialog?.kind === "profile" ? profileBatches.length : 0;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Admin management</p>
          <h1>Academic Classes</h1>
          <p className={styles.description}>
            Organize classes by standard, board, medium and group. Set fees and
            edit class details in one place.
          </p>
        </div>
        <button
          className={styles.primaryButton}
          onClick={openAdd}
          type="button"
        >
          <span aria-hidden="true">+</span> Add class
        </button>
      </header>

      {loadError && (
        <p className={styles.errorBanner} role="alert">
          {loadError}
        </p>
      )}
      {successMessage && (
        <p className={styles.successBanner} role="status">
          {successMessage}
        </p>
      )}

      <section aria-label="Academic class summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Class offerings</span>
          <strong>{courses.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Standards</span>
          <strong>{new Set(courses.map(({ academicClass }) => academicClass).filter(Boolean)).size}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>With fee schedules</span>
          <strong>{classesWithFees}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Unassigned batches</span>
          <strong>{batches.filter(({ courseId }) => !courseId).length}</strong>
        </article>
      </section>

      <section aria-label="Academic class records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search classes</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search classes, groups or boards"
              type="search"
              value={search}
            />
          </label>
          <label className={styles.selectField}>
            <span>Category / group</span>
            <select
              onChange={(event) => setCategoryFilter(event.target.value)}
              value={categoryFilter}
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Standard</span>
            <select
              onChange={(event) => setClassFilter(event.target.value)}
              value={classFilter}
            >
              <option value="all">All standards</option>
              {academicClasses.map((academicClass) => (
                <option key={academicClass} value={academicClass}>
                  {academicClass}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Board</span>
            <select
              onChange={(event) => setBoardFilter(event.target.value)}
              value={boardFilter}
            >
              <option value="all">All boards</option>
              {boards.map((board) => (
                <option key={board} value={board}>{board}</option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Medium</span>
            <select
              onChange={(event) => setMediumFilter(event.target.value)}
              value={mediumFilter}
            >
              <option value="all">All mediums</option>
              {mediums.map((medium) => (
                <option key={medium} value={medium}>{medium}</option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Batch assignment</span>
            <select
              onChange={(event) =>
                setCourseFilter(event.target.value as CourseFilter)
              }
              value={courseFilter}
            >
              <option value="all">All classes</option>
              <option value="with-batches">With batches</option>
              <option value="without-batches">Without batches</option>
            </select>
          </label>
          <div aria-label="Class view" className={styles.viewToggle}>
            <button
              aria-pressed={view === "table"}
              className={view === "table" ? styles.selectedView : styles.viewButton}
              onClick={() => setView("table")}
              type="button"
            >
              Table
            </button>
            <button
              aria-pressed={view === "grid"}
              className={view === "grid" ? styles.selectedView : styles.viewButton}
              onClick={() => setView("grid")}
              type="button"
            >
              Cards
            </button>
          </div>
        </div>
        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading academic classes…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Academic classes could not be loaded from this browser.
          </p>
        ) : filteredCourses.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {courses.length === 0
                ? "No academic classes yet"
                : "No classes match these filters"}
            </strong>
            <span>
              {courses.length === 0
                ? "Add a class offering to organize students and batches."
                : "Try a different search or filter."}
            </span>
          </div>
        ) : (
          <>
            {view === "table" && (
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Academic class</th>
                    <th scope="col">Standard</th>
                    <th scope="col">Category / group</th>
                    <th scope="col">Board</th>
                    <th scope="col">Medium</th>
                    <th scope="col">Fee schedule</th>
                    <th scope="col">Subjects</th>
                    <th scope="col">Duration</th>
                    <th scope="col">Batches</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map((course) => (
                    <tr key={course.id}>
                      <td>
                        <strong className={styles.courseName}>{course.name}</strong>
                        <div className={styles.mutedText}>{course.code || "—"}</div>
                      </td>
                      <td>{course.academicClass || "—"}</td>
                      <td>{course.category || "—"}</td>
                      <td>{course.board || "—"}</td>
                      <td>{course.medium || "—"}</td>
                      <td>{formatCourseFeeSchedule(course)}</td>
                      <td>{course.subjects?.join(", ") || "—"}</td>
                      <td>{course.duration || "—"}</td>
                      <td>{relatedBatches(course.id).length}</td>
                      <td>
                        <CourseActions
                          course={course}
                          onEdit={openEdit}
                          onProfile={(record) =>
                            openDialog({ kind: "profile", course: record })
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
            {view === "table" && (
            <div aria-label="Academic classes" className={styles.mobileList}>
              {filteredCourses.map((course) => (
                <article className={styles.mobileCard} key={course.id}>
                  <div className={styles.mobileCardHeading}>
                    <h2 className={styles.courseName}>{course.name}</h2>
                    <span className={styles.countBadge}>
                      {relatedBatches(course.id).length} batches
                    </span>
                  </div>
                  <span className={styles.mobileMeta}>
                    {[course.academicClass, course.category, course.board, course.medium]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className={styles.mobileMeta}>{formatCourseFeeSchedule(course)}</span>
                  <span className={styles.mobileMeta}>
                    {course.subjects?.join(", ") || "Subjects not set"}
                    {course.duration ? ` · ${course.duration}` : ""}
                  </span>
                  <CourseActions
                    course={course}
                    onEdit={openEdit}
                    onProfile={(record) =>
                      openDialog({ kind: "profile", course: record })
                    }
                  />
                </article>
              ))}
            </div>
            )}
            {view === "grid" && (
              <div aria-label="Academic class cards" className={styles.courseGrid}>
                {filteredCourses.map((course) => (
                  <article className={styles.courseCard} key={course.id}>
                    <div className={styles.courseCardHeading}>
                      <div>
                        <h2 className={styles.courseName}>{course.name}</h2>
                        <span className={styles.mutedText}>{course.code || "—"}</span>
                      </div>
                    </div>
                    <dl className={styles.courseDetails}>
                      <div><dt>Standard</dt><dd>{course.academicClass || "—"}</dd></div>
                      <div><dt>Category / group</dt><dd>{course.category || "—"}</dd></div>
                      <div><dt>Board</dt><dd>{course.board || "—"}</dd></div>
                      <div><dt>Medium</dt><dd>{course.medium || "—"}</dd></div>
                      <div><dt>Fee schedule</dt><dd>{formatCourseFeeSchedule(course)}</dd></div>
                      <div><dt>Subjects</dt><dd>{course.subjects?.join(", ") || "—"}</dd></div>
                      <div><dt>Duration</dt><dd>{course.duration || "—"}</dd></div>
                      <div><dt>Batches</dt><dd>{relatedBatches(course.id).length}</dd></div>
                    </dl>
                    <CourseActions
                      course={course}
                      onEdit={openEdit}
                      onProfile={(record) =>
                        openDialog({ kind: "profile", course: record })
                      }
                    />
                  </article>
                ))}
              </div>
            )}
          </>
        )}
        {!isLoading && !loadError && filteredCourses.length > 0 && (
          <p className={styles.resultCount}>
            Showing {filteredCourses.length} of {courses.length} class offerings
          </p>
        )}
      </section>

      <dialog
        aria-labelledby="course-dialog-title"
        className={styles.dialog}
        onCancel={(event) => {
          if (isSaving) {
            event.preventDefault();
            return;
          }
          closeDialog();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeDialog();
        }}
        ref={dialogRef}
      >
        {dialog && (
          <div className={styles.dialogContent}>
            <div className={styles.dialogHeading}>
              <div>
                <p className={styles.eyebrow}>Academic class record</p>
                <h2 id="course-dialog-title">
                  {dialog.kind === "add"
                    ? "Add academic class"
                    : dialog.kind === "edit"
                      ? "Edit academic class"
                      : "Academic class details"}
                </h2>
              </div>
              <button
                aria-label="Close dialog"
                className={styles.closeButton}
                disabled={isSaving}
                onClick={closeDialog}
                type="button"
              >
                ×
              </button>
            </div>

            {(dialog.kind === "add" || dialog.kind === "edit") && (
              <form className={styles.form} onSubmit={handleSave} noValidate>
                <label className={styles.formField}>
                  <span>Standard / custom class *</span>
                  <input
                    autoFocus
                    aria-describedby={formError ? "class-error" : undefined}
                    aria-invalid={Boolean(formError)}
                    list="course-class-suggestions"
                    onChange={(event) => {
                      setCourseForm((current) => ({
                        ...current,
                        academicClass: event.target.value,
                      }));
                      setFormError("");
                    }}
                    value={courseForm.academicClass}
                  />
                  <datalist id="course-class-suggestions">
                    {COURSE_CLASS_OPTIONS.map((academicClass) => (
                      <option key={academicClass} value={academicClass} />
                    ))}
                  </datalist>
                  {formError && (
                    <small id="class-error" role="alert">{formError}</small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Category / group</span>
                  <input
                    list="course-stream-suggestions"
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        category: event.target.value,
                      }))
                    }
                    value={courseForm.category}
                  />
                  <datalist id="course-stream-suggestions">
                    {COURSE_STREAM_SUGGESTIONS.map((stream) => (
                      <option key={stream} value={stream} />
                    ))}
                  </datalist>
                </label>
                <label className={styles.formField}>
                  <span>Education board</span>
                  <input
                    list="course-board-suggestions"
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        board: event.target.value,
                      }))
                    }
                    value={courseForm.board}
                  />
                  <datalist id="course-board-suggestions">
                    {COURSE_BOARD_SUGGESTIONS.map((board) => (
                      <option key={board} value={board} />
                    ))}
                  </datalist>
                </label>
                <label className={styles.formField}>
                  <span>Medium *</span>
                  <input
                    list="course-language-suggestions"
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        medium: event.target.value,
                      }))
                    }
                    value={courseForm.medium}
                  />
                  <datalist id="course-language-suggestions">
                    {COURSE_LANGUAGE_SUGGESTIONS.map((medium) => (
                      <option key={medium} value={medium} />
                    ))}
                  </datalist>
                </label>
                <label className={styles.formField}>
                  <span>Subjects (comma-separated)</span>
                  <textarea
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        subjects: event.target.value,
                      }))
                    }
                    rows={3}
                    value={courseForm.subjects}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Monthly fee (INR)</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        monthlyFee: event.target.value,
                      }))
                    }
                    step="0.01"
                    type="number"
                    value={courseForm.monthlyFee}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Yearly fee (INR)</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        yearlyFee: event.target.value,
                      }))
                    }
                    step="0.01"
                    type="number"
                    value={courseForm.yearlyFee}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Duration</span>
                  <input
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        duration: event.target.value,
                      }))
                    }
                    type="text"
                    value={courseForm.duration}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Description</span>
                  <textarea
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    rows={3}
                    value={courseForm.description}
                  />
                </label>
                {dialogError && (
                  <p className={styles.dialogError} role="alert">
                    {dialogError}
                  </p>
                )}
                <div className={styles.dialogActions}>
                  <button
                    className={styles.secondaryButton}
                    disabled={isSaving}
                    onClick={closeDialog}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className={styles.primaryButton}
                    disabled={isSaving}
                    type="submit"
                  >
                    {isSaving
                      ? "Saving…"
                      : dialog.kind === "add"
                        ? "Add class"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "profile" && (
              <div className={styles.profileContent}>
                <dl className={styles.details}>
                  <div>
                    <dt>Class offering</dt>
                    <dd>{dialog.course.name}</dd>
                  </div>
                  <div>
                    <dt>Standard</dt>
                    <dd>{dialog.course.academicClass || "—"}</dd>
                  </div>
                  <div>
                    <dt>Board</dt>
                    <dd>{dialog.course.board || "—"}</dd>
                  </div>
                  <div>
                    <dt>Medium</dt>
                    <dd>{dialog.course.medium || "—"}</dd>
                  </div>
                  <div>
                    <dt>Category / group</dt>
                    <dd>{dialog.course.category || "—"}</dd>
                  </div>
                  <div>
                    <dt>Subjects</dt>
                    <dd>{dialog.course.subjects?.join(", ") || "—"}</dd>
                  </div>
                  <div>
                    <dt>Fee schedule</dt>
                    <dd>{formatCourseFeeSchedule(dialog.course)}</dd>
                  </div>
                  <div>
                    <dt>Duration</dt>
                    <dd>{dialog.course.duration || "—"}</dd>
                  </div>
                  <div>
                    <dt>Added</dt>
                    <dd>
                      <time dateTime={dialog.course.createdAt}>
                        {formatDate(dialog.course.createdAt)}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt>Related batches</dt>
                    <dd>{profileBatchesCount}</dd>
                  </div>
                </dl>
                <section aria-labelledby="related-batches-heading">
                  <div className={styles.sectionHeading}>
                    <h3 className={styles.sectionTitle} id="related-batches-heading">
                      Batches using this class
                    </h3>
                    <a className={styles.textButton} href="/admin/batches">
                      Manage batches
                    </a>
                  </div>
                  {profileBatches.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      No batches are linked to this class.
                    </p>
                  ) : (
                    <ul className={styles.batchList}>
                      {profileBatches.map((batch) => {
                        const studentCount = enrollments.filter(
                          ({ batchId }) => batchId === batch.id,
                        ).length;
                        const assignedTeachers = batchTeacherNames(batch.id);
                        return (
                          <li className={styles.batchItem} key={batch.id}>
                            <div>
                              <strong>{batch.name}</strong>
                              <span>
                                {assignedTeachers.length > 0
                                  ? `Teachers: ${assignedTeachers.join(", ")}`
                                  : "No teachers assigned"}
                              </span>
                              <small>
                                {studentCount}{" "}
                                {studentCount === 1 ? "student" : "students"} ·
                                added {formatDate(batch.createdAt)}
                              </small>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>
            )}

          </div>
        )}
      </dialog>
    </div>
  );
}
