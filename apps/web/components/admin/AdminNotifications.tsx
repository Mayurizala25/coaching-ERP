"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  getAttendanceAlertCandidates,
  getPendingFeeReminderCandidates,
  listAttendanceAlertDrafts,
  listDraftNotificationTemplates,
  listFeeReminderDrafts,
  NOTIFICATION_TEMPLATE_CATEGORIES,
  previewAttendanceAlertTemplate,
  previewFeeReminderTemplate,
  previewNotificationTemplate,
  saveAttendanceAlertDraft,
  saveDraftNotificationTemplate,
  saveFeeReminderDraft,
  validateNotificationTemplate,
  type AdminDataService,
  type AttendanceAlertCandidate,
  type AttendanceAlertDraft,
  type FeeReminderDraft,
  type KeyValueStorage,
  type NotificationCategory,
  type NotificationTemplate,
} from "@coaching-erp/shared";

import {
  createBrowserAdminDataService,
  createBrowserKeyValueStorage,
} from "../../lib/admin-data";
import styles from "../../app/admin/notifications/templates.module.css";

type TemplateDraft = {
  id: string;
  category: NotificationCategory;
  name: string;
  content: string;
  language: string;
};

const emptyDraft = (): TemplateDraft => ({
  id: "",
  category: "fee",
  name: "",
  content: "",
  language: "",
});

