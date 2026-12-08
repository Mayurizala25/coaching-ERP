"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  canSendNotificationTemplate,
  getAttendanceAlertCandidates,
  listAttendanceAlertDrafts,
  previewAttendanceAlertTemplate,
  saveAttendanceAlertDraft,
  deleteDraftNotificationTemplate,
  getPendingFeeReminderCandidates,
  listFeeReminderDrafts,
  listDraftNotificationTemplates,
  NOTIFICATION_TEMPLATE_CATEGORIES,
  previewNotificationTemplate,
  previewFeeReminderTemplate,
  saveFeeReminderDraft,
  saveDraftNotificationTemplate,
  validateNotificationTemplate,
  type NotificationCategory,
  type FeeReminderDraft,
  type AttendanceAlertDraft,
  type NotificationTemplate,
} from "@coaching-erp/shared";
import { createBrowserAdminDataService, createBrowserKeyValueStorage } from "../../../lib/admin-data";
import styles from "./templates.module.css";

const blankDraft = {
  id: "",
  category: "fee" as NotificationCategory,
  name: "",
  content: "",
  language: "",
};

export default function AdminNotificationTemplatesPage() {
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [allFees, setAllFees] = useState<ReturnType<ReturnType<typeof createBrowserAdminDataService>["fees"]["list"]>>([]);
  const [allStudents, setAllStudents] = useState<ReturnType<ReturnType<typeof createBrowserAdminDataService>["students"]["list"]>>([]);
  const [feeCandidates, setFeeCandidates] = useState<ReturnType<typeof getPendingFeeReminderCandidates>>([]);
  const [reminderDrafts, setReminderDrafts] = useState<FeeReminderDraft[]>([]);
  const [attendanceEvents, setAttendanceEvents] = useState<ReturnType<typeof getAttendanceAlertCandidates>>([]);
  const [attendanceDrafts, setAttendanceDrafts] = useState<AttendanceAlertDraft[]>([]);
  const [selectedTemplates, setSelectedTemplates] = useState<Record<string, string>>({});
  const [selectedAttendanceTemplates, setSelectedAttendanceTemplates] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState(blankDraft);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState("");

  function reload() {
    try {
      const storage = createBrowserKeyValueStorage();
      const service = createBrowserAdminDataService();
      setTemplates(listDraftNotificationTemplates(storage));
      setReminderDrafts(listFeeReminderDrafts(storage));
      setAttendanceDrafts(listAttendanceAlertDrafts(storage));
      const fees = service.fees.list();
      const students = service.students.list();
      setAttendanceEvents(getAttendanceAlertCandidates(
        service.attendanceRecords.list(),
        service.attendanceSessions.list(),
        service.batches.list(),
        students,
      ));
      setAllFees(fees);
      setAllStudents(students);
      setFeeCandidates(getPendingFeeReminderCandidates(fees, students));
      setStorageError("");
    } catch (caught) {
      setStorageError(caught instanceof Error ? caught.message : "Templates could not be loaded.");
    }
  }

  useEffect(() => reload(), []);

  const preview = useMemo(() => previewNotificationTemplate(draft.content), [draft.content]);
  const validation = validateNotificationTemplate(draft);
  const feeTemplates = templates.filter((template) => template.category === "fee");
  const attendanceTemplates = templates.filter((template) => template.category === "attendance");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      saveDraftNotificationTemplate(
        createBrowserKeyValueStorage(),
        { ...draft, id: draft.id || crypto.randomUUID() },
      );
      setDraft(blankDraft);
      setNotice("Draft template saved.");
      reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Draft template could not be saved.");
    }
  }

  function edit(template: NotificationTemplate) {
    setDraft({
      id: template.id,
      category: template.category,
      name: template.name,
      content: template.content,
      language: template.language,
    });
    setError("");
    setNotice("");
  }

  function remove(template: NotificationTemplate) {
    if (!window.confirm("Delete this draft template?")) return;
    try {
      deleteDraftNotificationTemplate(createBrowserKeyValueStorage(), template.id);
      if (draft.id === template.id) setDraft(blankDraft);
      setNotice("Draft template deleted.");
      setError("");
      reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Draft template could not be deleted.");
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>COMMUNICATION</p>
          <h1>Message Templates</h1>
          <p>DEMO drafts are stored locally for preview only. Nothing is sent.</p>
        </div>
        <span className={styles.draftOnly}>DEMO · Draft only · Sending unavailable</span>
      </header>

      {storageError && <p className={styles.error} role="alert">{storageError}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}

      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby="template-list-heading">
          <div className={styles.panelHeader}>
            <div><h2 id="template-list-heading">Saved drafts</h2><p>{templates.length} templates</p></div>
            <button className={styles.secondaryButton} onClick={() => setDraft(blankDraft)} type="button">New draft</button>
          </div>
          {templates.length ? templates.map((template) => (
            <article className={styles.templateRow} key={template.id}>
              <div><strong>{template.name}</strong><p>{NOTIFICATION_TEMPLATE_CATEGORIES.find(({ category }) => category === template.category)?.label} · {template.language}</p></div>
              <span className={styles.status}>Draft</span>
              <div className={styles.rowActions}>
                <button className={styles.secondaryButton} onClick={() => edit(template)} type="button">Edit</button>
                <button className={styles.deleteButton} onClick={() => remove(template)} type="button">Delete</button>
              </div>
            </article>
          )) : <p className={styles.empty}>No draft templates yet. Create a draft to get started.</p>}
        </section>

        <section className={styles.panel} aria-labelledby="template-editor-heading">
          <h2 id="template-editor-heading">{draft.id ? "Edit draft" : "Create draft"}</h2>
          <form className={styles.form} onSubmit={save}>
            <label>Template name<input maxLength={100} onChange={(event) => setDraft({ ...draft, name: event.target.value })} value={draft.name} /></label>
            <label>Category<select onChange={(event) => setDraft({ ...draft, category: event.target.value as NotificationCategory })} value={draft.category}>
              {NOTIFICATION_TEMPLATE_CATEGORIES.map(({ category, label }) => <option key={category} value={category}>{label}</option>)}
            </select></label>
            <label>Language<input maxLength={40} onChange={(event) => setDraft({ ...draft, language: event.target.value })} placeholder="Enter language" value={draft.language} /></label>
            <label>Message content<textarea maxLength={2000} onChange={(event) => setDraft({ ...draft, content: event.target.value })} rows={6} value={draft.content} /></label>
            <p className={styles.hint}>Use institute-approved wording. Dynamic placeholders use <code>{"{{placeholder_name}}"}</code> syntax; the preview marks them clearly.</p>
            <div className={styles.preview}>
              <strong>DEMO preview · unresolved placeholders</strong>
              <p>{preview.message || "Your draft preview will appear here."}</p>
              <small>{preview.placeholders.length ? "Dynamic placeholders: " + preview.placeholders.map((item) => "{{" + item + "}}").join(", ") : "No dynamic placeholders detected."}</small>
            </div>
            <div className={styles.formFooter}>
              <span>Saved status: <strong>Draft</strong></span>
              <button className={styles.primaryButton} disabled={Boolean(validation) || canSendNotificationTemplate({ ...draft, status: "draft", updatedAt: "" })} type="submit">Save draft</button>
            </div>
            {validation && <p className={styles.hint} role="status">{validation}</p>}
          </form>
        </section>
      </div>

      <section className={styles.panel} aria-labelledby="fee-reminders-heading">
        <h2 id="fee-reminders-heading">Pending Fee Reminder Drafts</h2>
        <p className={styles.hint}>Pending means an existing fee record has unpaid status. No due-date rule is applied. Partial balances are unavailable because fee records do not store partial payments or remaining balances.</p>
        {feeCandidates.length ? feeCandidates.map((candidate) => {
          const templateId = selectedTemplates[candidate.fee.id] ?? feeTemplates[0]?.id ?? "";
          const template = feeTemplates.find(({ id }) => id === templateId);
          const reminderPreview = template ? previewFeeReminderTemplate(template, candidate) : null;
          return (
            <article className={styles.reminderRow} key={candidate.fee.id}>
              <div><strong>{candidate.student.displayName}</strong><p>{candidate.fee.description} · Unpaid amount ₹{candidate.balanceAmount}</p></div>
              <label>Existing Fee Reminder draft
                <select onChange={(event) => setSelectedTemplates({ ...selectedTemplates, [candidate.fee.id]: event.target.value })} value={templateId}>
                  {feeTemplates.length ? feeTemplates.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.language}</option>) : <option value="">No Fee Reminder templates</option>}
                </select>
              </label>
              {reminderPreview && <div className={styles.preview}><strong>DEMO reminder preview · Draft only · Not sent</strong><p>{reminderPreview.message}</p>{reminderPreview.unresolvedPlaceholders.length > 0 && <small>Unresolved placeholders: {reminderPreview.unresolvedPlaceholders.map((item) => "{{" + item + "}}").join(", ")}</small>}</div>}
              <button className={styles.primaryButton} disabled={!template} onClick={() => {
                if (!template) return;
                try {
                  saveFeeReminderDraft(createBrowserKeyValueStorage(), candidate.fee, candidate.student, template);
                  setNotice("DEMO fee reminder saved as Draft. Nothing was sent.");
                  setError("");
                  reload();
                } catch (caught) {
                  setError(caught instanceof Error ? caught.message : "Reminder draft could not be saved.");
                }
              }} type="button">Save DEMO reminder draft</button>
            </article>
          );
        }) : <p className={styles.empty}>No eligible pending fee records were found.</p>}
        <h3 className={styles.subheading}>Saved reminder drafts</h3>
        {reminderDrafts.length ? reminderDrafts.map((reminder) => {
          const fee = allFees.find(({ id }) => id === reminder.feeId);
          const student = allStudents.find(({ id }) => id === reminder.studentId);
          const template = templates.find(({ id }) => id === reminder.templateId);
          return <p className={styles.savedDraft} key={reminder.id}><strong>Draft</strong> · {student?.displayName ?? "Student unavailable"} · {fee?.description ?? "Fee unavailable"} · {template?.name ?? "Template unavailable"}{fee?.status === "paid" ? " · Fee now paid" : ""}</p>;
        }) : <p className={styles.empty}>No fee reminder drafts saved.</p>}
      </section>

      <section className={styles.panel} aria-labelledby="attendance-alerts-heading">
        <h2 id="attendance-alerts-heading">Recorded Attendance Events</h2>
        <p className={styles.hint}>Every existing Present/Absent mark with its stored session, Batch, and Student is available for review. This list does not define when an alert should be triggered. Saving creates an Admin-only Draft reference; it does not notify the Student or Parent.</p>
        {attendanceEvents.length ? attendanceEvents.map((candidate) => {
          const templateId = selectedAttendanceTemplates[candidate.attendance.id] ?? attendanceTemplates[0]?.id ?? "";
          const template = attendanceTemplates.find(({ id }) => id === templateId);
          const alertPreview = template ? previewAttendanceAlertTemplate(template, candidate) : null;
          return (
            <article className={styles.reminderRow} key={candidate.attendance.id}>
              <div><strong>{candidate.student.displayName} · {candidate.attendance.status === "present" ? "Present" : "Absent"}</strong><p>{candidate.batch.name} · {candidate.session.date}{candidate.session.topic ? " · " + candidate.session.topic : ""}</p></div>
              <label>Existing Attendance Alert draft
                <select onChange={(event) => setSelectedAttendanceTemplates({ ...selectedAttendanceTemplates, [candidate.attendance.id]: event.target.value })} value={templateId}>
                  {attendanceTemplates.length ? attendanceTemplates.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.language}</option>) : <option value="">No Attendance Alert templates</option>}
                </select>
              </label>
              {alertPreview ? (
                <div className={styles.preview}>
                  <strong>DEMO attendance preview · Draft only · Not sent</strong>
                  <p>{alertPreview.message}</p>
                  {alertPreview.unresolvedPlaceholders.length > 0 ? (
                    <small>
                      Unresolved placeholders: {alertPreview.unresolvedPlaceholders.join(", ")}
                    </small>
                  ) : null}
                </div>
              ) : null}
              <button className={styles.primaryButton} disabled={!template} onClick={() => {
                if (!template) return;
                try {
                  saveAttendanceAlertDraft(createBrowserKeyValueStorage(), candidate, template);
                  setNotice("DEMO attendance alert saved as Draft. Nothing was sent.");
                  setError("");
                  reload();
                } catch (caught) {
                  setError(caught instanceof Error ? caught.message : "Attendance alert draft could not be saved.");
                }
              }} type="button">Save DEMO alert draft</button>
            </article>
          );
        }) : <p className={styles.empty}>No linked attendance marks are available.</p>}
        <h3 className={styles.subheading}>Saved attendance alert drafts</h3>
        {attendanceDrafts.length ? attendanceDrafts.map((draftItem) => {
          const event = attendanceEvents.find(({ attendance }) => attendance.id === draftItem.attendanceRecordId);
          const template = templates.find(({ id }) => id === draftItem.templateId);
          return <p className={styles.savedDraft} key={draftItem.id}><strong>Draft</strong> · {event ? event.student.displayName + " · " + event.attendance.status + " · " + event.session.date : "Attendance event unavailable"} · {template?.name ?? "Template unavailable"}</p>;
        }) : <p className={styles.empty}>No attendance alert drafts saved.</p>}
      </section>
    </div>
  );
}
