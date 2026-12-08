"use client";

import {
  AdminDataError,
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
type CourseForm = Pick<
  CourseRecord,
  "name" | "code" | "category" | "duration" | "sessionCount" | "description"
>;
type CourseDialog =
  | { kind: "add" }
  | { kind: "edit"; course: CourseRecord }
  | { kind: "profile"; course: CourseRecord }
  | { kind: "delete"; course: CourseRecord };

function getErrorMessage(error: unknown) {
  if (error instanceof AdminDataError || error instanceof Error) {
    return error.message;
  }
  return "The course could not be saved. Please try again.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function CourseActions({
  course,
  canDelete,
  onProfile,
  onEdit,
  onDelete,
}: {
  course: CourseRecord;
  canDelete: boolean;
  onProfile: (course: CourseRecord) => void;
  onEdit: (course: CourseRecord) => void;
  onDelete: (course: CourseRecord) => void;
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
      <button
        aria-label={`Delete ${course.name}`}
        className={styles.dangerTextButton}
        disabled={!canDelete}
        onClick={() => onDelete(course)}
        title={
          canDelete
            ? undefined
            : "Remove related batches before deleting this course."
        }
        type="button"
      >
        Delete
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
  const [examCourseIds, setExamCourseIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState<CourseFilter>("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [view, setView] = useState<CourseView>("table");
  const [dialog, setDialog] = useState<CourseDialog | null>(null);
  const [courseForm, setCourseForm] = useState<CourseForm>({
    name: "",
    code: "",
    category: "",
    duration: "",
    sessionCount: 0,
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
    setExamCourseIds(
      service.exams
        .list()
        .map(({ courseId }) => courseId)
        .filter(Boolean),
    );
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
        courseBatches.some((batch) =>
          batch.name.toLocaleLowerCase().includes(searchTerm),
        );
      const matchesFilter =
        courseFilter === "all" ||
        (courseFilter === "with-batches" && courseBatches.length > 0) ||
        (courseFilter === "without-batches" && courseBatches.length === 0);
      const matchesStatus = statusFilter === "all" || statusFilter === "active";
      const matchesCategory =
        categoryFilter === "all" || course.category === categoryFilter;
      return matchesSearch && matchesFilter && matchesStatus && matchesCategory;
    })
    .sort((left, right) => left.name.localeCompare(right.name));

  const profileBatches =
    dialog?.kind === "profile" ? relatedBatches(dialog.course.id) : [];
  const canDeleteCourse = (courseId: string) =>
    !batches.some((batch) => batch.courseId === courseId) &&
    !examCourseIds.includes(courseId);

  function openAdd() {
    router.push("/admin/courses/new");
  }

  function openEdit(course: CourseRecord) {
    setCourseForm({
      name: course.name,
      code: course.code,
      category: course.category,
      duration: course.duration,
      sessionCount: course.sessionCount,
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
    const name = courseForm.name.trim();
    if (!name) {
      setFormError("Enter a course name.");
      return;
    }

    setFormError("");
    setDialogError("");
    setIsSaving(true);
    try {
      const service = createBrowserAdminDataService();
      const input = { ...courseForm, name };
      if (dialog.kind === "add") {
        service.courses.create(input);
        setSuccessMessage("Course added.");
      } else {
        service.courses.update(dialog.course.id, input);
        setSuccessMessage("Course updated.");
      }
      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function handleDelete() {
    if (dialog?.kind !== "delete") return;
    setIsSaving(true);
    setDialogError("");
    try {
      createBrowserAdminDataService().courses.delete(dialog.course.id);
      setSuccessMessage("Course deleted.");
      reloadData();
      setDialog(null);
    } catch (error) {
      setDialogError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const coursesWithBatches = courses.filter(
    (course) => relatedBatches(course.id).length > 0,
  ).length;
  const totalBatches = batches.length;
  const profileBatchesCount =
    dialog?.kind === "profile" ? profileBatches.length : 0;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>Admin management</p>
          <h1>Courses</h1>
          <p className={styles.description}>
            Manage course records and review their related batches.
          </p>
        </div>
        <button
          className={styles.primaryButton}
          onClick={openAdd}
          type="button"
        >
          <span aria-hidden="true">+</span> Add course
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

      <section aria-label="Course summary" className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <span>Total courses</span>
          <strong>{courses.length}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>With batches</span>
          <strong>{coursesWithBatches}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Without batches</span>
          <strong>{courses.length - coursesWithBatches}</strong>
        </article>
        <article className={styles.summaryCard}>
          <span>Related batches</span>
          <strong>{totalBatches}</strong>
        </article>
      </section>

      <section aria-label="Course records" className={styles.panel}>
        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <span className={styles.srOnly}>Search courses</span>
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or code"
              type="search"
              value={search}
            />
          </label>
          <label className={styles.selectField}>
            <span>Status</span>
            <select
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Category</span>
            <select
              onChange={(event) => setCategoryFilter(event.target.value)}
              value={categoryFilter}
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Batch relationship</span>
            <select
              onChange={(event) =>
                setCourseFilter(event.target.value as CourseFilter)
              }
              value={courseFilter}
            >
              <option value="all">All courses</option>
              <option value="with-batches">With batches</option>
              <option value="without-batches">Without batches</option>
            </select>
          </label>
          <div aria-label="Course view" className={styles.viewToggle}>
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
              Grid
            </button>
          </div>
        </div>

        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading courses…
          </p>
        ) : loadError ? (
          <p className={styles.emptyState}>
            Course records could not be loaded from this browser.
          </p>
        ) : filteredCourses.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>
              {courses.length === 0
                ? "No courses yet"
                : "No courses match these filters"}
            </strong>
            <span>
              {courses.length === 0
                ? "Add a course to start organizing batches."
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
                    <th scope="col">Course</th>
                    <th scope="col">Category</th>
                    <th scope="col">Duration</th>
                    <th scope="col">Subjects</th>
                    <th scope="col">Status</th>
                    <th scope="col">Created</th>
                    <th scope="col">
                      <span className={styles.srOnly}>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map((course) => {
                    return (
                      <tr key={course.id}>
                        <td>
                          <strong className={styles.courseName}>
                            {course.name}
                          </strong>
                          <div className={styles.mutedText}>{course.code || "—"}</div>
                        </td>
                        <td>{course.category || "—"}</td>
                        <td>{course.duration || "—"}</td>
                        <td>0</td>
                        <td><span className={styles.courseStatus}>Active</span></td>
                        <td>
                          <time dateTime={course.createdAt}>
                            {formatDate(course.createdAt)}
                          </time>
                        </td>
                        <td>
                          <CourseActions
                            canDelete={canDeleteCourse(course.id)}
                            course={course}
                            onDelete={(record) =>
                              openDialog({ kind: "delete", course: record })
                            }
                            onEdit={openEdit}
                            onProfile={(record) =>
                              openDialog({ kind: "profile", course: record })
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
            {view === "table" && (
            <div aria-label="Courses" className={styles.mobileList}>
              {filteredCourses.map((course) => {
                const courseBatches = relatedBatches(course.id);
                return (
                  <article className={styles.mobileCard} key={course.id}>
                    <div className={styles.mobileCardHeading}>
                      <h2 className={styles.courseName}>{course.name}</h2>
                      <span className={styles.countBadge}>
                        {courseBatches.length}{" "}
                        {courseBatches.length === 1 ? "batch" : "batches"}
                      </span>
                    </div>
                    <span className={styles.mobileMeta}>
                      {courseBatches.length > 0
                        ? courseBatches.map(({ name }) => name).join(", ")
                        : "No batches linked"}
                    </span>
                    <time
                      className={styles.mobileMeta}
                      dateTime={course.createdAt}
                    >
                      Added {formatDate(course.createdAt)}
                    </time>
                    <CourseActions
                      canDelete={canDeleteCourse(course.id)}
                      course={course}
                      onDelete={(record) =>
                        openDialog({ kind: "delete", course: record })
                      }
                      onEdit={openEdit}
                      onProfile={(record) =>
                        openDialog({ kind: "profile", course: record })
                      }
                    />
                  </article>
                );
              })}
            </div>
            )}
            {view === "grid" && (
              <div aria-label="Course cards" className={styles.courseGrid}>
                {filteredCourses.map((course) => (
                  <article className={styles.courseCard} key={course.id}>
                    <div className={styles.courseCardHeading}>
                      <div>
                        <h2 className={styles.courseName}>{course.name}</h2>
                        <span className={styles.mutedText}>{course.code || "—"}</span>
                      </div>
                      <span className={styles.courseStatus}>Active</span>
                    </div>
                    <dl className={styles.courseDetails}>
                      <div><dt>Category</dt><dd>{course.category || "—"}</dd></div>
                      <div><dt>Duration</dt><dd>{course.duration || "—"}</dd></div>
                      <div><dt>Subjects</dt><dd>0</dd></div>
                      <div><dt>Created</dt><dd>{formatDate(course.createdAt)}</dd></div>
                    </dl>
                    <CourseActions
                      canDelete={canDeleteCourse(course.id)}
                      course={course}
                      onDelete={(record) =>
                        openDialog({ kind: "delete", course: record })
                      }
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
            Showing {filteredCourses.length} of {courses.length} courses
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
                <p className={styles.eyebrow}>Course record</p>
                <h2 id="course-dialog-title">
                  {dialog.kind === "add"
                    ? "Add course"
                    : dialog.kind === "edit"
                      ? "Edit course"
                      : dialog.kind === "profile"
                        ? "Course details"
                        : "Delete course"}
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
                  <span>Course name</span>
                  <input
                    autoFocus
                    aria-describedby={
                      formError ? "course-name-error" : undefined
                    }
                    aria-invalid={Boolean(formError)}
                    onChange={(event) => {
                      setCourseForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }));
                      setFormError("");
                    }}
                    value={courseForm.name}
                  />
                  {formError && (
                    <small id="course-name-error" role="alert">
                      {formError}
                    </small>
                  )}
                </label>
                <label className={styles.formField}>
                  <span>Course code</span>
                  <input
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        code: event.target.value,
                      }))
                    }
                    value={courseForm.code}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Category</span>
                  <input
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        category: event.target.value,
                      }))
                    }
                    value={courseForm.category}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Duration (months)</span>
                  <input
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        duration: event.target.value,
                      }))
                    }
                    step="any"
                    type="number"
                    value={courseForm.duration}
                  />
                </label>
                <label className={styles.formField}>
                  <span>Number of sessions</span>
                  <input
                    min="0"
                    onChange={(event) =>
                      setCourseForm((current) => ({
                        ...current,
                        sessionCount: Number(event.target.value) || 0,
                      }))
                    }
                    type="number"
                    value={courseForm.sessionCount || ""}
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
                        ? "Add course"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "profile" && (
              <div className={styles.profileContent}>
                <dl className={styles.details}>
                  <div>
                    <dt>Course</dt>
                    <dd>{dialog.course.name}</dd>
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
                      Batches using this course
                    </h3>
                    <a className={styles.textButton} href="/admin/batches">
                      Manage batches
                    </a>
                  </div>
                  {profileBatches.length === 0 ? (
                    <p className={styles.inlineEmpty}>
                      No batches are linked to this course.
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

            {dialog.kind === "delete" && (
              <div className={styles.confirmContent}>
                <p>Delete the course &quot;{dialog.course.name}&quot;?</p>
                {!canDeleteCourse(dialog.course.id) && (
                  <p className={styles.note}>
                    Remove its related batches before deleting this course.
                  </p>
                )}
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
                    className={styles.dangerButton}
                    disabled={isSaving || !canDeleteCourse(dialog.course.id)}
                    onClick={handleDelete}
                    type="button"
                  >
                    {isSaving ? "Working…" : "Delete course"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