export default function AdminNotifications() {
  const [service, setService] = useState<AdminDataService | null>(null);
  const [storage, setStorage] = useState<KeyValueStorage | null>(null);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [feeCandidates, setFeeCandidates] = useState<
    ReturnType<typeof getPendingFeeReminderCandidates>
  >([]);
  const [attendanceCandidates, setAttendanceCandidates] = useState<
    AttendanceAlertCandidate[]
  >([]);
  const [feeDrafts, setFeeDrafts] = useState<FeeReminderDraft[]>([]);
  const [attendanceDrafts, setAttendanceDrafts] = useState<
    AttendanceAlertDraft[]
  >([]);
  const [feeTemplateId, setFeeTemplateId] = useState("");
  const [attendanceTemplateId, setAttendanceTemplateId] = useState("");
  const [draft, setDraft] = useState<TemplateDraft>(emptyDraft);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      setService(createBrowserAdminDataService());
      setStorage(createBrowserKeyValueStorage());
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Local notification data could not be opened.",
      );
    }
  }, []);

  function reload(
    nextService: AdminDataService,
    nextStorage: KeyValueStorage,
  ) {
    try {
      const students = nextService.students.list();
      const fees = nextService.fees.list();
      setTemplates(listDraftNotificationTemplates(nextStorage));
      setFeeDrafts(listFeeReminderDrafts(nextStorage));
      setAttendanceDrafts(listAttendanceAlertDrafts(nextStorage));
      setFeeCandidates(getPendingFeeReminderCandidates(fees, students));
      setAttendanceCandidates(
        getAttendanceAlertCandidates(
          nextService.attendanceRecords.list(),
          nextService.attendanceSessions.list(),
          nextService.batches.list(),
          students,
        ),
      );
      setError("");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Local notification drafts could not be loaded.",
      );
    }
  }

  useEffect(() => {
    if (service && storage) reload(service, storage);
  }, [service, storage]);

  const feeTemplates = templates.filter(({ category }) => category === "fee");
  const attendanceTemplates = templates.filter(
    ({ category }) => category === "attendance",
  );
  const selectedFeeTemplate =
    feeTemplates.find(({ id }) => id === feeTemplateId) ?? feeTemplates[0];
  const selectedAttendanceTemplate =
    attendanceTemplates.find(({ id }) => id === attendanceTemplateId) ??
    attendanceTemplates[0];
  const templatePreview = previewNotificationTemplate(draft.content);
  const templateValidation = validateNotificationTemplate(draft);

  function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!storage || templateValidation) {
      if (templateValidation) setError(templateValidation);
      return;
    }
    try {
      saveDraftNotificationTemplate(storage, {
        ...draft,
        id: draft.id || crypto.randomUUID(),
      });
      setDraft(emptyDraft());
      setNotice("DEMO template draft saved on this device. Nothing was sent.");
      setError("");
      if (service) reload(service, storage);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The DEMO template draft could not be saved.",
      );
      setNotice("");
    }
  }

  function saveFeeDraft(candidate: (typeof feeCandidates)[number]) {
    if (!storage || !selectedFeeTemplate) return;
    try {
      saveFeeReminderDraft(
        storage,
        candidate.fee,
        candidate.student,
        selectedFeeTemplate,
      );
      setNotice("DEMO fee reminder draft saved locally. Nothing was sent.");
      setError("");
      if (service) reload(service, storage);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The DEMO fee reminder draft could not be saved.",
      );
      setNotice("");
    }
  }

  function saveAttendanceDraft(candidate: AttendanceAlertCandidate) {
    if (!storage || !selectedAttendanceTemplate) return;
    try {
      saveAttendanceAlertDraft(
        storage,
        candidate,
        selectedAttendanceTemplate,
      );
      setNotice("DEMO attendance alert draft saved locally. Nothing was sent.");
      setError("");
      if (service) reload(service, storage);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The DEMO attendance alert draft could not be saved.",
      );
      setNotice("");
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>COMMUNICATION</p>
          <h1>Notifications &amp; Communication</h1>
          <p>Prepare local previews and drafts from existing records.</p>
        </div>
        <span className={styles.draftOnly}>DEMO · Local only</span>
      </header>

      <p className={styles.notice} role="status">
        Drafts and previews are saved in this browser. No message is sent.
      </p>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}

      <div className={styles.grid}>
        <section aria-labelledby="template-heading" className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 id="template-heading">Message template drafts</h2>
              <p>Add only wording approved by the institute. Templates remain drafts.</p>
            </div>
          </div>
          {templates.length ? templates.map((template) => (
            <div className={styles.templateRow} key={template.id}>
              <div>
                <strong>{template.name}</strong>
                <p>{template.category} · {template.language} · DEMO Draft</p>
              </div>
              <button
                className={styles.secondaryButton}
                onClick={() => {
                  setDraft({
                    id: template.id,
                    category: template.category,
                    name: template.name,
                    content: template.content,
                    language: template.language,
                  });
                  setError("");
                  setNotice("");
                }}
                type="button"
              >
                Edit
              </button>
            </div>
          )) : <p className={styles.empty}>No DEMO draft templates are saved.</p>}

          <form className={styles.form} onSubmit={saveTemplate}>
            <h3>{draft.id ? "Edit draft template" : "Create draft template"}</h3>
            <label>
              Template name
              <input
                onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                value={draft.name}
              />
            </label>
            <label>
              Category
              <select
                onChange={(event) => setDraft((current) => ({
                  ...current,
                  category: event.target.value as NotificationCategory,
                }))}
                value={draft.category}
              >
                {NOTIFICATION_TEMPLATE_CATEGORIES.map(({ category, label }) => (
                  <option key={category} value={category}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              Template language
              <input
                onChange={(event) => setDraft((current) => ({ ...current, language: event.target.value }))}
                value={draft.language}
              />
            </label>
            <label>
              Message content
              <textarea
                onChange={(event) => setDraft((current) => ({ ...current, content: event.target.value }))}
                rows={4}
                value={draft.content}
              />
            </label>
            <p className={styles.hint}>
              Use placeholders such as <code>{"{{student_name}}"}</code>.
            </p>
            <div aria-label="DEMO preview" className={styles.preview}>
              <strong>DEMO preview · Draft only</strong>
              <p>{templatePreview.message || "Your draft preview will appear here."}</p>
              <small>
                {templatePreview.placeholders.length
                  ? `Unresolved placeholders: ${templatePreview.placeholders.map((item) => `{{${item}}}`).join(", ")}`
                  : "Nothing will be sent."}
              </small>
            </div>
            {templateValidation && <p className={styles.hint}>{templateValidation}</p>}
            <button
              className={styles.primaryButton}
              disabled={!storage || Boolean(templateValidation)}
              type="submit"
            >
              Save DEMO draft
            </button>
          </form>
        </section>

        <div>
          <section aria-labelledby="fee-reminders-heading" className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2 id="fee-reminders-heading">Fee reminder drafts</h2>
                <p>Existing unpaid fees only. No due-date rule or partial balance is inferred.</p>
              </div>
            </div>
            {feeCandidates.length ? feeCandidates.map((candidate) => {
              const preview = selectedFeeTemplate
                ? previewFeeReminderTemplate(selectedFeeTemplate, candidate)
                : null;
              return (
                <article className={styles.reminderRow} key={candidate.fee.id}>
                  <div>
                    <strong>{candidate.student.displayName} · {candidate.fee.description}</strong>
                    <p>Unpaid amount ₹{candidate.balanceAmount}</p>
                  </div>
                  <label>
                    Fee Reminder template
                    <select
                      onChange={(event) => setFeeTemplateId(event.target.value)}
                      value={selectedFeeTemplate?.id ?? ""}
                    >
                      {!selectedFeeTemplate && <option value="">No fee template available</option>}
                      {feeTemplates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.name} · {template.language}
                        </option>
                      ))}
                    </select>
                  </label>
                  {preview ? (
                    <div className={styles.preview}>
                      <strong>DEMO preview · Not sent</strong>
                      <p>{preview.message}</p>
                      {preview.unresolvedPlaceholders.length > 0 && (
                        <small>Unresolved: {preview.unresolvedPlaceholders.join(", ")}</small>
                      )}
                    </div>
                  ) : <p className={styles.empty}>Create a Fee Reminder template draft to preview this item.</p>}
                  <button
                    className={styles.primaryButton}
                    disabled={!storage || !selectedFeeTemplate}
                    onClick={() => saveFeeDraft(candidate)}
                    type="button"
                  >
                    Save DEMO reminder draft
                  </button>
                </article>
              );
            }) : <p className={styles.empty}>No eligible unpaid fee records.</p>}
            <h3 className={styles.subheading}>Saved local DEMO drafts</h3>
            {feeDrafts.length ? feeDrafts.map((item) => (
              <p className={styles.savedDraft} key={item.id}>
                <strong>Draft</strong> · Fee reference saved locally
              </p>
            )) : <p className={styles.empty}>No reminder drafts saved.</p>}
          </section>

          <section aria-labelledby="attendance-alerts-heading" className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2 id="attendance-alerts-heading">Attendance alert drafts</h2>
                <p>Existing linked marks only. Trigger rules and recipients are not inferred.</p>
              </div>
            </div>
            {attendanceCandidates.length ? attendanceCandidates.map((candidate) => {
              const preview = selectedAttendanceTemplate
                ? previewAttendanceAlertTemplate(selectedAttendanceTemplate, candidate)
                : null;
              return (
                <article className={styles.reminderRow} key={candidate.attendance.id}>
                  <div>
                    <strong>
                      {candidate.attendance.status === "present" ? "Present" : "Absent"} · {candidate.session.date}
                    </strong>
                    <p>{candidate.batch.name} · {candidate.session.topic || "Session"}</p>
                  </div>
                  <label>
                    Attendance Alert template
                    <select
                      onChange={(event) => setAttendanceTemplateId(event.target.value)}
                      value={selectedAttendanceTemplate?.id ?? ""}
                    >
                      {!selectedAttendanceTemplate && <option value="">No attendance template available</option>}
                      {attendanceTemplates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.name} · {template.language}
                        </option>
                      ))}
                    </select>
                  </label>
                  {preview ? (
                    <div className={styles.preview}>
                      <strong>DEMO preview · Not sent</strong>
                      <p>{preview.message}</p>
                      {preview.unresolvedPlaceholders.length > 0 && (
                        <small>Unresolved: {preview.unresolvedPlaceholders.join(", ")}</small>
                      )}
                    </div>
                  ) : <p className={styles.empty}>Create an Attendance Alert template draft to preview this item.</p>}
                  <button
                    className={styles.primaryButton}
                    disabled={!storage || !selectedAttendanceTemplate}
                    onClick={() => saveAttendanceDraft(candidate)}
                    type="button"
                  >
                    Save DEMO alert draft
                  </button>
                </article>
              );
            }) : <p className={styles.empty}>No linked attendance marks are available for review.</p>}
            <h3 className={styles.subheading}>Saved local DEMO drafts</h3>
            {attendanceDrafts.length ? attendanceDrafts.map((item) => (
              <p className={styles.savedDraft} key={item.id}>
                <strong>Draft</strong> · Attendance reference saved locally
              </p>
            )) : <p className={styles.empty}>No alert drafts saved.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
